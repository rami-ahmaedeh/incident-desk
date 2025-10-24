"""
Script to create database tables from our SQLAlchemy models
"""
import sys
import os

# Add the parent directory to the path so we can import from app
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import engine, Base
from app.models import User, Incident, IncidentNote, Attachment, AuditLog, Idempotency

def create_tables():
    """Create all database tables"""
    try:
        print("🔧 Creating database tables...")
        
        # Create all tables
        Base.metadata.create_all(bind=engine)
        
        print("✅ Successfully created all database tables!")
        print("\n📊 Created tables:")
        print("- user")
        print("- incident") 
        print("- incident_note")
        print("- attachment")
        print("- audit_log")
        print("- idempotency")
        
    except Exception as e:
        print(f"❌ Error creating tables: {e}")

if __name__ == "__main__":
    create_tables()