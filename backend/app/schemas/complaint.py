from datetime import datetime
from typing import Any, Dict, List, Optional, Literal
from urllib.parse import urlparse

from pydantic import BaseModel, Field, field_validator


def validate_media_url(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Media URL cannot be empty")
    if any(ch in cleaned for ch in ("\r", "\n", "\x00")):
        raise ValueError("Media URL contains illegal control characters")
    if cleaned.startswith(("/uploads/", "/assets/")):
        if ".." in cleaned or cleaned.startswith("//"):
            raise ValueError("Invalid relative media URL")
        return cleaned
    parsed = urlparse(cleaned)
    if parsed.scheme.lower() in {"http", "https"} and bool(parsed.netloc):
        return cleaned
    raise ValueError("Media URL must use http(s):// or a local /uploads/ path")


class Location(BaseModel):
    area: str = Field(..., min_length=2, max_length=200, examples=["Main Market, Block C"])
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    source: Optional[Literal["photo_exif", "device_gps", "map_pin", "manual"]] = None
    confirmed: bool = False
    accuracy_meters: Optional[float] = Field(default=None, ge=0, le=100_000)
    captured_at: Optional[datetime] = None


class ComplaintCreate(BaseModel):
    description: str = Field(..., min_length=3, max_length=4000)
    location: Location
    category_hint: Optional[str] = Field(default=None, max_length=100)
    image_url: Optional[str] = Field(default=None, max_length=2000)
    image_quality: Optional[str] = Field(default="usable", pattern="^(usable|blurry|dark|missing)$", examples=["usable", "blurry", "dark", "missing"])
    reporter_name: Optional[str] = Field(default=None, max_length=100)
    reporter_contact: Optional[str] = Field(default=None, max_length=200)
    source_fingerprint: Optional[str] = Field(default=None, max_length=200)

    @field_validator("image_url")
    @classmethod
    def _validate_image_url(cls, value: Optional[str]) -> Optional[str]:
        return validate_media_url(value)


class ComplaintStatusUpdate(BaseModel):
    status: str = Field(
        ...,
        pattern="^(Submitted|Needs Review|Assigned|Contractor Offer Sent|Acknowledged|In Progress|Resolution Submitted|Evidence Uploaded|Verification|Resolved|Reopened - Needs Review|Rejected)$",
        examples=["Assigned", "In Progress", "Resolved"],
    )
    note: Optional[str] = Field(default=None, max_length=1000)


class OfficerOverride(BaseModel):
    final_category: Optional[Literal["Road Infrastructure", "Waste Management", "Water Supply", "Drainage / Sewerage", "Street Lighting", "Public Infrastructure", "Other"]] = None
    final_severity: Optional[Literal["Critical", "High", "Medium", "Low"]] = None
    final_department: Optional[str] = Field(default=None, max_length=120)
    final_authority_id: Optional[str] = Field(default=None, max_length=120)
    reason: str = Field(..., min_length=3, max_length=1000)


class ComplaintProgressUpdate(BaseModel):
    note: str = Field(..., min_length=3, max_length=1000)


class AffectedTooCreate(BaseModel):
    source_fingerprint: Optional[str] = None
    note: Optional[str] = Field(default=None, max_length=1000)


class ResolutionEvidenceCreate(BaseModel):
    before_image_url: Optional[str] = Field(default=None, max_length=2000)
    after_image_url: str = Field(..., min_length=3, max_length=2000)
    gps_latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    gps_longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    completion_note: str = Field(..., min_length=3, max_length=2000)
    uploaded_by: str = Field(default="field-team", max_length=120)

    @field_validator("before_image_url", "after_image_url")
    @classmethod
    def _validate_evidence_urls(cls, value: Optional[str]) -> Optional[str]:
        return validate_media_url(value)


class EvidenceVersion(BaseModel):
    version: int = Field(default=1, ge=1)
    image_url: str = Field(..., max_length=2000)
    after_image_url: Optional[str] = Field(default=None, max_length=2000)
    url: Optional[str] = Field(default=None, max_length=2000)
    completion_note: str = Field(..., max_length=2000)
    uploaded_by: str = Field(default="field-team", max_length=120)
    uploaded_at: datetime
    actor_id: Optional[str] = None
    actor_role: Optional[str] = None
    verification_status: Literal["pending", "approved", "rejected", "superseded"] = "pending"
    admin_feedback: Optional[str] = None
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    gps: Optional[Dict[str, float]] = None


class EvidenceEditRequest(BaseModel):
    completion_note: str = Field(..., min_length=3, max_length=2000)


class AdminVerificationRequest(BaseModel):
    action: Literal["approve", "reject"]
    note: Optional[str] = Field(default=None, max_length=2000)


class CitizenVerificationCreate(BaseModel):
    fixed: bool
    note: Optional[str] = None


class ReporterVerificationCreate(BaseModel):
    token: str = Field(..., min_length=20, max_length=200)
    outcome: Literal["fixed", "partially_fixed", "not_fixed", "cannot_verify"]
    note: Optional[str] = Field(default=None, max_length=1000)


class ResolutionApprovalCreate(BaseModel):
    stakeholder: str = Field(..., pattern="^(contractor|reporter|government)$")
    approved: bool = True
    note: Optional[str] = None


class ContractorRatingCreate(BaseModel):
    score: int = Field(..., ge=1, le=5)
    token: Optional[str] = Field(default=None, max_length=200)


class Complaint(BaseModel):
    complaint_id: str
    description: str
    location: Location
    image_url: Optional[str] = None
    category: str
    severity: str
    ai_category: Optional[str] = None
    ai_severity: Optional[str] = None
    ai_department: Optional[str] = None
    ai_reasoning: Optional[str] = None
    confidence: float
    summary: str
    department: str
    assigned_authority: Optional[Dict[str, Any]] = None
    initial_assigned_authority: Optional[Dict[str, Any]] = None
    priority_score: int
    priority_breakdown: Dict[str, int]
    duplicate_count: int = 1
    affected_count: int = 1
    needs_review: bool = False
    review_reason: Optional[str] = None
    review_type: Optional[str] = None
    officer_evidence_submitted: bool = False
    previous_resolution_evidence: Optional[Dict[str, Any]] = None
    sla_minutes: int = 1440
    sla_due_at: Optional[datetime] = None
    sla_status: str = "On Track"
    recurring_count_90d: int = 0
    hotspot_warning: bool = False
    safety_flag: bool = False
    low_quality_image: bool = False
    missing_location: bool = False
    multi_issue_detected: bool = False
    public_reporter_visible: bool = False
    data_label: str = "Live"
    status: str = "Submitted"
    channel: str = "Portal"
    created_at: datetime
    updated_at: datetime
    final_decision: Optional[Dict[str, Any]] = None
    resolution_evidence: Optional[Dict[str, Any]] = None
    evidence_versions: List[Dict[str, Any]] = Field(default_factory=list)
    current_evidence_version: Optional[int] = None
    admin_verified: bool = False
    admin_verification: Optional[Dict[str, Any]] = None
    rejection_reason: Optional[str] = None
    work_completed_at: Optional[datetime] = None
    citizen_verification: Optional[Dict[str, Any]] = None
    status_history: List[Dict[str, Any]] = Field(default_factory=list)


class ComplaintList(BaseModel):
    complaints: List[Complaint]
