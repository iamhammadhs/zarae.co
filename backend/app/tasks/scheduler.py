import logging
from datetime import datetime, timezone

from app.core.celery_app import celery_app
from app.db.session import SessionLocal
from app.models.task_setting import TaskSetting
from app.tasks.shopify_sync import run_shopify_sync

logger = logging.getLogger(__name__)

# task_key (see app/seed.py's TASK_SETTINGS) -> the function that does the work.
# Add an entry here (and a seed row) for each new periodic task.
TASK_RUNNERS = {
    "shopify_order_sync": run_shopify_sync,
}


@celery_app.task(name="app.tasks.scheduler.run_due_tasks")
def run_due_tasks() -> None:
    """Celery beat only ever schedules this one entry, on a fixed 60s tick.
    Per-task cadence (interval_seconds) and on/off (enabled) come from
    TaskSetting rows instead, editable from the Settings page without a
    redeploy — that's the whole point of this indirection.
    """
    db = SessionLocal()
    try:
        now = datetime.now(timezone.utc)
        settings_rows = (
            db.query(TaskSetting)
            .filter(TaskSetting.is_deleted.is_(False), TaskSetting.enabled.is_(True))
            .all()
        )
        for row in settings_rows:
            due = row.last_run_at is None or (now - row.last_run_at).total_seconds() >= row.interval_seconds
            if not due:
                continue

            runner = TASK_RUNNERS.get(row.task_key)
            if runner is None:
                logger.warning("No runner registered for task_key %r, skipping", row.task_key)
                continue

            runner()
            row.last_run_at = datetime.now(timezone.utc)
            db.commit()
    finally:
        db.close()
