from sqlalchemy import JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class Lead(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "leads"

    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    email: Mapped[str | None] = mapped_column(String(255), index=True)
    phone: Mapped[str | None] = mapped_column(String(50))
    company: Mapped[str | None] = mapped_column(String(255))
    source: Mapped[str | None] = mapped_column(String(100))
    status: Mapped[str] = mapped_column(String(50), default="new", index=True)
    notes: Mapped[str | None] = mapped_column(Text)

    # Ownership
    assigned_to: Mapped[str | None] = mapped_column(String(255), index=True)

    custom_values: Mapped[dict] = mapped_column(JSON, default=dict)

    converted_org_id: Mapped[str | None] = mapped_column(String(36))
    converted_contact_id: Mapped[str | None] = mapped_column(String(36))
    converted_engagement_id: Mapped[str | None] = mapped_column(String(36))
