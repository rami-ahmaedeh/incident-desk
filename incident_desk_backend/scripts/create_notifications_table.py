"""
Create notifications table migration
Run this to add the notifications table to your existing database
"""
import sys
import os

# Add the parent directory to the path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import engine
from app.models.models import Base

def create_notifications_table():
    """Create the notifications table"""
    try:
        # This will create only tables that don't exist yet
        Base.metadata.create_all(bind=engine)
        print("✅ Notifications table created successfully!")
        print("📋 Table: notification")
        print("   - notification_id (Primary Key)")
        print("   - user_id (Foreign Key to user)")
        print("   - incident_id (Foreign Key to incident, optional)")
        print("   - title (Notification title)")
        print("   - message (Notification message)")
        print("   - type (Notification type)")
        print("   - is_read (Boolean, default False)")
        print("   - created_at (Timestamp)")
        print("   - read_at (Timestamp, optional)")
        print("\n🔍 Indexes created:")
        print("   - idx_notification_user")
        print("   - idx_notification_incident") 
        print("   - idx_notification_unread")
        print("   - idx_notification_created")
        
    except Exception as e:
        print(f"❌ Error creating notifications table: {e}")

if __name__ == "__main__":
    create_notifications_table()