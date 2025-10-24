"""
Attachment router for handling file uploads and downloads
"""
import os
from typing import List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.models import User, Incident
from app.schemas.schemas import AttachmentResponse, AttachmentCreate, AttachmentListResponse
from app.services.file_service import file_service
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/attachments", tags=["Attachments"])


@router.post("/incident/{incident_id}/upload", response_model=AttachmentResponse)
async def upload_attachment(
    incident_id: int,
    file: UploadFile = File(...),
    description: str = Form(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload file attachment to incident.
    
    - **incident_id**: ID of the incident
    - **file**: File to upload
    - **description**: Optional description of the file
    
    Only incident creator, assigned agent, or admin can upload attachments.
    """
    # Check if incident exists and user has permission
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    
    # Check permissions
    can_upload = (
        current_user.role in ["admin", "agent"] or  # Admin/Agent can upload to any incident
        incident.citizen_id == current_user.user_id or  # Creator can upload
        incident.assigned_agent_id == current_user.user_id  # Assigned agent can upload
    )
    
    if not can_upload:
        raise HTTPException(
            status_code=403, 
            detail="Not authorized to upload attachments to this incident"
        )
    
    # Upload file
    attachment = await file_service.upload_attachment(
        incident_id=incident_id,
        file=file,
        description=description
    )
    
    return AttachmentResponse.from_orm(attachment)


@router.get("/incident/{incident_id}", response_model=AttachmentListResponse)
def get_incident_attachments(
    incident_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get all attachments for an incident.
    
    Users can only see attachments for incidents they have access to.
    """
    # Check if incident exists and user has permission
    incident = db.query(Incident).filter(Incident.id == incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")
    
    # Check permissions - same as viewing incident
    can_view = False
    if current_user.role == "admin":
        can_view = True
    elif current_user.role == "agent":
        can_view = True  # Agents can see all incidents
    elif current_user.role == "operator":
        can_view = True  # Operators can see all incidents
    elif current_user.role == "citizen":
        can_view = incident.citizen_id == current_user.user_id  # Citizens can only see their own
    
    if not can_view:
        raise HTTPException(status_code=403, detail="Not authorized to view this incident")
    
    attachments = file_service.get_attachments_by_incident(incident_id)
    
    return AttachmentListResponse(
        attachments=[AttachmentResponse.from_orm(att) for att in attachments],
        total=len(attachments)
    )


@router.get("/{attachment_id}/download")
def download_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Download attachment file.
    
    Users can only download attachments from incidents they have access to.
    """
    attachment = file_service.get_attachment_by_id(attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    # Check if user has access to the incident
    incident = db.query(Incident).filter(Incident.incident_id == attachment.incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Associated incident not found")
    
    # Check permissions
    can_download = False
    if current_user.role == "admin":
        can_download = True
    elif current_user.role == "agent":
        can_download = True
    elif current_user.role == "operator":
        can_download = True
    elif current_user.role == "citizen":
        can_download = incident.citizen_id == current_user.user_id
    
    if not can_download:
        raise HTTPException(status_code=403, detail="Not authorized to download this attachment")
    
    # Check if file exists
    if not os.path.exists(attachment.storage_key):
        raise HTTPException(status_code=404, detail="File not found on server")
    
    return FileResponse(
        path=attachment.storage_key,
        filename=attachment.filename,
        media_type=attachment.content_type
    )


@router.get("/{attachment_id}", response_model=AttachmentResponse)
def get_attachment_info(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get attachment information (metadata only, not the file).
    """
    attachment = file_service.get_attachment_by_id(attachment_id)
    if not attachment:
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    # Check if user has access to the incident
    incident = db.query(Incident).filter(Incident.incident_id == attachment.incident_id).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Associated incident not found")
    
    # Check permissions
    can_view = False
    if current_user.role == "admin":
        can_view = True
    elif current_user.role == "agent":
        can_view = True
    elif current_user.role == "operator":
        can_view = True
    elif current_user.role == "citizen":
        can_view = incident.citizen_id == current_user.user_id
    
    if not can_view:
        raise HTTPException(status_code=403, detail="Not authorized to view this attachment")
    
    return AttachmentResponse.from_orm(attachment)


@router.delete("/{attachment_id}")
def delete_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user)
):
    """
    Delete attachment.
    
    Only the uploader, assigned agent, or admin can delete attachments.
    """
    success = file_service.delete_attachment(attachment_id, current_user.id)
    if not success:
        raise HTTPException(status_code=404, detail="Attachment not found")
    
    return {"message": "Attachment deleted successfully"}


@router.get("/stats/storage")
def get_storage_stats(current_user: User = Depends(get_current_user)):
    """
    Get file storage statistics.
    
    Admin only endpoint.
    """
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    
    return file_service.get_file_stats()