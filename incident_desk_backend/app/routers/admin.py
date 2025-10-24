"""
Admin routes for user role management and system administration
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.core.database import get_db
from app.core.dependencies import get_current_admin_user
from app.models.models import User, Incident
from app.schemas.schemas import UserResponse, UserRole, SuccessResponse
from pydantic import BaseModel

class UserRoleUpdate(BaseModel):
    new_role: UserRole

router = APIRouter()

@router.get("/dashboard")
async def get_admin_dashboard(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Admin dashboard with system statistics and user management overview"""
    
    # Get user counts by role
    user_counts = db.query(
        User.role,
        func.count(User.user_id).label('count')
    ).filter(User.is_active == True).group_by(User.role).all()
    
    user_stats = {}
    total_users = 0
    for role, count in user_counts:
        user_stats[role] = count
        total_users += count
    
    # Get incident statistics
    total_incidents = db.query(func.count(Incident.incident_id)).filter(
        Incident.deleted_at.is_(None)
    ).scalar()
    
    pending_incidents = db.query(func.count(Incident.incident_id)).filter(
        Incident.status == "Pending",
        Incident.deleted_at.is_(None)
    ).scalar()
    
    return {
        "admin_info": {
            "name": current_user.full_name or current_user.email,
            "email": current_user.email
        },
        "system_overview": {
            "total_users": total_users,
            "total_incidents": total_incidents,
            "pending_incidents": pending_incidents
        },
        "user_statistics": user_stats,
        "message": f"Welcome to the Admin Dashboard, {current_user.full_name or 'Admin'}!"
    }

# ==================== USER MANAGEMENT ====================

@router.get("/users", response_model=List[UserResponse])
async def get_all_users(
    role: Optional[UserRole] = Query(None, description="Filter by user role"),
    active_only: bool = Query(True, description="Show only active users"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Get all users with filtering options (Admin only)"""
    
    query = db.query(User)
    
    if role:
        query = query.filter(User.role == role)
    
    if active_only:
        query = query.filter(User.is_active == True)
    
    users = query.offset(skip).limit(limit).all()
    return users

@router.put("/users/{user_id}/role")
async def update_user_role(
    user_id: int,
    role_update: UserRoleUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Update a user's role (Admin only)"""
    
    try:
        # Find the user to update
        user = db.query(User).filter(User.user_id == user_id).first()
        
        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        
        # Prevent admin from changing their own role (safety measure)
        if user.user_id == current_user.user_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot change your own role"
            )
        
        # Extract the new role from the request
        new_role = role_update.new_role
        
        # Log the change attempt
        print(f"🔄 ADMIN UPDATE: Changing user {user.email} role from {user.role} to {new_role}")
        
        old_role = user.role
        user.role = new_role
        
        # Explicit database commit with error handling
        db.commit()
        db.refresh(user)
        
        # Verify the change persisted
        verification_user = db.query(User).filter(User.user_id == user_id).first()
        if verification_user.role != new_role:
            print(f"❌ PERSISTENCE FAILED: Expected {new_role}, got {verification_user.role}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Role update failed to persist"
            )
        
        print(f"✅ ADMIN UPDATE SUCCESSFUL: User {user.email} role changed to {new_role}")
        
        return SuccessResponse(
            message=f"User role updated successfully from {old_role} to {new_role}",
            data={
                "user_id": user_id,
                "email": user.email,
                "old_role": old_role,
                "new_role": new_role,
                "verified": True
            }
        )
        
    except HTTPException:
        # Re-raise HTTP exceptions (404, 400, etc.)
        raise
    except Exception as e:
        # Handle any database or other errors
        print(f"❌ ADMIN UPDATE ERROR: {str(e)}")
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to update user role: {str(e)}"
        )

@router.put("/users/{user_id}/activate")
async def activate_user(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Activate a user account (Admin only)"""
    
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user.is_active = True
    db.commit()
    
    return SuccessResponse(
        message="User activated successfully",
        data={"user_id": user_id, "email": user.email, "is_active": True}
    )

@router.put("/users/{user_id}/deactivate")
async def deactivate_user(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Deactivate a user account (Admin only)"""
    
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent admin from deactivating themselves
    if user.user_id == current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate your own account"
        )
    
    user.is_active = False
    db.commit()
    
    return SuccessResponse(
        message="User deactivated successfully",
        data={"user_id": user_id, "email": user.email, "is_active": False}
    )

@router.get("/users/{user_id}")
async def get_user_details(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Get detailed information about a specific user"""
    
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Get user's incident statistics
    incident_stats = {}
    
    if user.role == UserRole.CITIZEN:
        incident_count = db.query(func.count(Incident.incident_id)).filter(
            Incident.citizen_id == user_id,
            Incident.deleted_at.is_(None)
        ).scalar()
        incident_stats["incidents_reported"] = incident_count
    
    elif user.role == UserRole.AGENT:
        incident_count = db.query(func.count(Incident.incident_id)).filter(
            Incident.assigned_agent_id == user_id,
            Incident.deleted_at.is_(None)
        ).scalar()
        incident_stats["incidents_assigned"] = incident_count
    
    return {
        "user": user,
        "incident_statistics": incident_stats
    }

@router.get("/incidents")
async def get_all_incidents_admin(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Get ALL incidents in the system (Admin only - no restrictions)"""
    
    incidents = db.query(Incident).filter(
        Incident.deleted_at.is_(None)
    ).order_by(Incident.created_at.desc()).offset(skip).limit(limit).all()
    
    incident_data = []
    for incident in incidents:
        # Get citizen info
        citizen = db.query(User).filter(User.user_id == incident.citizen_id).first()
        
        # Get agent info if assigned
        agent = None
        if incident.assigned_agent_id:
            agent = db.query(User).filter(User.user_id == incident.assigned_agent_id).first()
        
        incident_data.append({
            "incident_id": incident.incident_id,
            "title": incident.title,
            "description": incident.description,
            "category": incident.category,
            "priority": incident.priority,
            "status": incident.status,
            "location": {"lat": float(incident.lat), "lng": float(incident.lng)},
            "citizen": {
                "user_id": incident.citizen_id,
                "email": citizen.email if citizen else "Unknown",
                "full_name": citizen.full_name if citizen else "Unknown"
            },
            "assigned_agent": {
                "user_id": incident.assigned_agent_id,
                "email": agent.email if agent else None,
                "full_name": agent.full_name if agent else None
            } if agent else None,
            "created_at": incident.created_at,
            "updated_at": incident.updated_at
        })
    
    return {
        "incidents": incident_data,
        "total_count": len(incident_data),
        "retrieved_by": current_user.email,
        "admin_access": True
    }

@router.get("/reports")
async def get_system_reports(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Generate system reports for admin"""
    
    # User distribution report
    user_report = db.query(
        User.role,
        func.count(User.user_id).label('total'),
        func.count(User.user_id).filter(User.is_active == True).label('active')
    ).group_by(User.role).all()
    
    # Incident summary report  
    incident_report = db.query(
        Incident.status,
        func.count(Incident.incident_id).label('count')
    ).filter(Incident.deleted_at.is_(None)).group_by(Incident.status).all()
    
    return {
        "user_distribution": [
            {
                "role": role,
                "total_users": total,
                "active_users": active
            }
            for role, total, active in user_report
        ],
        "incident_summary": [
            {
                "status": status,
                "count": count
            }
            for status, count in incident_report
        ],
        "generated_by": current_user.email,
        "report_type": "System Overview"
    }

# ==================== SYSTEM CONFIGURATION ====================

@router.get("/system/settings")
async def get_system_settings(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Get current system configuration settings"""
    return {
        "settings": {
            "rate_limits": {
                "incidents_per_hour": 10,
                "login_attempts_per_hour": 20
            },
            "notifications": {
                "email_notifications_enabled": True,
                "sms_notifications_enabled": False,
                "push_notifications_enabled": True
            },
            "system": {
                "maintenance_mode": False,
                "registration_enabled": True,
                "max_file_size_mb": 10
            }
        },
        "admin": current_user.email,
        "last_updated": "2025-10-23T00:00:00Z"
    }

@router.put("/system/settings")
async def update_system_settings(
    settings_data: dict,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Update system configuration (Admin only)"""
    # In a real implementation, you would store these in a database
    # For now, we'll just return success
    return SuccessResponse(
        message="System settings updated successfully",
        data={
            "updated_by": current_user.email,
            "settings": settings_data,
            "timestamp": "2025-10-23T00:00:00Z"
        }
    )

# ==================== AUDIT AND MONITORING ====================

@router.get("/audit/logs")
async def get_audit_logs(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Get system audit logs (Admin only)"""
    from app.models.models import AuditLog
    
    # Get audit logs with user information
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).offset(skip).limit(limit).all()
    
    audit_data = []
    for log in logs:
        actor = db.query(User).filter(User.user_id == log.actor_id).first()
        audit_data.append({
            "audit_id": log.audit_id,
            "incident_id": log.incident_id,
            "action": log.action,
            "actor": {
                "user_id": log.actor_id,
                "email": actor.email if actor else "Unknown",
                "role": actor.role if actor else "Unknown"
            },
            "created_at": log.created_at
        })
    
    return {
        "audit_logs": audit_data,
        "total_logs": len(audit_data),
        "retrieved_by": current_user.email
    }

@router.get("/performance/stats")
async def get_performance_statistics(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Get system performance statistics"""
    
    # Calculate various metrics
    total_users = db.query(func.count(User.user_id)).scalar()
    active_users = db.query(func.count(User.user_id)).filter(User.is_active == True).scalar()
    total_incidents = db.query(func.count(Incident.incident_id)).filter(Incident.deleted_at.is_(None)).scalar()
    
    # Recent activity (last 24 hours would require date filtering)
    recent_incidents = db.query(func.count(Incident.incident_id)).filter(
        Incident.deleted_at.is_(None)
    ).scalar()
    
    return {
        "system_health": "Good",
        "statistics": {
            "total_users": total_users,
            "active_users": active_users,
            "user_activation_rate": round((active_users / total_users * 100) if total_users > 0 else 0, 2),
            "total_incidents": total_incidents,
            "recent_incidents_24h": recent_incidents,  # Simplified for demo
        },
        "performance_metrics": {
            "avg_response_time_ms": 250,  # Mock data
            "uptime_percentage": 99.9,
            "database_connections": 5,
            "memory_usage_mb": 128
        },
        "retrieved_by": current_user.email,
        "timestamp": "2025-10-23T00:00:00Z"
    }

# ==================== ADVANCED USER MANAGEMENT ====================

@router.delete("/users/{user_id}")
async def delete_user(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Permanently delete a user account (Admin only - use with caution)"""
    
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Prevent admin from deleting themselves
    if user.user_id == current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot delete your own account"
        )
    
    # Store email for response before deletion
    deleted_email = user.email
    
    # Delete the user (this is permanent!)
    db.delete(user)
    db.commit()
    
    return SuccessResponse(
        message="User permanently deleted",
        data={
            "deleted_user_id": user_id,
            "deleted_email": deleted_email,
            "deleted_by": current_user.email
        }
    )

@router.post("/users/{user_id}/reset-password")
async def reset_user_password(
    user_id: int,
    new_password: str,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """Reset a user's password (Admin only)"""
    from app.core.security import get_password_hash
    
    user = db.query(User).filter(User.user_id == user_id).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    # Hash and update password
    user.password_hash = get_password_hash(new_password)
    db.commit()
    
    return SuccessResponse(
        message="Password reset successfully",
        data={
            "user_id": user_id,
            "email": user.email,
            "reset_by": current_user.email
        }
    )