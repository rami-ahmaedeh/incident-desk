from typing import Optional, List
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from datetime import datetime

from app.models import Incident, User, IncidentNote
from app.schemas import (
    IncidentCreate, IncidentUpdate, IncidentStatus, 
    UserRole, IncidentNoteCreate
)
from app.services.simple_audit import simple_audit
from app.services.notification_service import IncidentNotificationService

def get_incident_by_id(db: Session, incident_id: int) -> Optional[Incident]:
    return db.query(Incident).filter(
        Incident.incident_id == incident_id,
        Incident.deleted_at.is_(None)
    ).first()

def get_incidents_for_citizen(
    db: Session, 
    citizen_id: int, 
    skip: int = 0, 
    limit: int = 100
) -> List[Incident]:
    return db.query(Incident).filter(
        Incident.citizen_id == citizen_id,
        Incident.deleted_at.is_(None)
    ).offset(skip).limit(limit).all()

def get_incidents_for_agent(
    db: Session, 
    agent_id: int, 
    skip: int = 0, 
    limit: int = 100
) -> List[Incident]:
    return db.query(Incident).filter(
        Incident.assigned_agent_id == agent_id,
        Incident.deleted_at.is_(None)
    ).offset(skip).limit(limit).all()

def get_all_incidents(
    db: Session, 
    status: Optional[IncidentStatus] = None,
    priority: Optional[str] = None,
    skip: int = 0, 
    limit: int = 100
) -> List[Incident]:
    query = db.query(Incident).filter(Incident.deleted_at.is_(None))
    
    if status:
        query = query.filter(Incident.status == status)
    
    if priority:
        query = query.filter(Incident.priority == priority)
    
    return query.offset(skip).limit(limit).all()

def create_incident(db: Session, incident: IncidentCreate, citizen_id: int) -> Incident:
    db_incident = Incident(
        citizen_id=citizen_id,
        title=incident.title,
        description=incident.description,
        category=incident.category,
        priority=incident.priority,
        lat=incident.lat,
        lng=incident.lng,
        status=IncidentStatus.PENDING,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    
    db.add(db_incident)
    db.commit()
    db.refresh(db_incident)
    
    simple_audit.log_incident_created(db, db_incident.incident_id, citizen_id)
    
    IncidentNotificationService.notify_incident_created(db, db_incident)
    
    return db_incident

def update_incident(
    db: Session, 
    incident_id: int, 
    incident_update: IncidentUpdate,
    current_user: User
) -> Optional[Incident]:
    db_incident = get_incident_by_id(db, incident_id)
    if not db_incident:
        return None
    
    if current_user.role == UserRole.CITIZEN:
        if (db_incident.citizen_id != current_user.user_id or 
            db_incident.assigned_agent_id is not None):
            return None
        allowed_fields = ['title', 'description', 'category', 'priority']
        
    elif current_user.role == UserRole.AGENT:
        if db_incident.assigned_agent_id != current_user.user_id:
            return None
        allowed_fields = ['status']
        
    elif current_user.role in [UserRole.OPERATOR, UserRole.ADMIN]:
        allowed_fields = ['title', 'description', 'category', 'priority', 'status', 'assigned_agent_id']
    
    else:
        return None
    
    old_values = {
        'title': db_incident.title,
        'description': db_incident.description,
        'category': db_incident.category,
        'priority': db_incident.priority,
        'status': db_incident.status
    }
    
    update_data = incident_update.model_dump(exclude_unset=True)
    new_values = {}
    
    for field, value in update_data.items():
        if field in allowed_fields and value is not None:
            setattr(db_incident, field, value)
            new_values[field] = value
    
    db_incident.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(db_incident)
    
    if new_values:
        simple_audit.log_incident_updated(db, db_incident.incident_id, current_user.user_id)
        
        if 'status' in new_values and 'status' in old_values:
            IncidentNotificationService.notify_status_updated(
                db, db_incident, old_values['status'], current_user
            )
        
        if 'priority' in new_values and 'priority' in old_values:
            IncidentNotificationService.notify_priority_changed(
                db, db_incident, old_values['priority'], current_user
            )
    
    return db_incident

def assign_incident(
    db: Session, 
    incident_id: int, 
    agent_id: int,
    current_user: User
) -> Optional[Incident]:
    if current_user.role not in [UserRole.OPERATOR, UserRole.ADMIN]:
        return None
    
    db_incident = get_incident_by_id(db, incident_id)
    if not db_incident:
        return None
    
    agent = db.query(User).filter(
        User.user_id == agent_id,
        User.role.in_([UserRole.AGENT, UserRole.OPERATOR, UserRole.ADMIN]),
        User.is_active == True
    ).first()
    
    if not agent:
        return None
    
    old_agent_id = db_incident.assigned_agent_id
    
    db_incident.assigned_agent_id = agent_id
    db_incident.status = IncidentStatus.ASSIGNED
    db_incident.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(db_incident)
    
    simple_audit.log_incident_assigned(db, incident_id, current_user.user_id)
    
    IncidentNotificationService.notify_incident_assigned(db, db_incident, current_user)
    
    return db_incident

def add_incident_note(
    db: Session, 
    incident_id: int, 
    note: IncidentNoteCreate,
    author_id: int
) -> Optional[IncidentNote]:
    incident = get_incident_by_id(db, incident_id)
    if not incident:
        return None
    
    db_note = IncidentNote(
        incident_id=incident_id,
        author_id=author_id,
        body=note.body,
        created_at=datetime.utcnow()
    )
    
    db.add(db_note)
    db.commit()
    db.refresh(db_note)
    
    simple_audit.log_action(db, "note_added", author_id, incident_id)
    
    note_author = db.query(User).filter(User.user_id == author_id).first()
    if note_author:
        IncidentNotificationService.notify_note_added(db, incident, note_author)
    
    return db_note

def soft_delete_incident(
    db: Session, 
    incident_id: int, 
    current_user: User
) -> Optional[Incident]:
    db_incident = get_incident_by_id(db, incident_id)
    if not db_incident:
        return None
    
    if current_user.role == UserRole.ADMIN:
        pass
    elif current_user.role == UserRole.CITIZEN:
        if (db_incident.citizen_id != current_user.user_id or 
            db_incident.status != IncidentStatus.PENDING):
            return None
    else:
        return None
    
    db_incident.deleted_at = datetime.utcnow()
    db_incident.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(db_incident)
    
    return db_incident