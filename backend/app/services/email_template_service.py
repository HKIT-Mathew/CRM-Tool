from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.email_template import EmailTemplate


async def list_templates(db: AsyncSession) -> list[EmailTemplate]:
    result = await db.execute(select(EmailTemplate).order_by(EmailTemplate.category, EmailTemplate.name))
    return list(result.scalars().all())


async def get_template(db: AsyncSession, template_id: str) -> EmailTemplate | None:
    result = await db.execute(select(EmailTemplate).where(EmailTemplate.id == template_id))
    return result.scalar_one_or_none()


async def create_template(db: AsyncSession, name: str, subject: str, body: str, category: str | None = None) -> EmailTemplate:
    t = EmailTemplate(name=name, subject=subject, body=body, category=category)
    db.add(t)
    await db.commit()
    await db.refresh(t)
    return t


async def update_template(db: AsyncSession, template: EmailTemplate, data: dict) -> EmailTemplate:
    for k, v in data.items():
        setattr(template, k, v)
    await db.commit()
    await db.refresh(template)
    return template


async def delete_template(db: AsyncSession, template: EmailTemplate) -> None:
    await db.delete(template)
    await db.commit()


def render_template(subject: str, body: str, context: dict) -> tuple[str, str]:
    """
    Substitutes {{variable}} placeholders in subject and body.
    Context keys: contact_name, contact_email, contact_role, org_name, org_industry, engagement_title
    """
    for key, value in context.items():
        placeholder = "{{" + key + "}}"
        subject = subject.replace(placeholder, str(value or ""))
        body = body.replace(placeholder, str(value or ""))
    return subject, body
