from sqlalchemy import JSON, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class CustomModule(UUIDMixin, TimestampMixin, Base):
    """
    A user-defined record type.
    Example: "Site Visit", "Service Ticket", "Invoice", "Vendor"

    fields: list of field definitions, e.g.:
      [
        {"name": "visit_date",   "label": "Visit Date",    "type": "date",     "required": true},
        {"name": "technician",   "label": "Technician",    "type": "text",     "required": false},
        {"name": "status",       "label": "Status",        "type": "select",   "options": ["Scheduled", "Done"]},
        {"name": "notes",        "label": "Notes",         "type": "textarea", "required": false},
        {"name": "cost",         "label": "Cost (₹)",      "type": "number",   "required": false},
        {"name": "completed",    "label": "Completed?",    "type": "checkbox", "required": false},
      ]

    Field types: "text" | "textarea" | "number" | "date" | "select" | "checkbox"
    """
    __tablename__ = "custom_modules"

    name: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    slug: Mapped[str] = mapped_column(String(100), nullable=False, unique=True)
    icon: Mapped[str] = mapped_column(String(10), default="📦")
    description: Mapped[str | None] = mapped_column(Text)
    fields: Mapped[list] = mapped_column(JSON, default=list)

    records: Mapped[list["CustomModuleRecord"]] = relationship(
        back_populates="module", cascade="all, delete-orphan"
    )


class CustomModuleRecord(UUIDMixin, TimestampMixin, Base):
    """One record in a custom module — data stored as flexible JSON."""
    __tablename__ = "custom_module_records"

    module_id: Mapped[str] = mapped_column(ForeignKey("custom_modules.id"), nullable=False, index=True)

    # Optional FK links to existing entities
    organization_id: Mapped[str | None] = mapped_column(ForeignKey("organizations.id"), index=True)
    contact_id: Mapped[str | None] = mapped_column(ForeignKey("contacts.id"), index=True)

    # The actual record data — keyed by field name
    data: Mapped[dict] = mapped_column(JSON, default=dict)

    title: Mapped[str] = mapped_column(String(255), nullable=False)

    module: Mapped["CustomModule"] = relationship(back_populates="records")
