from datetime import datetime

from pydantic import BaseModel

LEAD_STATUSES = ["new", "contacted", "qualified", "converted", "lost"]
LEAD_SOURCES = ["website", "referral", "cold_call", "email_campaign", "social_media", "event", "other"]


class LeadCreate(BaseModel):
    name: str
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    source: str | None = None
    status: str = "new"
    notes: str | None = None
    assigned_to: str | None = None
    custom_values: dict = {}


class LeadUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    company: str | None = None
    source: str | None = None
    status: str | None = None
    notes: str | None = None
    assigned_to: str | None = None
    custom_values: dict | None = None


class LeadOut(BaseModel):
    id: str
    name: str
    email: str | None
    phone: str | None
    company: str | None
    source: str | None
    status: str
    notes: str | None
    assigned_to: str | None
    custom_values: dict
    converted_org_id: str | None
    converted_contact_id: str | None
    converted_engagement_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class LeadConvertRequest(BaseModel):
    """What the user fills in at the moment of converting a lead."""
    org_name: str               # pre-filled from lead.company, user can edit
    engagement_title: str       # e.g. "Initial Project", "AMC Discussion"
    engagement_value: float | None = None
    contact_role: str | None = None   # e.g. "Decision Maker"


class LeadConvertResult(BaseModel):
    org_id: str
    contact_id: str
    engagement_id: str
