from __future__ import annotations

from datetime import datetime
from typing import Any

from app.db.repository import now_utc


def safe_location_area(item: dict | None) -> str:
    """Safely extract the human-readable area string from a complaint document."""
    if not isinstance(item, dict):
        return ""
    loc = item.get("location")
    if isinstance(loc, dict):
        return str(loc.get("area") or "")
    if isinstance(loc, str):
        return loc
    return ""


def build_evidence_update(
    complaint: dict,
    *,
    image_url: str,
    completion_note: str,
    user: dict,
    uploaded_by: str | None = None,
    gps_latitude: float | None = None,
    gps_longitude: float | None = None,
    now: datetime | None = None,
) -> tuple[dict[str, Any], dict[str, Any], int]:
    """Build atomic update payload and version record for resolution evidence uploads.

    Shared by JSON evidence attachment (POST /{id}/evidence) and multipart upload
    (POST /{id}/evidence/upload) so both paths enforce identical versioning, status
    history, and approval semantics.
    """
    timestamp = now or now_utc()
    now_iso = timestamp.isoformat() if hasattr(timestamp, "isoformat") else str(timestamp)
    uploader_name = uploaded_by or user.get("name") or user.get("username") or user.get("user_id")

    history = list(complaint.get("status_history") or [])
    if complaint.get("status") in {"In Progress", "Rejected"}:
        history.append({
            "status": "Resolution Submitted",
            "note": (
                "Field team submitted work for verification."
                if complaint.get("status") == "In Progress"
                else "Field team resubmitted corrected work evidence."
            ),
            "at": timestamp,
            "actor_id": user["user_id"],
            "actor_role": user["role"],
        })
    history.append({
        "status": "Evidence Uploaded",
        "note": completion_note,
        "at": timestamp,
        "uploaded_by": uploader_name,
        "actor_id": user["user_id"],
        "actor_role": user["role"],
    })

    evidence_versions = [dict(ev) for ev in (complaint.get("evidence_versions") or [])]
    for ev in evidence_versions:
        if ev.get("verification_status") == "pending":
            ev["verification_status"] = "superseded"
    version_num = len(evidence_versions) + 1

    version_record: dict[str, Any] = {
        "version": version_num,
        "image_url": image_url,
        "after_image_url": image_url,
        "url": image_url,
        "completion_note": completion_note,
        "completion_notes": completion_note,
        "uploaded_by": uploader_name,
        "uploaded_at": now_iso,
        "actor_id": user.get("user_id"),
        "actor_role": user.get("role"),
        "verification_status": "pending",
        "admin_feedback": None,
    }
    if gps_latitude is not None and gps_longitude is not None:
        version_record["gps"] = {"latitude": gps_latitude, "longitude": gps_longitude}
    evidence_versions.append(version_record)

    approvals = dict(complaint.get("resolution_approvals") or {})
    approvals["officer_submission"] = True
    if not complaint.get("assigned_contractor_id"):
        approvals.pop("contractor", None)

    changes: dict[str, Any] = {
        "status": "Evidence Uploaded",
        "resolution_evidence": version_record,
        "evidence_versions": evidence_versions,
        "current_evidence_version": version_num,
        "after_image_url": image_url,
        "completion_notes": completion_note,
        "officer_evidence_submitted": True,
        "work_completed_at": complaint.get("work_completed_at") or timestamp,
        "rejection_reason": None,
        "admin_verified": False,
        "resolution_approvals": approvals,
        "status_history": history,
        "resolution_submitted_at": complaint.get("resolution_submitted_at") or timestamp,
        "updated_at": timestamp,
    }
    return changes, version_record, version_num
