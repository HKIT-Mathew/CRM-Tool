from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class Cadence(UUIDMixin, TimestampMixin, Base):
    """
    A named sequence of communication steps.
    Example: "New Lead Nurture" = email on day 1, call task on day 3, follow-up email on day 7.
    """
    __tablename__ = "cadences"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    steps: Mapped[list["CadenceStep"]] = relationship(
        back_populates="cadence", cascade="all, delete-orphan", order_by="CadenceStep.day_offset"
    )
    enrollments: Mapped[list["CadenceEnrollment"]] = relationship(
        back_populates="cadence", cascade="all, delete-orphan"
    )


class CadenceStep(UUIDMixin, TimestampMixin, Base):
    """One step in a cadence sequence."""
    __tablename__ = "cadence_steps"

    cadence_id: Mapped[str] = mapped_column(ForeignKey("cadences.id"), nullable=False, index=True)
    day_offset: Mapped[int] = mapped_column(Integer, default=0)  # Days after enrollment start
    action_type: Mapped[str] = mapped_column(String(50))          # "send_email" | "create_task" | "log_note"
    subject: Mapped[str] = mapped_column(String(255), nullable=False)
    body: Mapped[str | None] = mapped_column(Text)

    cadence: Mapped["Cadence"] = relationship(back_populates="steps")


class CadenceEnrollment(UUIDMixin, TimestampMixin, Base):
    """Tracks a contact or lead enrolled in a cadence."""
    __tablename__ = "cadence_enrollments"

    cadence_id: Mapped[str] = mapped_column(ForeignKey("cadences.id"), nullable=False, index=True)
    contact_id: Mapped[str | None] = mapped_column(ForeignKey("contacts.id"), index=True)
    lead_id: Mapped[str | None] = mapped_column(ForeignKey("leads.id"), index=True)

    # ISO date when enrollment started
    started_at: Mapped[str] = mapped_column(String(20), nullable=False)

    # How many steps have been executed so far
    steps_completed: Mapped[int] = mapped_column(Integer, default=0)

    # "active" | "completed" | "paused"
    status: Mapped[str] = mapped_column(String(20), default="active")

    cadence: Mapped["Cadence"] = relationship(back_populates="enrollments")
