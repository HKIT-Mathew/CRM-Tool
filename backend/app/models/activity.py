from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin

if TYPE_CHECKING:
    from app.models.engagement import Engagement


class Activity(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "activities"

    engagement_id: Mapped[str] = mapped_column(ForeignKey("engagements.id"), nullable=False, index=True)

    # "note" | "call" | "email" | "meeting"
    activity_type: Mapped[str] = mapped_column(String(50), nullable=False)

    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    body: Mapped[str | None] = mapped_column(Text)

    # When the activity actually happened
    occurred_at: Mapped[str | None] = mapped_column(String(30))

    # Call-specific: duration in minutes (set via the timer in the UI)
    duration_minutes: Mapped[int | None] = mapped_column(Integer)

    # Email-specific: who this was sent to
    recipient_email: Mapped[str | None] = mapped_column(String(255))

    engagement: Mapped["Engagement"] = relationship(back_populates="activities")
