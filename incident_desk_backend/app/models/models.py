from sqlalchemy import (
    Column, BigInteger, String, Text, Boolean, DateTime, Numeric,
    ForeignKey, CheckConstraint, Index, JSON
)
from sqlalchemy.dialects.postgresql import JSONB, ENUM
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base

UserRoleEnum = ENUM('citizen', 'operator', 'agent', 'admin', name='user_role_enum')
IncidentStatusEnum = ENUM('Pending', 'Assigned', 'In Progress', 'Resolved', 'Unresolved', 'Closed', name='incident_status_enum')
IncidentPriorityEnum = ENUM('Low', 'Medium', 'High', 'Critical', name='incident_priority_enum')


class User(Base):
    __tablename__ = "user"

    user_id = Column(BigInteger, primary_key=True, autoincrement=True)
    email = Column(String(255), unique=True, nullable=False)
    password_hash = Column(Text, nullable=False)
    role = Column(UserRoleEnum, nullable=False)
    full_name = Column(String(120))
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    reported_incidents = relationship("Incident", foreign_keys="[Incident.citizen_id]", back_populates="citizen")
    assigned_incidents = relationship("Incident", foreign_keys="[Incident.assigned_agent_id]", back_populates="assigned_agent")
    incident_notes = relationship("IncidentNote", back_populates="author")
    audit_logs = relationship("AuditLog", back_populates="actor")

    __table_args__ = (
        Index('idx_user_role', 'role'),
    )

    def __repr__(self):
        return f"<User(id={self.user_id}, email='{self.email}', role='{self.role}')>"


class Incident(Base):
    __tablename__ = "incident"

    incident_id = Column(BigInteger, primary_key=True, autoincrement=True)
    citizen_id = Column(BigInteger, ForeignKey("user.user_id", ondelete="RESTRICT"), nullable=False)
    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=False)
    category = Column(String(60), nullable=False)
    priority = Column(IncidentPriorityEnum, nullable=False, default='Low')
    status = Column(IncidentStatusEnum, nullable=False, default='Pending')
    lat = Column(Numeric(9, 6), nullable=False)
    lng = Column(Numeric(9, 6), nullable=False)
    assigned_agent_id = Column(BigInteger, ForeignKey("user.user_id", ondelete="SET NULL"))
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    updated_at = Column(DateTime(timezone=True))
    deleted_at = Column(DateTime(timezone=True))

    citizen = relationship("User", foreign_keys=[citizen_id], back_populates="reported_incidents")
    assigned_agent = relationship("User", foreign_keys=[assigned_agent_id], back_populates="assigned_incidents")
    notes = relationship("IncidentNote", back_populates="incident", cascade="all, delete-orphan")
    attachments = relationship("Attachment", back_populates="incident", cascade="all, delete-orphan")
    audit_logs = relationship("AuditLog", back_populates="incident")

    __table_args__ = (
        CheckConstraint('lat >= -90 AND lat <= 90', name='chk_lat'),
        CheckConstraint('lng >= -180 AND lng <= 180', name='chk_lng'),
        CheckConstraint(
            "(assigned_agent_id IS NULL AND status IN ('Pending')) OR (assigned_agent_id IS NOT NULL)",
            name='chk_assignment_status'
        ),
        Index('idx_incident_status', 'status'),
        Index('idx_incident_priority', 'priority'),
        Index('idx_incident_category', 'category'),
        Index('idx_incident_agent', 'assigned_agent_id'),
        Index('idx_incident_citizen', 'citizen_id'),
        Index('idx_incident_active', 'status', postgresql_where='deleted_at IS NULL'),
    )

    def __repr__(self):
        return f"<Incident(id={self.incident_id}, title='{self.title}', status='{self.status}')>"


class IncidentNote(Base):
    __tablename__ = "incident_note"

    note_id = Column(BigInteger, primary_key=True, autoincrement=True)
    incident_id = Column(BigInteger, ForeignKey("incident.incident_id", ondelete="CASCADE"), nullable=False)
    author_id = Column(BigInteger, ForeignKey("user.user_id", ondelete="RESTRICT"), nullable=False)
    body = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    incident = relationship("Incident", back_populates="notes")
    author = relationship("User", back_populates="incident_notes")

    __table_args__ = (
        Index('idx_note_incident', 'incident_id'),
        Index('idx_note_author', 'author_id'),
    )

    def __repr__(self):
        return f"<IncidentNote(id={self.note_id}, incident_id={self.incident_id})>"


class Attachment(Base):
    __tablename__ = "attachment"

    file_id = Column(BigInteger, primary_key=True, autoincrement=True)
    incident_id = Column(BigInteger, ForeignKey("incident.incident_id", ondelete="CASCADE"), nullable=False)
    filename = Column(Text, nullable=False)
    content_type = Column(Text, nullable=False)
    size_bytes = Column(BigInteger, nullable=False)
    storage_key = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    incident = relationship("Incident", back_populates="attachments")

    __table_args__ = (
        CheckConstraint('size_bytes >= 0', name='chk_size_bytes'),
        Index('idx_attachment_incident', 'incident_id'),
    )

    def __repr__(self):
        return f"<Attachment(id={self.file_id}, filename='{self.filename}')>"


class AuditLog(Base):
    __tablename__ = "audit_log"

    audit_id = Column(BigInteger, primary_key=True, autoincrement=True)
    incident_id = Column(BigInteger, ForeignKey("incident.incident_id", ondelete="SET NULL"))
    actor_id = Column(BigInteger, ForeignKey("user.user_id", ondelete="SET NULL"))
    action = Column(String(80), nullable=False)
    old_values = Column(JSONB)
    new_values = Column(JSONB)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())

    incident = relationship("Incident", back_populates="audit_logs")
    actor = relationship("User", back_populates="audit_logs")

    __table_args__ = (
        Index('idx_audit_incident', 'incident_id'),
        Index('idx_audit_actor', 'actor_id'),
        Index('idx_audit_action', 'action'),
        Index('idx_audit_created', 'created_at'),
    )

    def __repr__(self):
        return f"<AuditLog(id={self.audit_id}, action='{self.action}')>"


class Idempotency(Base):
    __tablename__ = "idempotency"

    request_key = Column(Text, primary_key=True)
    response_hash = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    expires_at = Column(DateTime(timezone=True), nullable=False)

    __table_args__ = (
        Index('idx_idem_expires', 'expires_at'),
    )

    def __repr__(self):
        return f"<Idempotency(key='{self.request_key}')>"


class Notification(Base):
    __tablename__ = "notification"

    notification_id = Column(BigInteger, primary_key=True, autoincrement=True)
    user_id = Column(BigInteger, ForeignKey("user.user_id", ondelete="CASCADE"), nullable=False)
    incident_id = Column(BigInteger, ForeignKey("incident.incident_id", ondelete="CASCADE"))
    title = Column(String(200), nullable=False)
    message = Column(Text, nullable=False)
    type = Column(String(50), nullable=False)
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime(timezone=True), nullable=False, server_default=func.now())
    read_at = Column(DateTime(timezone=True))

    user = relationship("User", backref="notifications")
    incident = relationship("Incident", backref="notifications")

    __table_args__ = (
        Index('idx_notification_user', 'user_id'),
        Index('idx_notification_incident', 'incident_id'),
        Index('idx_notification_unread', 'user_id', 'is_read'),
        Index('idx_notification_created', 'created_at'),
    )

    def __repr__(self):
        return f"<Notification(id={self.notification_id}, user_id={self.user_id}, type='{self.type}')>"