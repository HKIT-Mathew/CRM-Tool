from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.schemas.workflow import (
    CadenceCreate, CadenceOut, CadenceStepCreate, CadenceStepOut,
    EnrollmentOut, EnrollRequest, WorkflowRuleCreate, WorkflowRuleOut, WorkflowRuleUpdate,
)
from app.services import cadence_service, workflow_service

router = APIRouter(tags=["Automation"])

# ── Workflow Rules ──────────────────────────────────────────────────────────

@router.get("/workflow-rules", response_model=list[WorkflowRuleOut])
async def list_rules(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    from sqlalchemy import select
    from app.models.workflow import WorkflowRule
    result = await db.execute(select(WorkflowRule).order_by(WorkflowRule.created_at.desc()))
    return result.scalars().all()


@router.post("/workflow-rules", response_model=WorkflowRuleOut, status_code=status.HTTP_201_CREATED)
async def create_rule(data: WorkflowRuleCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await workflow_service.create_rule(db, data.model_dump())


@router.patch("/workflow-rules/{rule_id}", response_model=WorkflowRuleOut)
async def update_rule(rule_id: str, data: WorkflowRuleUpdate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    rule = await workflow_service.get_rule(db, rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    return await workflow_service.update_rule(db, rule, data.model_dump(exclude_none=True))


@router.delete("/workflow-rules/{rule_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_rule(rule_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    rule = await workflow_service.get_rule(db, rule_id)
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    await workflow_service.delete_rule(db, rule)

# ── Cadences ────────────────────────────────────────────────────────────────

@router.get("/cadences", response_model=list[CadenceOut])
async def list_cadences(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await cadence_service.list_cadences(db)


@router.post("/cadences", response_model=CadenceOut, status_code=status.HTTP_201_CREATED)
async def create_cadence(data: CadenceCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await cadence_service.create_cadence(db, data.name, data.description)


@router.get("/cadences/{cadence_id}", response_model=CadenceOut)
async def get_cadence(cadence_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    cadence = await cadence_service.get_cadence(db, cadence_id)
    if not cadence:
        raise HTTPException(status_code=404, detail="Cadence not found")
    return cadence


@router.post("/cadences/{cadence_id}/steps", response_model=CadenceStepOut, status_code=status.HTTP_201_CREATED)
async def add_step(cadence_id: str, data: CadenceStepCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    cadence = await cadence_service.get_cadence(db, cadence_id)
    if not cadence:
        raise HTTPException(status_code=404, detail="Cadence not found")
    return await cadence_service.add_step(db, cadence_id, data.day_offset, data.action_type, data.subject, data.body)


@router.delete("/cadences/{cadence_id}/steps/{step_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_step(cadence_id: str, step_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    await cadence_service.delete_step(db, step_id)


@router.post("/cadences/{cadence_id}/enroll", response_model=EnrollmentOut, status_code=status.HTTP_201_CREATED)
async def enroll(cadence_id: str, data: EnrollRequest, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    cadence = await cadence_service.get_cadence(db, cadence_id)
    if not cadence:
        raise HTTPException(status_code=404, detail="Cadence not found")
    if not data.contact_id and not data.lead_id:
        raise HTTPException(status_code=400, detail="Provide contact_id or lead_id")
    return await cadence_service.enroll(db, cadence_id, data.contact_id, data.lead_id)


@router.get("/cadences/{cadence_id}/enrollments", response_model=list[EnrollmentOut])
async def list_enrollments(cadence_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await cadence_service.list_enrollments(db, cadence_id)


@router.post("/cadences/process")
async def process(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    """Manually trigger cadence step processing. Call this daily via cron or scheduler."""
    executed = await cadence_service.process_due_steps(db)
    return {"executed": len(executed), "steps": executed}
