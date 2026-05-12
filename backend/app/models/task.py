from sqlalchemy import Boolean, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class Task(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "tasks"

    title: Mapped[str] = mapped_column(String(255), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text)

    # Priority: low, medium, high
    priority: Mapped[str] = mapped_column(String(20), default="medium")

    # Due date stored as ISO string (YYYY-MM-DD)
    due_date: Mapped[str | None] = mapped_column(String(20), index=True)

    done: Mapped[bool] = mapped_column(Boolean, default=False)

    # Optional links — a task can belong to a contact OR an engagement (or neither)
    contact_id: Mapped[str | None] = mapped_column(ForeignKey("contacts.id"), index=True)
    engagement_id: Mapped[str | None] = mapped_column(ForeignKey("engagements.id"), index=True)
