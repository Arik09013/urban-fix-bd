from __future__ import annotations

import asyncio
from io import BytesIO
import logging
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import settings, upload_directory

logger = logging.getLogger(__name__)
IMAGE_SIGNATURES = {
    "image/jpeg": (b"\xff\xd8\xff",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/gif": (b"GIF87a", b"GIF89a"),
    "image/webp": (b"RIFF",),
}
SAFE_SUFFIX = {"image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}


_last_storage_error: str | None = None


def get_last_storage_error() -> str | None:
    return _last_storage_error


def record_storage_error(error_name: str) -> None:
    global _last_storage_error
    _last_storage_error = error_name


def reset_storage_error() -> None:
    global _last_storage_error
    _last_storage_error = None


def get_cloudinary_config() -> dict | None:
    from urllib.parse import urlparse

    if all((settings.cloudinary_cloud_name, settings.cloudinary_api_key, settings.cloudinary_api_secret)):
        return {
            "cloud_name": settings.cloudinary_cloud_name,
            "api_key": settings.cloudinary_api_key,
            "api_secret": settings.cloudinary_api_secret,
        }
    if settings.cloudinary_url:
        try:
            parsed = urlparse(settings.cloudinary_url)
            if parsed.scheme == "cloudinary" and parsed.username and parsed.password and parsed.hostname:
                return {
                    "cloud_name": parsed.hostname,
                    "api_key": parsed.username,
                    "api_secret": parsed.password,
                }
        except Exception:
            pass
    return None


def cloudinary_configured() -> bool:
    return get_cloudinary_config() is not None


def sign_evidence_access(complaint_id: str, filename: str, expires_at: int) -> str:
    import hashlib
    import hmac

    secret = (settings.evidence_signing_secret or "").strip()
    if not secret:
        raise ValueError("EVIDENCE_SIGNING_SECRET is not configured. Set EVIDENCE_SIGNING_SECRET in environment or .env.")
    message = f"{complaint_id}:{filename}:{expires_at}".encode("utf-8")
    return hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()


def verify_evidence_signature(complaint_id: str, filename: str, sig: str, exp: int) -> bool:
    import hmac
    import time

    secret = (settings.evidence_signing_secret or "").strip()
    if not secret or not sig or not exp or not complaint_id or not filename:
        return False
    try:
        exp_int = int(exp)
        if int(time.time()) > exp_int:
            return False
        expected = sign_evidence_access(complaint_id, filename, exp_int)
    except (ValueError, TypeError):
        return False
    return hmac.compare_digest(expected, sig)


def create_signed_evidence_url(complaint_id: str, filename: str, ttl_seconds: int = 3600) -> str:
    import time

    expires_at = int(time.time()) + ttl_seconds
    sig = sign_evidence_access(complaint_id, filename, expires_at)
    return f"/uploads/{filename}?cid={complaint_id}&exp={expires_at}&sig={sig}"


def is_safe_evidence_url(url: str) -> bool:
    from urllib.parse import urlparse
    parsed = urlparse(url)
    if parsed.scheme not in ("http", "https"):
        return False
    host = (parsed.hostname or "").lower()
    return (
        host == "res.cloudinary.com"
        or host.endswith(".cloudinary.com")
        or host.endswith(".onrender.com")
        or host in ("localhost", "127.0.0.1")
    )


def _sanitize_and_reencode_image(content: bytes, content_type: str, max_megapixels: int) -> tuple[bytes, str]:
    """Decode, verify, strip EXIF/trailing bytes, and re-encode upload safely."""
    output_content_type = content_type
    Image.MAX_IMAGE_PIXELS = max_megapixels * 1_000_000
    with Image.open(BytesIO(content)) as source:
        source.verify()
    with Image.open(BytesIO(content)) as source:
        if source.width * source.height > max_megapixels * 1_000_000:
            raise HTTPException(status_code=413, detail="Image dimensions are too large")
        image = ImageOps.exif_transpose(source)
        output = BytesIO()
        if content_type == "image/png":
            image.save(output, format="PNG", optimize=True)
        elif content_type == "image/webp":
            image.convert("RGB").save(output, format="WEBP", quality=88, method=6)
        else:
            # Animated GIF evidence is intentionally flattened to a safe
            # still JPEG; evidence workflows only require one clear frame.
            image.convert("RGB").save(output, format="JPEG", quality=90, optimize=True)
            output_content_type = "image/jpeg"
        return output.getvalue(), output_content_type


async def store_upload(file: UploadFile | None) -> str | None:
    if file is None:
        return None

    if file.content_type not in {"image/jpeg", "image/png", "image/webp", "image/gif"}:
        raise HTTPException(status_code=415, detail="Only JPEG, PNG, WebP, and GIF images are supported")
    if file.filename:
        ext = Path(file.filename).suffix.lower()
        if ext and ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(status_code=415, detail="Unsupported image file extension")
    content = await file.read()
    if not content:
        raise HTTPException(status_code=422, detail="Uploaded image file is empty")
    upload_limit_mb = min(settings.max_upload_mb, 4) if settings.environment == "production" else settings.max_upload_mb
    if len(content) > upload_limit_mb * 1024 * 1024:
        raise HTTPException(status_code=413, detail=f"Image exceeds the {upload_limit_mb} MB upload limit")
    signatures = IMAGE_SIGNATURES[file.content_type]
    valid_signature = any(content.startswith(signature) for signature in signatures)
    if file.content_type == "image/webp":
        valid_signature = valid_signature and len(content) >= 12 and content[8:12] == b"WEBP"
    if not valid_signature:
        raise HTTPException(status_code=415, detail="File content does not match its declared image type")

    # Fully decode and re-encode every upload off the event loop. This rejects
    # corrupt/polyglot files, removes EXIF/GPS metadata, normalizes orientation,
    # and prevents browser delivery of attacker-controlled trailing bytes.
    try:
        content, output_content_type = await asyncio.to_thread(
            _sanitize_and_reencode_image,
            content,
            file.content_type,
            settings.max_image_megapixels,
        )
    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError) as exc:
        raise HTTPException(status_code=415, detail="Image is corrupt or unsafe to process") from exc

    cld_config = get_cloudinary_config()
    if cld_config:
        import cloudinary
        import cloudinary.uploader

        cloudinary.config(
            cloud_name=cld_config["cloud_name"],
            api_key=cld_config["api_key"],
            api_secret=cld_config["api_secret"],
            secure=True,
        )
        try:
            result = await asyncio.wait_for(asyncio.to_thread(
                cloudinary.uploader.upload,
                content,
                folder="urbanfix/evidence",
                resource_type="image",
                use_filename=False,
                unique_filename=True,
                overwrite=False,
            ), timeout=30)
            reset_storage_error()
            return result["secure_url"]
        except Exception as exc:
            err_name = type(exc).__name__
            record_storage_error(err_name)
            logger.exception("Cloudinary upload failed: %s", err_name)
            if settings.environment == "production":
                raise HTTPException(status_code=502, detail="Evidence storage is temporarily unavailable") from exc

    if settings.environment == "production":
        raise HTTPException(status_code=503, detail="Evidence storage is not configured")

    upload_root = upload_directory()
    upload_root.mkdir(parents=True, exist_ok=True)
    suffix = SAFE_SUFFIX[output_content_type]
    file_name = f"{uuid4().hex}{suffix}"
    destination = upload_root / file_name
    destination.write_bytes(content)
    return f"/uploads/{file_name}"
