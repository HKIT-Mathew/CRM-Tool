"""
Simple trigger-action automation engine.

Trigger: engagement status changes to a specific value.
Action: send an email to a given address.

This runs synchronously for now (FastAPI BackgroundTasks calls it in the background).
Swap the call site for Celery later when volume demands it.
"""
from app.core.config import settings
from app.models.engagement import Engagement

# Maps engagement status → email template
STATUS_TEMPLATES: dict[str, tuple[str, str]] = {
    "proposal_sent": (
        "Proposal Sent — {title}",
        "Hi,\n\nA proposal has been sent for the engagement: {title}.\n\nPlease review and get back to us.\n\nRegards,\nCRM",
    ),
    "active": (
        "Engagement Started — {title}",
        "Hi,\n\nThe engagement '{title}' is now active.\n\nWe look forward to working with you.\n\nRegards,\nCRM",
    ),
    "completed": (
        "Engagement Completed — {title}",
        "Hi,\n\nThe engagement '{title}' has been marked as completed.\n\nThank you for your business!\n\nRegards,\nCRM",
    ),
}


def trigger_on_status_change(engagement: Engagement, new_status: str, notify_email: str) -> None:
    """
    Called after an engagement's status changes.
    Sends a templated email if a template exists for the new status.
    Does nothing (silently) if SMTP is not configured or no template matches.
    """
    if not settings.SMTP_FROM or not settings.SMTP_USER:
        return

    template = STATUS_TEMPLATES.get(new_status)
    if not template:
        return

    subject_tpl, body_tpl = template
    subject = subject_tpl.format(title=engagement.title)
    body = body_tpl.format(title=engagement.title)

    from app.core.email import send_email
    try:
        send_email(notify_email, subject, body)
    except Exception:
        pass  # Email failure must never crash the main request
