from datetime import datetime

from pydantic import BaseModel, Field


class TaskSettingOut(BaseModel):
    id: str
    task_key: str
    display_name: str
    enabled: bool
    interval_seconds: int
    last_run_at: datetime | None

    model_config = {"from_attributes": True}


class TaskSettingUpdate(BaseModel):
    enabled: bool | None = None
    interval_seconds: int | None = Field(default=None, ge=60)  # beat itself only ticks every 60s
