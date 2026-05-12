from datetime import datetime

from pydantic import BaseModel


class EngagementCreate(BaseModel):
    organization_id: str
    title: str
    description: str | None = None
    status: str = "prospect"
    value: float | None = None
    start_date: str | None = None
    renewal_date: str | None = None
    assigned_to: str | None = None
    custom_values: dict = {}


class EngagementUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    status: str | None = None
    value: float | None = None
    start_date: str | None = None
    renewal_date: str | None = None
    assigned_to: str | None = None
    custom_values: dict | None = None


class EngagementOut(BaseModel):
    id: str
    organization_id: str
    title: str
    description: str | None
    status: str
    value: float | None
    start_date: str | None
    renewal_date: str | None
    assigned_to: str | None
    custom_values: dict
    created_at: datetime

    model_config = {"from_attributes": True}


class PipelineCard(BaseModel):
    """Engagement shape used by the Kanban board — includes org_name."""
    id: str
    organization_id: str
    org_name: str
    title: str
    status: str
    value: float | None
    renewal_date: str | None
    created_at: datetime

    model_config = {"from_attributes": True}

    @classmethod
    def from_engagement(cls, eng: "Engagement") -> "PipelineCard":
        return cls(
            id=eng.id,
            organization_id=eng.organization_id,
            org_name=eng.organization.name if eng.organization else "—",
            title=eng.title,
            status=eng.status,
            value=float(eng.value) if eng.value is not None else None,
            renewal_date=eng.renewal_date,
            created_at=eng.created_at,
        )


class DashboardSummary(BaseModel):
    active_engagements: int
    overdue_followups: int
    renewals_next_30_days: int
    stale_engagements_60d: int
    as_of: str


class ActivityCreate(BaseModel):
    activity_type: str
    subject: str
    body: str | None = None
    occurred_at: str | None = None
    duration_minutes: int | None = None
    recipient_email: str | None = None


class ActivityOut(BaseModel):
    id: str
    engagement_id: str
    activity_type: str
    subject: str
    body: str | None
    occurred_at: str | None
    duration_minutes: int | None
    recipient_email: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
