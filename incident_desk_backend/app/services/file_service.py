import os
import uuid
import shutil
from typing import Optional, List, Tuple
from pathlib import Path
from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session
from contextlib import contextmanager

from app.core.config import settings
from app.models.models import Attachment, Incident, User
from app.core.database import SessionLocal
from app.services.simple_audit import simple_audit


@contextmanager
def get_db_session():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class FileService:
    
    def __init__(self):
        self.upload_path = Path(settings.upload_path)
        self.max_file_size = settings.MAX_FILE_SIZE
        self.allowed_types = settings.ALLOWED_FILE_TYPES
        self.allowed_extensions = settings.ALLOWED_FILE_EXTENSIONS
        self.upload_path.mkdir(exist_ok=True)
    
    def validate_file(self, file: UploadFile) -> None:
        if not file.filename:
            raise HTTPException(status_code=400, detail="No file selected")
        
        file_ext = Path(file.filename).suffix.lower()
        if file_ext not in self.allowed_extensions:
            raise HTTPException(
                status_code=400, 
                detail=f"File type {file_ext} not allowed. Allowed types: {', '.join(self.allowed_extensions)}"
            )
        
        if file.content_type not in self.allowed_types:
            raise HTTPException(
                status_code=400,
                detail=f"Content type {file.content_type} not allowed"
            )
        
        file.file.seek(0, 2)
        file_size = file.file.tell()
        file.file.seek(0)
        
        if file_size > self.max_file_size:
            raise HTTPException(
                status_code=400,
                detail=f"File too large. Maximum size: {self.max_file_size / (1024*1024):.1f}MB"
            )
    
    def generate_unique_filename(self, original_filename: str) -> str:
        file_ext = Path(original_filename).suffix
        unique_id = str(uuid.uuid4())
        return f"{unique_id}{file_ext}"
    
    def get_incident_upload_path(self, incident_id: int) -> Path:
        incident_path = self.upload_path / f"incident_{incident_id}"
        incident_path.mkdir(exist_ok=True)
        return incident_path
    
    async def save_file(self, file: UploadFile, incident_id: int) -> Tuple[str, str]:
        self.validate_file(file)
        
        unique_filename = self.generate_unique_filename(file.filename)
        incident_path = self.get_incident_upload_path(incident_id)
        file_path = incident_path / unique_filename
        
        try:
            with open(file_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Failed to save file: {str(e)}")
        
        return str(file_path), unique_filename
    
    def delete_file(self, file_path: str) -> bool:
        try:
            if os.path.exists(file_path):
                os.remove(file_path)
                return True
            return False
        except Exception:
            return False
    
    async def upload_attachment(
        self, 
        incident_id: int, 
        file: UploadFile, 
        description: Optional[str] = None
    ) -> Attachment:
        
        with get_db_session() as db:
            incident = db.query(Incident).filter(Incident.incident_id == incident_id).first()
            if not incident:
                raise HTTPException(status_code=404, detail="Incident not found")
        
        file_path, unique_filename = await self.save_file(file, incident_id)
        
        try:
            with get_db_session() as db:
                attachment = Attachment(
                    incident_id=incident_id,
                    filename=file.filename,
                    content_type=file.content_type,
                    size_bytes=file.size if file.size else 0,
                    storage_key=file_path
                )
                db.add(attachment)
                db.commit()
                db.refresh(attachment)
                
                simple_audit.log_action(db, "file_uploaded", None, incident_id)
                
                return attachment
        except Exception as e:
            self.delete_file(file_path)
            raise HTTPException(status_code=500, detail=f"Failed to create attachment record: {str(e)}")
    
    def get_attachments_by_incident(self, incident_id: int) -> List[Attachment]:
        with get_db_session() as db:
            return db.query(Attachment).filter(
                Attachment.incident_id == incident_id
            ).order_by(Attachment.created_at.desc()).all()
    
    def get_attachment_by_id(self, attachment_id: int) -> Optional[Attachment]:
        with get_db_session() as db:
            return db.query(Attachment).filter(Attachment.file_id == attachment_id).first()
    
    def delete_attachment(self, attachment_id: int, user_id: int) -> bool:
        with get_db_session() as db:
            attachment = db.query(Attachment).filter(Attachment.file_id == attachment_id).first()
            if not attachment:
                return False
            
            user = db.query(User).filter(User.user_id == user_id).first()
            if not user:
                return False
            
            can_delete = user.role in ["admin", "agent", "operator"]
            
            if not can_delete:
                raise HTTPException(status_code=403, detail="Not authorized to delete this attachment")
            
            simple_audit.log_action(db, "file_deleted", user_id, attachment.incident_id)
            
            self.delete_file(attachment.storage_key)
            
            db.delete(attachment)
            db.commit()
            return True
    
    def get_file_stats(self) -> dict:
        total_files = 0
        total_size = 0
        
        try:
            with get_db_session() as db:
                attachments = db.query(Attachment).all()
                total_files = len(attachments)
                total_size = sum(a.size_bytes for a in attachments)
        except Exception:
            pass
        
        return {
            "total_files": total_files,
            "total_size_bytes": total_size,
            "total_size_mb": round(total_size / (1024 * 1024), 2),
            "upload_path": str(self.upload_path),
            "max_file_size_mb": round(self.max_file_size / (1024 * 1024), 1)
        }


file_service = FileService()