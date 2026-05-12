"""
Workflow Rule engine.

evaluate_rules() is called from update routes whenever a field changes.
It runs all active rules that match the trigger, then executes each matching action.

Actions supported:
  create_task   - creates a Task linked to the changed record's contact/engagement
  log_note      - logs an Activity of type "note" on the engagement
  send_email    - sends an email via SMTP (if configured)
"""
from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.workflow import WorkflowRule


async def get_rules(db: AsyncSession) -> list[WorkflowRule]:
    result = await db.execute(select(WorkflowRule).where(WorkflowRule.is_active == True))  # noqa: E712
    return list(result.scalars().all())


async def create_rule(db: AsyncSession, data: dict) -> WorkflowRule:
    rule = WorkflowRule(**data)
    db.add(rule)
    await db.commit()
    await db.refresh(rule)
    return rule


async def update_rule(db: AsyncSession, rule: WorkflowRule, data: dict) -> WorkflowRule:
    for k, v in data.items():
        setattr(rule, k, v)
    await db.commit()
    await db.refresh(rule)
    return rule


async def delete_rule(db: AsyncSession, rule: WorkflowRule) -> None:
    await db.delete(rule)
    await db.commit()


async def get_rule(db: AsyncSession, rule_id: str) -> WorkflowRule | None:
    result = await db.execute(select(WorkflowRule).where(WorkflowRule.id == rule_id))
    return result.scalar_one_or_none()


async def evaluate_rules(
    db: AsyncSession,
    entity_type: str,
    field: str,
    new_value: str,
    record_id: str,
    engagement_id: str | None = None,
    contact_id: str | None = None,
) -> list[str]:
    """
    Called after a field changes. Finds matching rules and executes their actions.
    Returns a list of action descriptions for logging/debugging.
    """
    rules = await get_rules(db)
    fired = []

    for rule in rules:
        if (rule.trigger_entity == entity_type and
                rule.trigger_field == field and
                rule.trigger_value == new_value):
            action = await _execute_action(db, rule, record_id, engagement_id, contact_id)
            if action:
                fired.append(action)
                rule.run_count += 1
                await db.commit()

    return fired


async def _execute_action(
    db: AsyncSession,
    rule: WorkflowRule,
    record_id: str,
    engagement_id: str | None,
    contact_id: str | None,
) -> str | None:
    params = rule.action_params

    if rule.action_type == "create_task":
        from app.models.task import Task
        due_days = int(params.get("due_days", 1))
        due_date = (date.today() + timedelta(days=due_days)).isoformat()
        task = Task(
            title=params.get("title", f"Follow-up from rule: {rule.name}"),
            priority=params.get("priority", "medium"),
            due_date=due_date,
            contact_id=contact_id,
            engagement_id=engagement_id or (record_id if rule.trigger_entity == "engagement" else None),
        )
        db.add(task)
        await db.flush()
        return f"Created task: {task.title} (due {due_date})"

    if rule.action_type == "log_note":
        eid = engagement_id or (record_id if rule.trigger_entity == "engagement" else None)
        if eid:
            from app.models.activity import Activity
            note = Activity(
                engagement_id=eid,
                activity_type="note",
                subject=params.get("subject", f"Auto-note: {rule.name}"),
                body=params.get("body"),
                occurred_at=date.today().isoformat(),
            )
            db.add(note)
            await db.flush()
            return f"Logged note: {note.subject}"

    if rule.action_type == "send_email":
        from app.core.config import settings
        if settings.SMTP_FROM and settings.SMTP_USER:
            from app.core.email import send_email
            to = params.get("to_email", "")
            if to:
                try:
                    send_email(to, params.get("subject", rule.name), params.get("body", ""))
                    return f"Email sent to {to}"
                except Exception as e:
                    return f"Email failed: {e}"

    return None
