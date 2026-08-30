import asyncio
import logging

from app.core.celery_app import celery_app
from app.db.session import SessionLocal
from app.services.shopify_service import ShopifyNotConfigured, sync_orders

logger = logging.getLogger(__name__)


def run_shopify_sync() -> int:
    """Plain function (not a Celery task) so app/tasks/scheduler.py can call it
    directly in-process once it decides the task is due — no need to go back
    through the broker for a task that's already executing inside a worker.
    A no-op (not an error) until Shopify is connected.
    """
    db = SessionLocal()
    try:
        synced = asyncio.run(sync_orders(db))
        logger.info("Shopify sync: patched %d orders", synced)
        return synced
    except ShopifyNotConfigured:
        logger.info("Shopify sync: skipped, no store connected yet")
        return 0
    finally:
        db.close()


@celery_app.task(name="app.tasks.shopify_sync.sync_shopify_orders_task")
def sync_shopify_orders_task() -> int:
    """Kept as a directly callable/dispatchable task too (e.g. `celery call ...`
    for manual testing) — the scheduled path goes through run_shopify_sync().
    """
    return run_shopify_sync()
