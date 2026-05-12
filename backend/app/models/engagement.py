from typing import TYPE_CHECKING

from sqlalchemy import JSON, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.activity import Activity
    from app.models.organization import Organization


class Engagement(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "engagements"

    organization_id: Mapped[str] = mapped_column(ForeignKey("organizations.id"), nullable=False, index=True)

    title: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)

    status: Mapped[str] = mapped_column(String(50), default="prospect", index=True)

    value: Mapped[float | None] = mapped_column(Numeric(12, 2))
    start_date: Mapped[str | None] = mapped_column(String(20))
    renewal_date: Mapped[str | None] = mapped_column(String(20))

    # Ownership — who on the team owns this engagement
    assigned_to: Mapped[str | None] = mapped_column(String(255), index=True)

    custom_values: Mapped[dict] = mapped_column(JSON, default=dict)

    organization: Mapped["Organization"] = relationship(back_populates="engagements")
    activities: Mapped[list["Activity"]] = relationship(back_populates="engagement", cascade="all, delete-orphan")
