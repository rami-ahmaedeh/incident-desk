from datetime import datetime
from decimal import Decimal
from typing import Optional, List
from enum import Enum
from pydantic import BaseModel, EmailStr, Field, ConfigDict


class UserRole(str, Enum):
    CITIZEN = "citizen"
    OPERATOR = "operator" 
    AGENT = "agent"
    ADMIN = "admin"


class IncidentStatus(str, Enum):
    PENDING = "Pending"
    ASSIGNED = "Assigned"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    UNRESOLVED = "Unresolved"
    CLOSED = "Closed"


class IncidentPriority(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: UserRole
    is_active: bool = True


class UserCreate(UserBase):
    password: str = Field(..., min_length=8, description="Password must be at least 8 characters")


class UserUpdate(BaseModel):
    email: Optional[EmailStr] = None
    full_name: Optional[str] = None
    is_active: Optional[bool] = None


class UserResponse(UserBase):
    user_id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class IncidentBase(BaseModel):
    title: str = Field(..., min_length=1, max_length=150)
    description: str = Field(..., min_length=1)
    category: str = Field(..., min_length=1, max_length=60)
    priority: IncidentPriority = IncidentPriority.LOW
    lat: Decimal = Field(..., ge=-90, le=90, decimal_places=6)
    lng: Decimal = Field(..., ge=-180, le=180, decimal_places=6)


class IncidentCreate(IncidentBase):
    pass


class IncidentUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=150)
    description: Optional[str] = Field(None, min_length=1)
    category: Optional[str] = Field(None, min_length=1, max_length=60)
    priority: Optional[IncidentPriority] = None
    status: Optional[IncidentStatus] = None
    assigned_agent_id: Optional[int] = None


class IncidentResponse(IncidentBase):
    incident_id: int
    citizen_id: int
    status: IncidentStatus
    assigned_agent_id: Optional[int] = None
    created_at: datetime
    updated_at: Optional[datetime] = None
    deleted_at: Optional[datetime] = None
    citizen: Optional[UserResponse] = None
    assigned_agent: Optional[UserResponse] = None
    model_config = ConfigDict(from_attributes=True)


class IncidentNoteBase(BaseModel):
    body: str = Field(..., min_length=1)


class IncidentNoteCreate(IncidentNoteBase):
    pass


class IncidentNoteResponse(IncidentNoteBase):
    note_id: int
    incident_id: int
    author_id: int
    created_at: datetime
    author: Optional[UserResponse] = None
    model_config = ConfigDict(from_attributes=True)


class AttachmentBase(BaseModel):
    filename: str = Field(..., description="Original filename")
    description: Optional[str] = Field(None, description="File description")


class AttachmentCreate(AttachmentBase):
    pass


class AttachmentResponse(AttachmentBase):
    file_id: int
    incident_id: int
    size_bytes: int = Field(..., description="File size in bytes")
    content_type: str = Field(..., description="MIME type")
    storage_key: str = Field(..., description="Storage path/key")
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)


class AttachmentListResponse(BaseModel):
    attachments: List[AttachmentResponse]
    total: int


class AuditLogResponse(BaseModel):
    audit_id: int
    incident_id: Optional[int] = None
    actor_id: Optional[int] = None
    action: str
    old_values: Optional[dict] = None
    new_values: Optional[dict] = None
    created_at: datetime
    actor: Optional[UserResponse] = None
    model_config = ConfigDict(from_attributes=True)


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None
    email: Optional[str] = None
    role: Optional[UserRole] = None


class PaginatedResponse(BaseModel):
    items: List[dict]
    total: int
    page: int
    per_page: int
    pages: int


class SuccessResponse(BaseModel):
    success: bool = True
    message: str
    data: Optional[dict] = None


class ErrorResponse(BaseModel):
    success: bool = False
    message: str
    details: Optional[dict] = None


class NotificationType(str, Enum):
    INCIDENT_CREATED = "incident_created"
    INCIDENT_ASSIGNED = "incident_assigned"
    STATUS_UPDATED = "status_updated"
    PRIORITY_CHANGED = "priority_changed"
    NOTE_ADDED = "note_added"
    INCIDENT_RESOLVED = "incident_resolved"
    INCIDENT_CLOSED = "incident_closed"


class NotificationCreate(BaseModel):
    user_id: int
    incident_id: Optional[int] = None
    title: str = Field(..., max_length=200)
    message: str
    type: NotificationType


class NotificationResponse(BaseModel):
    notification_id: int
    user_id: int
    incident_id: Optional[int] = None
    title: str
    message: str
    type: NotificationType
    is_read: bool
    created_at: datetime
    read_at: Optional[datetime] = None
    incident: Optional[dict] = None
    model_config = ConfigDict(from_attributes=True)


class NotificationUpdate(BaseModel):
    is_read: Optional[bool] = None