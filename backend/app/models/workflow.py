from sqlalchemy import Boolean, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin, UUIDMixin


class WorkflowRule(UUIDMixin, TimestampMixin, Base):
    """
    A trigger-action automation rule.

    Trigger: when a specific field on an entity changes to a specific value.
    Action:  automatically perform an action (create task, send email, update field).

    Example:
      trigger_entity="engagement", trigger_field="status", trigger_value="proposal_sent"
      action_type="create_task",   action_params={"title": "Follow up on proposal", "due_days": 3, "priority": "high"}
    """
    __tablename__ = "workflow_rules"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str | None] = mapped_column(Text)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    # --- Trigger ---
    # Which entity type is being watched
    trigger_entity: Mapped[str] = mapped_column(String(50))   # "engagement" | "lead" | "contact"
    # Which field on that entity to watch
    trigger_field: Mapped[str] = mapped_column(String(100))   # e.g. "status"
    # What value triggers this rule
    trigger_value: Mapped[str] = mapped_column(String(255))   # e.g. "proposal_sent"

    # --- Action ---
    # What to do when triggered
    action_type: Mapped[str] = mapped_column(String(50))      # "create_task" | "send_email" | "log_note"
    # Parameters for the action (varies by type)
    action_params: Mapped[dict] = mapped_column(JSON, default=dict)
    # action_params examples:
    #   create_task: {"title": "...", "due_days": 3, "priority": "high"}
    #   send_email:  {"subject": "...", "body": "...", "to": "contact"}
    #   log_note:    {"subject": "...", "body": "..."}

    run_count: Mapped[int] = mapped_column(default=0)
