"""
Simple audit service - just basic logging as required by assignment
"""
from datetime import datetime
from typing import Optional
from sqlalchemy.orm import Session
from app.models.models import AuditLog


class SimpleAuditService:
    """Simple audit logging for assignment requirements"""
    
    def log_action(self, db: Session, action: str, actor_id: int, incident_id: Optional[int] = None):
        """Simple action logging"""
        audit_entry = AuditLog(
            action=action,
            actor_id=actor_id,
            incident_id=incident_id,
            created_at=datetime.utcnow()
        )
        db.add(audit_entry)
        db.commit()
        return audit_entry
    
    def log_incident_created(self, db: Session, incident_id: int, actor_id: int):
        """Log when incident is created"""
        return self.log_action(db, "incident_created", actor_id, incident_id)
    
    def log_incident_updated(self, db: Session, incident_id: int, actor_id: int):
        """Log when incident is updated"""
        return self.log_action(db, "incident_updated", actor_id, incident_id)
    
    def log_incident_assigned(self, db: Session, incident_id: int, actor_id: int):
        """Log when incident is assigned"""
        return self.log_action(db, "incident_assigned", actor_id, incident_id)


# Simple global instance
simple_audit = SimpleAuditService()