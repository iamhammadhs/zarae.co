from datetime import datetime

from sqlalchemy import Boolean, DateTime, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import BaseModel


class TaskSetting(BaseModel):
    """One row per periodic Celery task, driving app/tasks/scheduler.py.

    Celery beat itself just ticks run_due_tasks every 60s; whether a given
    task actually runs on a given tick is decided by comparing last_run_at +
    interval_seconds against now — so enabled/interval_seconds are changeable
    from the Settings page without touching code or restarting anything.
    """

    __tablename__ = "task_settings"

    task_key: Mapped[str] = mapped_column(String(100), unique=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(200), nullable=False)
    enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    interval_seconds: Mapped[int] = mapped_column(Integer, nullable=False)
    last_run_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
