from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.schemas.engagement import DashboardSummary, EngagementOut
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


class FollowUpContact(BaseModel):
    """Contact enriched with org_name for the follow-ups page."""
    id: str
    name: str
    email: str | None
    phone: str | None
    role: str | None
    follow_up_date: str | None
    organization_id: str
    org_name: str

    model_config = {"from_attributes": True}

    @classmethod
    def from_contact(cls, c: object) -> "FollowUpContact":
        return cls(
            id=c.id, name=c.name, email=c.email, phone=c.phone, role=c.role,
            follow_up_date=c.follow_up_date, organization_id=c.organization_id,
            org_name=c.organization.name if c.organization else "—",
        )


@router.get("/summary", response_model=DashboardSummary)
async def summary(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await dashboard_service.get_summary(db)


@router.get("/follow-ups", response_model=list[FollowUpContact])
async def overdue_followups(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    contacts = await dashboard_service.get_overdue_followups(db)
    return [FollowUpContact.from_contact(c) for c in contacts]


@router.get("/follow-ups/upcoming", response_model=list[FollowUpContact])
async def upcoming_followups(
    days: int = Query(14),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    contacts = await dashboard_service.get_upcoming_followups(db, days)
    return [FollowUpContact.from_contact(c) for c in contacts]


@router.get("/renewals", response_model=list[EngagementOut])
async def upcoming_renewals(
    days: int = Query(30),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await dashboard_service.get_upcoming_renewals(db, days)


@router.get("/stale", response_model=list[EngagementOut])
async def stale_engagements(
    days: int = Query(60),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await dashboard_service.get_stale_engagements(db, days)
