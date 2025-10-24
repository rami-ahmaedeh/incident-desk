from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models import User
from app.schemas import NotificationResponse, SuccessResponse
from app.services.notification_service import NotificationService

router = APIRouter()

@router.get("/", response_model=List[NotificationResponse])
async def get_notifications(
    unread_only: bool = Query(False, description="Get only unread notifications"),
    skip: int = Query(0, ge=0, description="Number of notifications to skip"),
    limit: int = Query(50, ge=1, le=100, description="Maximum number of notifications to return"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    notifications = NotificationService.get_user_notifications(
        db=db,
        user_id=current_user.user_id,
        unread_only=unread_only,
        skip=skip,
        limit=limit
    )
    
    response_data = []
    for notification in notifications:
        notification_dict = {
            "notification_id": notification.notification_id,
            "user_id": notification.user_id,
            "incident_id": notification.incident_id,
            "title": notification.title,
            "message": notification.message,
            "type": notification.type,
            "is_read": notification.is_read,
            "created_at": notification.created_at,
            "read_at": notification.read_at,
            "incident": None
        }
        
        if notification.incident:
            notification_dict["incident"] = {
                "incident_id": notification.incident.incident_id,
                "title": notification.incident.title,
                "status": notification.incident.status,
                "category": notification.incident.category,
                "priority": notification.incident.priority
            }
        
        response_data.append(notification_dict)
    
    return response_data

@router.get("/unread-count")
async def get_unread_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    count = NotificationService.get_unread_count(db, current_user.user_id)
    
    return {
        "unread_count": count,
        "user_id": current_user.user_id
    }

@router.put("/{notification_id}/read", response_model=SuccessResponse)
async def mark_notification_read(
    notification_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    success = NotificationService.mark_as_read(
        db=db,
        notification_id=notification_id,
        user_id=current_user.user_id
    )
    
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Notification not found or already read"
        )
    
    return SuccessResponse(
        message="Notification marked as read",
        data={"notification_id": notification_id}
    )

@router.put("/mark-all-read", response_model=SuccessResponse)
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    updated_count = NotificationService.mark_all_as_read(db, current_user.user_id)
    
    return SuccessResponse(
        message=f"Marked {updated_count} notifications as read",
        data={"updated_count": updated_count, "user_id": current_user.user_id}
    )

@router.delete("/cleanup")
async def cleanup_old_notifications(
    days_old: int = Query(30, ge=1, le=365, description="Delete read notifications older than this many days"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    from app.models.models import Notification
    from datetime import datetime, timedelta
    
    cutoff_date = datetime.utcnow() - timedelta(days=days_old)
    
    deleted_count = db.query(Notification).filter(
        Notification.user_id == current_user.user_id,
        Notification.created_at < cutoff_date,
        Notification.is_read == True
    ).delete()
    
    db.commit()
    
    return SuccessResponse(
        message=f"Cleaned up {deleted_count} old notifications",
        data={"deleted_count": deleted_count, "days_old": days_old}
    )