from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class EmailTemplate(UUIDMixin, TimestampMixin, Base):
    """
    Reusable email templates with variable substitution.

    Variables supported in subject and body:
      {{contact_name}}  {{contact_email}}  {{contact_role}}
      {{org_name}}      {{org_industry}}
      {{engagement_title}}
    """
    __tablename__ = "email_templates"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str | None] = mapped_column(String(100))  # e.g. "follow-up", "proposal", "renewal"
