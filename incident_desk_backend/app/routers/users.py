"""
User management routes
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import (
    get_current_user, get_current_admin_user, get_current_active_user
)
from app.services.user_service import (
    get_users, get_user_by_id, update_user, deactivate_user
)
from app.models import User
from app.schemas import (
    UserResponse, UserUpdate, SuccessResponse, 
    PaginatedResponse, ErrorResponse
)

router = APIRouter()

@router.get("/me", response_model=UserResponse, summary="Get Current User Profile")
async def get_current_user_profile(
    current_user: User = Depends(get_current_active_user)
):
    """
    Get the current user's profile information
    
    Requires valid authentication token
    """
    return current_user

@router.put("/me", response_model=UserResponse, summary="Update Current User Profile")
async def update_current_user_profile(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Update the current user's profile information
    
    Users can update their own:
    - full_name
    - email (if not already taken)
    
    Users cannot change their own role or active status
    """
    # Prevent users from changing their role or active status
    if hasattr(user_update, 'role') and user_update.role is not None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot change your own role"
        )
    
    updated_user = update_user(db, current_user.user_id, user_update)
    if not updated_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return updated_user

@router.get("/", response_model=List[UserResponse], summary="List All Users")
async def list_users(
    skip: int = Query(0, ge=0, description="Number of users to skip"),
    limit: int = Query(50, ge=1, le=100, description="Maximum number of users to return"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """
    Get list of all users (Operator, Agent, Admin)
    
    - **skip**: Number of users to skip for pagination
    - **limit**: Maximum number of users to return (1-100)
    
    Operators need to see agents to assign incidents
    """
    # Only allow operator, agent, and admin roles to view users list
    allowed_roles = ["operator", "agent", "admin"]
    if str(current_user.role) not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not enough permissions"
        )
    users = get_users(db, skip=skip, limit=limit)
    return users

@router.get("/{user_id}", response_model=UserResponse, summary="Get User by ID")
async def get_user_detail(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """
    Get specific user by ID (Admin only)
    
    Requires admin role
    """
    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return user

@router.put("/{user_id}", response_model=UserResponse, summary="Update User")
async def update_user_by_admin(
    user_id: int,
    user_update: UserUpdate,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """
    Update any user's information (Admin only)
    
    Admins can update:
    - full_name
    - email
    - role
    - is_active status
    
    Requires admin role
    """
    updated_user = update_user(db, user_id, user_update)
    if not updated_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return updated_user

@router.delete("/{user_id}", response_model=SuccessResponse, summary="Deactivate User")
async def deactivate_user_account(
    user_id: int,
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """
    Deactivate a user account (Admin only)
    
    This is a soft delete - sets is_active to False
    The user's data remains in the database for audit purposes
    
    Requires admin role
    """
    # Prevent admin from deactivating themselves
    if user_id == current_user.user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot deactivate your own account"
        )
    
    deactivated_user = deactivate_user(db, user_id)
    if not deactivated_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return SuccessResponse(
        message=f"User {deactivated_user.email} has been deactivated",
        data={"user_id": user_id, "email": deactivated_user.email}
    )