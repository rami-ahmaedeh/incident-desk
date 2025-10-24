from typing import List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import desc
from datetime import datetime

from app.models.models import Notification, User, Incident
from app.schemas.schemas import NotificationType, NotificationCreate, UserRole


class NotificationService:
    
    @staticmethod
    def create_notification(
        db: Session,
        user_id: int,
        title: str,
        message: str,
        notification_type: NotificationType,
        incident_id: Optional[int] = None
    ) -> Notification:
        notification = Notification(
            user_id=user_id,
            incident_id=incident_id,
            title=title,
            message=message,
            type=notification_type.value,
            is_read=False
        )
        
        db.add(notification)
        db.commit()
        db.refresh(notification)
        return notification
    
    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: int,
        unread_only: bool = False,
        skip: int = 0,
        limit: int = 50
    ) -> List[Notification]:
        query = db.query(Notification).filter(Notification.user_id == user_id)
        
        if unread_only:
            query = query.filter(Notification.is_read == False)
        
        notifications = query.order_by(desc(Notification.created_at)).offset(skip).limit(limit).all()
        return notifications
    
    @staticmethod
    def mark_as_read(db: Session, notification_id: int, user_id: int) -> bool:
        notification = db.query(Notification).filter(
            Notification.notification_id == notification_id,
            Notification.user_id == user_id
        ).first()
        
        if notification and not notification.is_read:
            notification.is_read = True
            notification.read_at = datetime.utcnow()
            db.commit()
            return True
        
        return False
    
    @staticmethod
    def mark_all_as_read(db: Session, user_id: int) -> int:
        updated_count = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).update({
            "is_read": True,
            "read_at": datetime.utcnow()
        })
        
        db.commit()
        return updated_count
    
    @staticmethod
    def get_unread_count(db: Session, user_id: int) -> int:
        return db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).count()
    
    @staticmethod
    def delete_old_notifications(db: Session, days_old: int = 30) -> int:
        from datetime import timedelta
        cutoff_date = datetime.utcnow() - timedelta(days=days_old)
        
        deleted_count = db.query(Notification).filter(
            Notification.created_at < cutoff_date,
            Notification.is_read == True
        ).delete()
        
        db.commit()
        return deleted_count


class IncidentNotificationService:
    
    @staticmethod
    def notify_incident_created(db: Session, incident: Incident):
        operators = db.query(User).filter(
            User.role.in_([UserRole.OPERATOR, UserRole.ADMIN]),
            User.is_active == True
        ).all()
        
        for operator in operators:
            NotificationService.create_notification(
                db=db,
                user_id=operator.user_id,
                title="New Incident Created",
                message=f"A new incident '{incident.title}' has been reported by {incident.citizen.email if incident.citizen else 'Unknown'}",
                notification_type=NotificationType.INCIDENT_CREATED,
                incident_id=incident.incident_id
            )
    
    @staticmethod
    def notify_incident_assigned(db: Session, incident: Incident, assigned_by: User):
        if incident.assigned_agent_id:
            NotificationService.create_notification(
                db=db,
                user_id=incident.assigned_agent_id,
                title="Incident Assigned to You",
                message=f"Incident '{incident.title}' has been assigned to you by {assigned_by.email}",
                notification_type=NotificationType.INCIDENT_ASSIGNED,
                incident_id=incident.incident_id
            )
        
        if incident.citizen_id:
            NotificationService.create_notification(
                db=db,
                user_id=incident.citizen_id,
                title="Your Incident Has Been Assigned",
                message=f"Your incident '{incident.title}' has been assigned to an agent and is being reviewed",
                notification_type=NotificationType.INCIDENT_ASSIGNED,
                incident_id=incident.incident_id
            )
    
    @staticmethod
    def notify_status_updated(db: Session, incident: Incident, old_status: str, updated_by: User):
        status_messages = {
            "Assigned": "Your incident has been assigned to an agent",
            "In Progress": "Work has started on your incident", 
            "Resolved": "Your incident has been resolved",
            "Closed": "Your incident has been closed",
            "Unresolved": "Your incident could not be resolved at this time"
        }
        
        message = status_messages.get(incident.status, f"Status updated to {incident.status}")
        
        if incident.citizen_id:
            NotificationService.create_notification(
                db=db,
                user_id=incident.citizen_id,
                title=f"Incident Status Updated: {incident.status}",
                message=f"{message} - '{incident.title}'",
                notification_type=NotificationType.STATUS_UPDATED,
                incident_id=incident.incident_id
            )
        
        if incident.assigned_agent_id and incident.status in ["Resolved", "Closed"]:
            NotificationService.create_notification(
                db=db,
                user_id=incident.assigned_agent_id,
                title=f"Incident Marked as {incident.status}",
                message=f"Incident '{incident.title}' has been marked as {incident.status}",
                notification_type=NotificationType.STATUS_UPDATED,
                incident_id=incident.incident_id
            )
    
    @staticmethod
    def notify_priority_changed(db: Session, incident: Incident, old_priority: str, updated_by: User):
        if incident.assigned_agent_id:
            NotificationService.create_notification(
                db=db,
                user_id=incident.assigned_agent_id,
                title="Incident Priority Changed",
                message=f"Priority for '{incident.title}' changed from {old_priority} to {incident.priority}",
                notification_type=NotificationType.PRIORITY_CHANGED,
                incident_id=incident.incident_id
            )
    
    @staticmethod
    def notify_note_added(db: Session, incident: Incident, note_author: User):
        users_to_notify = set()
        
        if incident.citizen_id and incident.citizen_id != note_author.user_id:
            users_to_notify.add(incident.citizen_id)
        
        if incident.assigned_agent_id and incident.assigned_agent_id != note_author.user_id:
            users_to_notify.add(incident.assigned_agent_id)
        
        for user_id in users_to_notify:
            NotificationService.create_notification(
                db=db,
                user_id=user_id,
                title="New Note Added",
                message=f"A new note has been added to incident '{incident.title}' by {note_author.email}",
                notification_type=NotificationType.NOTE_ADDED,
                incident_id=incident.incident_id
            )