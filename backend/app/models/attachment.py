from sqlalchemy import ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class Attachment(UUIDMixin, TimestampMixin, Base):
    """
    File attached to a contact, organization, or engagement.
    Files stored on disk under uploads/{entity_type}/{entity_id}/{filename}.
    """
    __tablename__ = "attachments"

    # Which entity this file belongs to
    entity_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # "contact" | "organization" | "engagement"
    entity_id: Mapped[str] = mapped_column(String(36), nullable=False, index=True)

    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    stored_filename: Mapped[str] = mapped_column(String(255), nullable=False)  # UUID-based name on disk
    mime_type: Mapped[str | None] = mapped_column(String(100))
    size_bytes: Mapped[int | None] = mapped_column(Integer)
    uploaded_by: Mapped[str | None] = mapped_column(String(255))  # user email
