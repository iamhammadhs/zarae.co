from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.deps import get_current_user
from app.db.session import get_db
from app.models.task_setting import TaskSetting
from app.models.user import User
from app.schemas.task_setting import TaskSettingOut, TaskSettingUpdate

router = APIRouter()


@router.get("/tasks", response_model=list[TaskSettingOut])
def list_task_settings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(TaskSetting).filter(TaskSetting.is_deleted.is_(False)).order_by(TaskSetting.display_name).all()


@router.patch("/tasks/{task_key}", response_model=TaskSettingOut)
def update_task_setting(
    task_key: str,
    payload: TaskSettingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    setting = (
        db.query(TaskSetting)
        .filter(TaskSetting.task_key == task_key, TaskSetting.is_deleted.is_(False))
        .first()
    )
    if not setting:
        raise HTTPException(status_code=404, detail="Task not found")

    if payload.enabled is not None:
        setting.enabled = payload.enabled
    if payload.interval_seconds is not None:
        setting.interval_seconds = payload.interval_seconds

    db.commit()
    db.refresh(setting)
    return setting
