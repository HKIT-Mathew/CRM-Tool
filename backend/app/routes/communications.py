"""
Omnichannel communications route.
Handles email templates and the send-email action (with template variable substitution).
"""
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.models.activity import Activity
from app.models.contact import Contact
from app.models.engagement import Engagement
from app.models.organization import Organization
from app.schemas.engagement import ActivityOut
from app.services import email_template_service

router = APIRouter(tags=["Communications"])


# ── Email Templates ──────────────────────────────────────────────────────────

class TemplateCreate(BaseModel):
    name: str
    subject: str
    body: str
    category: str | None = None


class TemplateOut(BaseModel):
    id: str
    name: str
    subject: str
    body: str
    category: str | None

    model_config = {"from_attributes": True}


@router.get("/email-templates", response_model=list[TemplateOut])
async def list_templates(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await email_template_service.list_templates(db)


@router.post("/email-templates", response_model=TemplateOut, status_code=status.HTTP_201_CREATED)
async def create_template(data: TemplateCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await email_template_service.create_template(db, data.name, data.subject, data.body, data.category)


@router.patch("/email-templates/{template_id}", response_model=TemplateOut)
async def update_template(template_id: str, data: TemplateCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    t = await email_template_service.get_template(db, template_id)
    if not t:
        raise HTTPException(status_code=404, detail="Template not found")
    return await email_template_service.update_template(db, t, data.model_dump(exclude_none=True))


@router.delete("/email-templates/{template_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_template(template_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    t = await email_template_service.get_template(db, template_id)
    if not t:
        raise HTTPException(status_code=404, detail="Template not found")
    await email_template_service.delete_template(db, t)


# ── Send Email ────────────────────────────────────────────────────────────────

class SendEmailRequest(BaseModel):
    contact_id: str
    engagement_id: str
    subject: str
    body: str
    template_id: str | None = None  # optional — used to log which template was used


@router.post("/send-email", response_model=ActivityOut, status_code=status.HTTP_201_CREATED)
async def send_email(
    data: SendEmailRequest,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    # Look up contact for email address and variable substitution
    contact_result = await db.execute(select(Contact).where(Contact.id == data.contact_id))
    contact = contact_result.scalar_one_or_none()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    if not contact.email:
        raise HTTPException(status_code=400, detail="Contact has no email address")

    # Verify engagement exists
    eng_result = await db.execute(select(Engagement).where(Engagement.id == data.engagement_id))
    eng = eng_result.scalar_one_or_none()
    if not eng:
        raise HTTPException(status_code=404, detail="Engagement not found")

    # Resolve context for variable substitution
    org_result = await db.execute(select(Organization).where(Organization.id == contact.organization_id))
    org = org_result.scalar_one_or_none()

    context = {
        "contact_name": contact.name,
        "contact_email": contact.email or "",
        "contact_role": contact.role or "",
        "org_name": org.name if org else "",
        "org_industry": org.industry if org else "",
        "engagement_title": eng.title,
    }

    subject, body = email_template_service.render_template(data.subject, data.body, context)

    # Attempt to actually send
    from app.core.config import settings
    sent = False
    if settings.SMTP_FROM and settings.SMTP_USER:
        from app.core.email import send_email as smtp_send
        try:
            smtp_send(contact.email, subject, body)
            sent = True
        except Exception:
            pass  # Log the activity regardless

    # Always log as an activity so it appears in the timeline
    activity = Activity(
        engagement_id=data.engagement_id,
        activity_type="email",
        subject=subject,
        body=body,
        occurred_at=date.today().isoformat(),
        recipient_email=contact.email,
    )
    db.add(activity)
    await db.commit()
    await db.refresh(activity)
    return activity


# ── Communication history ──────────────────────────────────────────────────

@router.get("/contacts/{contact_id}/communications", response_model=list[ActivityOut])
async def contact_communications(
    contact_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    """All emails and calls for this contact across all their org's engagements."""
    contact_result = await db.execute(select(Contact).where(Contact.id == contact_id))
    contact = contact_result.scalar_one_or_none()
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")

    eng_result = await db.execute(
        select(Engagement).where(Engagement.organization_id == contact.organization_id)
    )
    eng_ids = [e.id for e in eng_result.scalars().all()]

    if not eng_ids:
        return []

    result = await db.execute(
        select(Activity)
        .where(Activity.engagement_id.in_(eng_ids))
        .where(Activity.activity_type.in_(["email", "call"]))
        .order_by(Activity.created_at.desc())
    )
    return result.scalars().all()
