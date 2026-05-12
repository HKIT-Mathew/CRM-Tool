from sqlalchemy import JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class CanvasLayout(UUIDMixin, TimestampMixin, Base):
    """
    Stores a user-defined field layout for a record type.

    entity: "organization" | "contact"
    layout: list of field configs, e.g.:
      [
        {"field": "name",     "label": "Company Name", "visible": true,  "order": 0},
        {"field": "industry", "label": "Industry",     "visible": true,  "order": 1},
        {"field": "website",  "label": "Website",      "visible": false, "order": 2},
        ...
      ]
    """
    __tablename__ = "canvas_layouts"

    entity: Mapped[str] = mapped_column(String(50), nullable=False, unique=True)
    layout: Mapped[list] = mapped_column(JSON, default=list)
