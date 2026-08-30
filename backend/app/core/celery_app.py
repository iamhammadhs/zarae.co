from celery import Celery

from app.core.config import settings

celery_app = Celery("zarae", broker=settings.REDIS_URL)

celery_app.conf.timezone = "UTC"
celery_app.conf.beat_schedule = {
    # The only static entry. It ticks every 60s and decides per-task, from
    # TaskSetting rows in the DB, whether anything is actually due to run —
    # see app/tasks/scheduler.py. Per-task interval/enabled changes from the
    # Settings page take effect on the next tick, no redeploy needed.
    "run-due-tasks": {
        "task": "app.tasks.scheduler.run_due_tasks",
        "schedule": 60.0,
    },
}

# Explicit imports (not celery's autodiscover_tasks, which expects a
# <package>.tasks submodule per package — Django-app style — not a tasks
# package itself) so the @celery_app.task-decorated functions below register.
# Must stay after celery_app is defined above, since these modules import it
# back; celery's own module loading (`-A app.core.celery_app`) runs this file
# top-to-bottom so the order here is what makes that work.
from app.tasks import scheduler, shopify_sync  # noqa: E402,F401
