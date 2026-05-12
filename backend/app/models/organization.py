from typing import TYPE_CHECKING

from sqlalchemy import JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.contact import Contact
    from app.models.engagement import Engagement


class Organization(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "organizations"

    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    industry: Mapped[str | None] = mapped_column(String(100))
    website: Mapped[str | None] = mapped_column(String(255))
    phone: Mapped[str | None] = mapped_column(String(50))
    address: Mapped[str | None] = mapped_column(Text)
    notes: Mapped[str | None] = mapped_column(Text)

    # JSONB/JSON column — stores any extra fields the user defines
    # e.g. {"gst_number": "...", "contract_value": "...", "tier": "enterprise"}
    custom_values: Mapped[dict] = mapped_column(JSON, default=dict)

    # Relationships — tells SQLAlchemy how tables connect
    contacts: Mapped[list["Contact"]] = relationship(back_populates="organization", cascade="all, delete-orphan")
    engagements: Mapped[list["Engagement"]] = relationship(back_populates="organization", cascade="all, delete-orphan")
