from __future__ import annotations

import asyncio
from datetime import datetime, timedelta, timezone
from io import BytesIO
import json

from fastapi.testclient import TestClient
from PIL import Image
import pytest

from app.core.config import settings
from app.db.repository import civic_repo, now_utc
from app.main import app
from app.schemas.complaint import ComplaintCreate, Location, ResolutionEvidenceCreate
from app.services.ai.gemini import (
    analyze_complaint,
    clear_analysis_cache,
    get_last_ai_error,
    reset_ai_error,
)
from app.services.audit import record_audit_event
from app.services.reporter_access import create_reporter_access, verify_reporter_access


def _reset_repo() -> None:
    civic_repo.use_memory = True
    civic_repo.connection_error = None
    civic_repo.memory = {
        "complaints": [],
        "contractors": [],
        "offers": [],
        "discussions": [],
        "repair_requests": [],
        "geocoding_cache": [],
        "users": [],
        "sessions": [],
        "audit_events": [],
        "idempotency_keys": [],
        "webhook_events": [],
        "report_owners": [],
        "discussion_votes": [],
    }
    clear_analysis_cache()
    reset_ai_error()


def _create_jpeg(color: str = "blue") -> bytes:
    img = Image.new("RGB", (24, 24), color)
    buf = BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def _login_admin(client: TestClient) -> dict:
    resp = client.post(
        "/api/auth/login",
        json={"email": settings.admin_username, "password": settings.admin_password},
    )
    assert resp.status_code == 200
    csrf = resp.json().get("csrf_token")
    return {"X-CSRF-Token": csrf} if csrf else {}


def _login_officer(client: TestClient, username: str = "officer.ccc") -> dict:
    resp = client.post("/api/auth/demo-officer-login", json={"username": username})
    assert resp.status_code == 200
    csrf = resp.json().get("csrf_token")
    return {"X-CSRF-Token": csrf} if csrf else {}


# ---------------------------------------------------------------------------
# 1. Security: Regex injection, upload validation, unsafe URL schemes, CORS
# ---------------------------------------------------------------------------


def test_uploads_rejects_regex_and_special_filenames():
    _reset_repo()
    client = TestClient(app)

    for bad_name in ("(a+)+$", "file$with$regex.jpg", "bad name.jpg", "..secret.jpg"):
        resp = client.get(f"/uploads/{bad_name}")
        assert resp.status_code == 400
        assert asyncio.run(civic_repo.find_complaint_by_evidence_filename(bad_name)) is None


def test_schema_rejects_unsafe_media_url_schemes():
    unsafe_urls = [
        "javascript:alert(1)",
        "data:image/svg+xml,<svg onload=alert(1)>",
        "file:///etc/passwd",
        "vbscript:msgbox(1)",
        "   ",
    ]
    for bad in unsafe_urls:
        with pytest.raises(ValueError):
            ComplaintCreate(
                description="Broken streetlight near Agrabad",
                location=Location(area="Agrabad, Chattogram"),
                image_url=bad,
            )
        with pytest.raises(ValueError):
            ResolutionEvidenceCreate(
                after_image_url=bad,
                completion_note="Fixed the broken light pole.",
            )

    # Valid schemes remain accepted
    ok_complaint = ComplaintCreate(
        description="Broken streetlight near Agrabad",
        location=Location(area="Agrabad, Chattogram"),
        image_url="https://res.cloudinary.com/demo/image/upload/v1/sample.jpg",
    )
    assert ok_complaint.image_url.startswith("https://")
    ok_ev = ResolutionEvidenceCreate(
        after_image_url="/uploads/fixed_123.jpg",
        completion_note="Fixed the broken light pole.",
    )
    assert ok_ev.after_image_url == "/uploads/fixed_123.jpg"


def test_upload_rejects_empty_file_and_dangerous_extension():
    _reset_repo()
    asyncio.run(civic_repo.ensure_demo_data())
    client = TestClient(app)
    headers = _login_admin(client)

    # Empty 0-byte upload on /api/complaints/analyze
    empty_resp = client.post(
        "/api/complaints/analyze",
        data={"description": "Large pothole on road"},
        files={"image": ("empty.jpg", b"", "image/jpeg")},
    )
    assert empty_resp.status_code == 422

    # Transition CP-9082 to In Progress so evidence upload is permitted
    cid = "CP-9082"
    r_ack = client.patch(f"/api/complaints/{cid}/status", json={"status": "Acknowledged"}, headers=headers)
    assert r_ack.status_code == 200
    r_prog = client.patch(f"/api/complaints/{cid}/status", json={"status": "In Progress"}, headers=headers)
    assert r_prog.status_code == 200

    # Dangerous extension (.svg) even with spoofed image/jpeg content-type
    bad_ext = client.post(
        f"/api/complaints/{cid}/evidence/upload",
        data={"completion_note": "Attempted svg upload"},
        files={"image": ("exploit.svg", _create_jpeg(), "image/jpeg")},
        headers=headers,
    )
    assert bad_ext.status_code == 415

    # Empty 0-byte evidence upload
    empty_ev = client.post(
        f"/api/complaints/{cid}/evidence/upload",
        data={"completion_note": "Empty file upload"},
        files={"image": ("proof.jpg", b"", "image/jpeg")},
        headers=headers,
    )
    assert empty_ev.status_code == 422


def test_cors_preflight_allows_reporter_token_and_authorization():
    _reset_repo()
    client = TestClient(app)
    origin = settings.cors_origins[0]
    resp = client.options(
        "/api/track/CP-9082",
        headers={
            "Origin": origin,
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "X-Reporter-Token, Authorization",
        },
    )
    assert resp.status_code == 200
    allowed_headers = resp.headers.get("access-control-allow-headers", "").lower()
    assert "x-reporter-token" in allowed_headers
    assert "authorization" in allowed_headers


def test_global_exception_handler_returns_clean_json_without_stacktrace(monkeypatch):
    _reset_repo()

    async def boom(*args, **kwargs):
        raise RuntimeError("sensitive internal db secret leak")

    monkeypatch.setattr(civic_repo, "find_one", boom)
    client = TestClient(app, raise_server_exceptions=False)
    resp = client.get("/api/complaints/CP-9082", headers={"X-Request-ID": "req-audit-500"})
    assert resp.status_code == 500
    body = resp.json()
    assert body["detail"] == "Internal server error"
    assert body["request_id"] == "req-audit-500"
    assert "sensitive internal db secret leak" not in resp.text


# ---------------------------------------------------------------------------
# 2. Gemini AI Hardening: Fenced JSON, Empty Candidates, Caching, Health
# ---------------------------------------------------------------------------


def test_gemini_fenced_json_and_cache_deduplication(monkeypatch):
    _reset_repo()
    calls = {"count": 0}

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            payload = {
                "category": "Road Infrastructure",
                "severity": "High",
                "confidence": 0.91,
                "department": "Public Works Department",
                "summary": "Deep asphalt pothole obstructing road traffic.",
                "reasoning": "Clear structural pavement collapse visible.",
                "recommended_action": "Patch asphalt and place hazard cones.",
                "safety_flag": False,
                "multi_issue_detected": False,
                "is_civic_issue": True,
                "detected_language": "English",
                "citizen_response": "Thank you, your road issue is logged.",
            }
            return {
                "candidates": [
                    {"content": {"parts": [{"text": f"```json\n{json.dumps(payload)}\n```"}]}}
                ]
            }

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return None

        async def post(self, *args, **kwargs):
            calls["count"] += 1
            return FakeResponse()

    monkeypatch.setattr("app.services.ai.gemini.httpx.AsyncClient", FakeClient)
    monkeypatch.setattr(settings, "gemini_api_key", "test-cache-key")

    img = _create_jpeg("red")
    first = asyncio.run(
        analyze_complaint("Pothole on main street", image_bytes=img, image_mime_type="image/jpeg")
    )
    second = asyncio.run(
        analyze_complaint("Pothole on main street", image_bytes=img, image_mime_type="image/jpeg")
    )

    assert calls["count"] == 1, "Identical image+text analysis should hit TTL cache and avoid duplicate Gemini call"
    assert first["ai_status"] == "completed"
    assert first["category"] == "Road Infrastructure"
    assert first["recommended_action"] == "Patch asphalt and place hazard cones."
    assert second["category"] == first["category"]
    assert get_last_ai_error() is None


def test_gemini_empty_candidates_fallback_not_cached_and_reported_in_health(monkeypatch):
    _reset_repo()
    calls = {"count": 0}

    class EmptyResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {"candidates": []}

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, *args):
            return None

        async def post(self, *args, **kwargs):
            calls["count"] += 1
            return EmptyResponse()

    monkeypatch.setattr("app.services.ai.gemini.httpx.AsyncClient", FakeClient)
    monkeypatch.setattr(settings, "gemini_api_key", "test-fallback-key")

    img = _create_jpeg("green")
    first = asyncio.run(
        analyze_complaint("Broken drain flooding lane", image_bytes=img, image_mime_type="image/jpeg")
    )
    assert first["ai_status"] == "unavailable"
    assert first["analysis_source"] == "fallback-rules"
    assert get_last_ai_error() == "invalid-response"

    # Health endpoints must distinguish degraded Gemini from healthy DB
    client = TestClient(app)
    health = client.get("/api/health").json()
    assert health["ai"] == "gemini-degraded-fallback"
    assert health["ai_error"] == "invalid-response"

    sys_health = client.get("/api/system-health").json()
    assert sys_health["ai"]["status"] == "degraded"
    assert sys_health["ai"]["error"] == "invalid-response"

    # Fallback responses must NEVER be cached (second call must attempt Gemini again)
    prev_calls = calls["count"]
    asyncio.run(
        analyze_complaint("Broken drain flooding lane", image_bytes=img, image_mime_type="image/jpeg")
    )
    assert calls["count"] > prev_calls


# ---------------------------------------------------------------------------
# 3. Authority Workflow, Null Safety, Concurrency, Timezone & Audit Chain
# ---------------------------------------------------------------------------


def test_work_history_includes_total_pages_and_handles_missing_location():
    _reset_repo()
    asyncio.run(civic_repo.ensure_demo_data())
    ts = now_utc()
    asyncio.run(
        civic_repo.insert_one(
            "complaints",
            {
                "complaint_id": "CP-NOLOC-1",
                "description": "Report with missing location object",
                "location": None,
                "category": "Other",
                "severity": "Low",
                "department": "General",
                "assigned_authority": {"authority_id": "AUTH-CCC", "authority_name": "Chattogram City Corporation"},
                "priority_score": 25,
                "status": "Assigned",
                "created_at": ts,
                "updated_at": ts,
                "status_history": [],
            },
        )
    )

    client = TestClient(app)
    _login_admin(client)

    wh = client.get("/api/operations/work-history", params={"search": "missing", "limit": 5})
    assert wh.status_code == 200
    data = wh.json()
    assert "total_pages" in data
    assert data["total_pages"] >= 1
    assert any(item["complaint_id"] == "CP-NOLOC-1" for item in data["items"])

    queue = client.get("/api/operations/queue", params={"search": "missing"})
    assert queue.status_code == 200
    assert any(item["complaint_id"] == "CP-NOLOC-1" for item in queue.json()["items"])

    analytics = client.get("/api/analytics")
    assert analytics.status_code == 200

    dash = client.get("/api/dashboard")
    assert dash.status_code == 200


def test_officer_override_resolves_authority_when_final_authority_id_omitted():
    _reset_repo()
    asyncio.run(civic_repo.ensure_demo_data())
    ts = now_utc()
    asyncio.run(
        civic_repo.insert_one(
            "complaints",
            {
                "complaint_id": "CP-NR-99",
                "description": "Pothole near Agrabad Commercial Area",
                "location": {"area": "Agrabad, Chattogram", "latitude": 22.3262, "longitude": 91.8124},
                "category": "Other",
                "severity": "Medium",
                "department": "Needs Review",
                "assigned_authority": {"authority_id": None, "routing_status": "needs_review"},
                "priority_score": 40,
                "needs_review": True,
                "status": "Needs Review",
                "created_at": ts,
                "updated_at": ts,
                "status_history": [],
            },
        )
    )

    client = TestClient(app)
    headers = _login_admin(client)
    resp = client.patch(
        "/api/complaints/CP-NR-99/override",
        json={
            "final_category": "Road Infrastructure",
            "final_department": "Engineering Department (Road Maintenance)",
            "reason": "Verified road damage in Agrabad",
        },
        headers=headers,
    )
    assert resp.status_code == 200
    updated = resp.json()
    assert updated["assigned_authority"]["routing_status"] == "assigned"
    assert updated["assigned_authority"]["authority_id"] == "AUTH-CCC"


def test_concurrent_status_conflict_returns_409(monkeypatch):
    _reset_repo()
    asyncio.run(civic_repo.ensure_demo_data())
    client = TestClient(app)
    headers = _login_admin(client)

    async def simulate_race(*args, **kwargs):
        return None

    monkeypatch.setattr(civic_repo, "update_one_conditional", simulate_race)
    resp = client.patch(
        "/api/complaints/CP-9082/status",
        json={"status": "Acknowledged", "note": "Concurrent race test"},
        headers=headers,
    )
    assert resp.status_code == 409
    assert "concurrently" in resp.json()["detail"].lower()


def test_naive_datetimes_in_reporter_access_and_sla_resolution_do_not_crash():
    _reset_repo()
    asyncio.run(civic_repo.ensure_demo_data())

    # 1. Naive expires_at on report_owners (as MongoDB returns naive UTC datetimes)
    token = asyncio.run(create_reporter_access("CP-9082", "citizen@example.com"))
    naive_future = (datetime.now(timezone.utc) + timedelta(days=5)).replace(tzinfo=None)
    civic_repo.memory["report_owners"][0]["expires_at"] = naive_future
    verified = asyncio.run(verify_reporter_access("CP-9082", token))
    assert verified is not None

    # 2. Naive sla_due_at when transitioning complaint to Resolved
    civic_repo.memory["complaints"][0]["sla_due_at"] = naive_future
    civic_repo.memory["complaints"][0]["status"] = "Evidence Uploaded"
    civic_repo.memory["complaints"][0]["resolution_evidence"] = {
        "after_image_url": "/uploads/fixed.jpg",
        "completion_note": "Work completed",
    }
    client = TestClient(app)
    headers = _login_admin(client)
    resp = client.patch(
        "/api/complaints/CP-9082/status",
        json={"status": "Resolved", "note": "Verified completion"},
        headers=headers,
    )
    assert resp.status_code == 200
    assert resp.json()["sla_status"] == "Met"


def test_officer_rbac_blocks_admin_only_endpoints():
    _reset_repo()
    asyncio.run(civic_repo.ensure_demo_data())
    unauth = TestClient(app)
    assert unauth.get("/api/dashboard").status_code == 401
    assert unauth.get("/api/operations/verification-queue").status_code == 401

    officer_client = TestClient(app)
    headers = _login_officer(officer_client, "officer.ccc")
    assert officer_client.get("/api/dashboard").status_code == 403
    assert officer_client.get("/api/operations/verification-queue").status_code == 403
    assert officer_client.post(
        "/api/operations/verify/CP-9082",
        json={"action": "approve", "note": "Officer attempting admin verify"},
        headers=headers,
    ).status_code == 403


def test_audit_hash_chain_scales_past_500_events():
    _reset_repo()
    base_time = now_utc() - timedelta(minutes=600)
    # Seed 505 unrelated events so a 500-doc list_all() would miss newer events
    civic_repo.memory["audit_events"] = [
        {
            "event_id": f"AUD-NOISE-{i}",
            "entity_type": "other",
            "entity_id": f"X-{i}",
            "action": "noop",
            "created_at": base_time + timedelta(seconds=i),
            "event_hash": f"hash-{i}",
        }
        for i in range(505)
    ]

    actor = {"user_id": "USR-1", "role": "admin"}
    first = asyncio.run(record_audit_event("complaint", "CP-CHAIN", "created", actor))
    second = asyncio.run(record_audit_event("complaint", "CP-CHAIN", "updated", actor))
    assert second["previous_hash"] == first["event_hash"]


def test_atomic_discussion_upvote_prevents_double_vote():
    _reset_repo()
    asyncio.run(civic_repo.ensure_demo_data())
    client = TestClient(app)
    headers = _login_admin(client)

    posts = client.get("/api/discussions").json()["posts"]
    post_id = posts[0]["post_id"]
    initial_upvotes = posts[0]["upvotes"]

    first = client.post(f"/api/discussions/{post_id}/upvote", headers=headers)
    assert first.status_code == 200
    assert first.json()["upvotes"] == initial_upvotes + 1

    duplicate = client.post(f"/api/discussions/{post_id}/upvote", headers=headers)
    assert duplicate.status_code == 409
