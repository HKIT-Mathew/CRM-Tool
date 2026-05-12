from datetime import datetime

from pydantic import BaseModel

TRIGGER_ENTITIES = ["engagement", "lead", "contact"]
TRIGGER_FIELDS = {
    "engagement": ["status"],
    "lead":       ["status"],
    "contact":    ["follow_up_date"],
}
ACTION_TYPES = ["create_task", "log_note", "send_email"]


class WorkflowRuleCreate(BaseModel):
    name: str
    description: str | None = None
    trigger_entity: str
    trigger_field: str
    trigger_value: str
    action_type: str
    action_params: dict = {}


class WorkflowRuleUpdate(BaseModel):
    name: str | None = None
    is_active: bool | None = None
    description: str | None = None
    trigger_entity: str | None = None
    trigger_field: str | None = None
    trigger_value: str | None = None
    action_type: str | None = None
    action_params: dict | None = None


class WorkflowRuleOut(BaseModel):
    id: str
    name: str
    description: str | None
    is_active: bool
    trigger_entity: str
    trigger_field: str
    trigger_value: str
    action_type: str
    action_params: dict
    run_count: int
    created_at: datetime

    model_config = {"from_attributes": True}


class CadenceCreate(BaseModel):
    name: str
    description: str | None = None


class CadenceStepCreate(BaseModel):
    day_offset: int
    action_type: str
    subject: str
    body: str | None = None


class CadenceStepOut(BaseModel):
    id: str
    cadence_id: str
    day_offset: int
    action_type: str
    subject: str
    body: str | None
    created_at: datetime

    model_config = {"from_attributes": True}


class CadenceOut(BaseModel):
    id: str
    name: str
    description: str | None
    is_active: bool
    steps: list[CadenceStepOut]
    created_at: datetime

    model_config = {"from_attributes": True}


class EnrollRequest(BaseModel):
    contact_id: str | None = None
    lead_id: str | None = None


class EnrollmentOut(BaseModel):
    id: str
    cadence_id: str
    contact_id: str | None
    lead_id: str | None
    started_at: str
    steps_completed: int
    status: str
    created_at: datetime

    model_config = {"from_attributes": True}
