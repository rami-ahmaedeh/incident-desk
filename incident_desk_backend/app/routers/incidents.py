"""
Incident management routes
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import (
    get_current_user, get_current_operator_user, get_current_admin_user
)
from app.services.incident_service import (
    get_incident_by_id, get_incidents_for_citizen, get_incidents_for_agent,
    get_all_incidents, create_incident, update_incident, assign_incident,
    add_incident_note, soft_delete_incident
)
from app.models import User
from app.schemas import (
    IncidentResponse, IncidentCreate, IncidentUpdate, IncidentStatus,
    IncidentPriority, SuccessResponse, IncidentNoteCreate, 
    IncidentNoteResponse, UserRole, AuditLogResponse
)

router = APIRouter()

# ==================== GET INCIDENTS ====================

@router.get("/", response_model=List[IncidentResponse], summary="List Incidents")
async def get_incidents(
    status: Optional[IncidentStatus] = Query(None, description="Filter by status"),
    priority: Optional[IncidentPriority] = Query(None, description="Filter by priority"),
    skip: int = Query(0, ge=0, description="Number of incidents to skip"),
    limit: int = Query(50, ge=1, le=100, description="Maximum number of incidents to return"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get incidents based on user role:
    
    - **Citizens**: Only their own incidents
    - **Agents**: Only incidents assigned to them
    - **Operators/Admins**: All incidents with optional filtering
    """
    if current_user.role == UserRole.CITIZEN:
        incidents = get_incidents_for_citizen(db, current_user.user_id, skip, limit)
    
    elif current_user.role == UserRole.AGENT:
        incidents = get_incidents_for_agent(db, current_user.user_id, skip, limit)
    
    elif current_user.role in [UserRole.OPERATOR, UserRole.ADMIN]:
        incidents = get_all_incidents(db, status, priority, skip, limit)
    
    else:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Invalid role")
    
    return incidents

@router.get("/my", response_model=List[IncidentResponse], summary="Get My Incidents")
async def get_my_incidents(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get incidents for the current user:
    - **Citizens**: Incidents they created
    - **Agents**: Incidents assigned to them
    - **Operators/Admins**: All incidents
    """
    if current_user.role == UserRole.CITIZEN:
        incidents = get_incidents_for_citizen(db, current_user.user_id, skip, limit)
    elif current_user.role == UserRole.AGENT:
        incidents = get_incidents_for_agent(db, current_user.user_id, skip, limit)
    else:
        incidents = get_all_incidents(db, skip=skip, limit=limit)
    
    return incidents

@router.get("/{incident_id}", response_model=IncidentResponse, summary="Get Incident by ID")
async def get_incident_detail(
    incident_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get specific incident by ID with role-based access control
    """
    incident = get_incident_by_id(db, incident_id)
    
    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found"
        )
    
    # Role-based access check
    if current_user.role == UserRole.CITIZEN:
        # Citizens can only see their own incidents
        if incident.citizen_id != current_user.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to view this incident"
            )
    
    elif current_user.role == UserRole.AGENT:
        # Agents can see incidents assigned to them or created by them
        if (incident.assigned_agent_id != current_user.user_id and 
            incident.citizen_id != current_user.user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to view this incident"
            )
    
    # Operators and Admins can see all incidents
    
    return incident

# ==================== CREATE INCIDENT ====================

@router.post("/", response_model=IncidentResponse, summary="Create New Incident")
async def create_new_incident(
    incident_data: IncidentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new incident (Citizens can create, others can create on behalf)
    
    - **title**: Brief description of the incident
    - **description**: Detailed description
    - **category**: Type of incident (Hardware, Network, Software, etc.)
    - **priority**: Incident priority (Low, Medium, High, Critical)
    - **lat/lng**: Location coordinates
    """
    # Determine who the incident is for
    citizen_id = current_user.user_id
    
    # If operator/admin creates incident, they could create on behalf of someone else
    # For now, they create as themselves, but this could be extended
    
    try:
        new_incident = create_incident(db, incident_data, citizen_id)
        return new_incident
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create incident"
        )

# ==================== UPDATE INCIDENT ====================

@router.put("/{incident_id}", response_model=IncidentResponse, summary="Update Incident")
async def update_incident_details(
    incident_id: int,
    incident_update: IncidentUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update incident with role-based permissions:
    
    - **Citizens**: Can update only their own incidents before assignment
    - **Agents**: Can update status of assigned incidents
    - **Operators/Admins**: Can update any incident
    """
    updated_incident = update_incident(db, incident_id, incident_update, current_user)
    
    if not updated_incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found or not authorized to update"
        )
    
    return updated_incident

# ==================== ASSIGN INCIDENT ====================

@router.put("/{incident_id}/assign", response_model=IncidentResponse, summary="Assign Incident")
async def assign_incident_to_agent(
    incident_id: int,
    agent_id: int = Query(..., description="ID of agent to assign to"),
    current_user: User = Depends(get_current_operator_user),
    db: Session = Depends(get_db)
):
    """
    Assign incident to an agent (Operators and Admins only)
    
    - **incident_id**: ID of incident to assign
    - **agent_id**: ID of agent/operator/admin to assign to
    """
    assigned_incident = assign_incident(db, incident_id, agent_id, current_user)
    
    if not assigned_incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found or agent invalid"
        )
    
    return assigned_incident

# ==================== INCIDENT NOTES ====================

@router.post("/{incident_id}/notes", response_model=IncidentNoteResponse, summary="Add Note")
async def add_note_to_incident(
    incident_id: int,
    note_data: IncidentNoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Add a note to an incident
    
    - **incident_id**: ID of incident to add note to
    - **body**: Note content
    """
    # Verify user has access to this incident
    incident = get_incident_by_id(db, incident_id)
    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found"
        )
    
    # Role-based access check for adding notes
    if current_user.role == UserRole.CITIZEN:
        if incident.citizen_id != current_user.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to add notes to this incident"
            )
    elif current_user.role == UserRole.AGENT:
        if (incident.assigned_agent_id != current_user.user_id and 
            incident.citizen_id != current_user.user_id):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to add notes to this incident"
            )
    
    note = add_incident_note(db, incident_id, note_data, current_user.user_id)
    
    if not note:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to add note"
        )
    
    return note

@router.get("/{incident_id}/notes", response_model=List[IncidentNoteResponse], summary="Get Notes")
async def get_incident_notes(
    incident_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all notes for an incident"""
    # Verify access to incident first
    incident = get_incident_by_id(db, incident_id)
    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found"
        )
    
    # Same access control as viewing incident
    if current_user.role == UserRole.CITIZEN:
        if incident.citizen_id != current_user.user_id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
    elif current_user.role == UserRole.AGENT:
        if (incident.assigned_agent_id != current_user.user_id and 
            incident.citizen_id != current_user.user_id):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN)
    
    return incident.notes

# ==================== DELETE INCIDENT ====================

@router.delete("/{incident_id}", response_model=SuccessResponse, summary="Delete Incident")
async def delete_incident(
    incident_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Soft delete an incident
    
    Permissions:
    - **Admins**: Can delete any incident
    - **Citizens**: Can delete their own incidents only if status is "Pending"
    
    This marks the incident as deleted but preserves data for audit purposes
    
    Args:
        incident_id: Valid integer ID of the incident to delete
    """
    # First check if incident exists for better error messages
    incident = get_incident_by_id(db, incident_id)
    if not incident:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Incident not found"
        )
    
    # Check permissions for better error messages
    if current_user.role == UserRole.CITIZEN:
        if incident.citizen_id != current_user.user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own incidents"
            )
        if incident.status != IncidentStatus.PENDING:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete incidents that are still pending"
            )
    elif current_user.role not in [UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions. Admin role required."
        )
    
    deleted_incident = soft_delete_incident(db, incident_id, current_user)
    
    if not deleted_incident:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to delete incident"
        )
    
    return SuccessResponse(
        message="Incident successfully deleted",
        data={"incident_id": incident_id, "title": deleted_incident.title}
    )

# ==================== OPERATOR AUDIT LOGS ====================

@router.get("/audit/my-actions", summary="Get My Audit Actions")
async def get_my_audit_actions(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(50, ge=1, le=100, description="Maximum number of records to return"),
    current_user: User = Depends(get_current_operator_user),
    db: Session = Depends(get_db)
):
    """
    Get audit logs for actions performed by the current operator/admin
    
    This endpoint allows operators to see their own audit trail without requiring
    full admin permissions. Only shows actions they personally performed.
    
    Returns:
    - Audit logs where actor_id matches current user
    - Limited to incident-related actions
    - Includes incident and action details
    """
    from app.models.models import AuditLog, Incident
    
    # Query audit logs where the current user is the actor
    audit_query = db.query(AuditLog).filter(
        AuditLog.actor_id == current_user.user_id
    ).order_by(AuditLog.created_at.desc()).offset(skip).limit(limit)
    
    audit_logs = audit_query.all()
    
    # Format the response with additional details
    audit_data = []
    for log in audit_logs:
        # Get incident details if available
        incident_info = None
        if log.incident_id:
            incident = db.query(Incident).filter(
                Incident.incident_id == log.incident_id,
                Incident.deleted_at.is_(None)
            ).first()
            
            if incident:
                incident_info = {
                    "incident_id": incident.incident_id,
                    "title": incident.title,
                    "status": incident.status,
                    "category": incident.category
                }
        
        audit_data.append({
            "audit_id": log.audit_id,
            "action": log.action,
            "incident": incident_info,
            "old_values": log.old_values,
            "new_values": log.new_values,
            "created_at": log.created_at,
            "actor": {
                "user_id": current_user.user_id,
                "email": current_user.email,
                "role": current_user.role,
                "full_name": current_user.full_name
            }
        })
    
    return {
        "audit_logs": audit_data,
        "total_retrieved": len(audit_data),
        "user_actions_only": True,
        "actor": {
            "user_id": current_user.user_id,
            "email": current_user.email,
            "role": current_user.role
        },
        "message": f"Retrieved {len(audit_data)} audit records for {current_user.email}"
    }