"""
Script to create test incidents for testing the incident management system
"""
import sys
import os
from decimal import Decimal

# Add the parent directory to the path so we can import from app
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.models import Incident, User
from app.schemas import IncidentStatus, IncidentPriority

def create_test_incidents():
    """Create test incidents with different statuses and priorities"""
    db = SessionLocal()
    
    try:
        # Get test users
        citizen = db.query(User).filter(User.email == "citizen@example.com").first()
        agent = db.query(User).filter(User.email == "agent@example.com").first()
        
        if not citizen or not agent:
            print("❌ Test users not found. Run create_test_users.py first.")
            return
        
        # Test incidents data
        test_incidents = [
            {
                "citizen_id": citizen.user_id,
                "title": "Computer won't start",
                "description": "My computer suddenly stopped working this morning. No lights, no sounds, completely dead.",
                "category": "Hardware",
                "priority": IncidentPriority.HIGH,
                "status": IncidentStatus.PENDING,
                "lat": Decimal("31.963158"),  # Amman, Jordan
                "lng": Decimal("35.930359"),
                "assigned_agent_id": None
            },
            {
                "citizen_id": citizen.user_id,
                "title": "Internet connection is very slow",
                "description": "The internet connection has been extremely slow for the past 2 days. Pages take forever to load.",
                "category": "Network",
                "priority": IncidentPriority.MEDIUM,
                "status": IncidentStatus.ASSIGNED,
                "lat": Decimal("31.956656"),
                "lng": Decimal("35.945755"),
                "assigned_agent_id": agent.user_id
            },
            {
                "citizen_id": citizen.user_id,
                "title": "Email client not working",
                "description": "Cannot send or receive emails. Getting authentication errors.",
                "category": "Software",
                "priority": IncidentPriority.MEDIUM,
                "status": IncidentStatus.IN_PROGRESS,
                "lat": Decimal("31.950000"),
                "lng": Decimal("35.940000"),
                "assigned_agent_id": agent.user_id
            },
            {
                "citizen_id": citizen.user_id,
                "title": "Security concern - unusual activity",
                "description": "Noticed unusual login attempts and suspicious activity on my account.",
                "category": "Security",
                "priority": IncidentPriority.CRITICAL,
                "status": IncidentStatus.PENDING,
                "lat": Decimal("31.960000"),
                "lng": Decimal("35.935000"),
                "assigned_agent_id": None
            },
            {
                "citizen_id": citizen.user_id,
                "title": "Printer not responding",
                "description": "Office printer is not responding to print jobs. All jobs are stuck in queue.",
                "category": "Hardware",
                "priority": IncidentPriority.LOW,
                "status": IncidentStatus.RESOLVED,
                "lat": Decimal("31.965000"),
                "lng": Decimal("35.925000"),
                "assigned_agent_id": agent.user_id
            }
        ]
        
        created_incidents = []
        
        for incident_data in test_incidents:
            new_incident = Incident(**incident_data)
            
            db.add(new_incident)
            db.commit()
            db.refresh(new_incident)
            
            created_incidents.append(new_incident)
            print(f"✅ Created incident: {new_incident.title} (ID: {new_incident.incident_id}, Status: {new_incident.status})")
        
        print(f"\n🎉 Successfully created {len(created_incidents)} test incidents!")
        print("\n📊 Incident Summary:")
        print("=" * 60)
        for incident in created_incidents:
            print(f"ID: {incident.incident_id}")
            print(f"Title: {incident.title}")
            print(f"Category: {incident.category}")
            print(f"Priority: {incident.priority}")
            print(f"Status: {incident.status}")
            print(f"Assigned: {'Yes' if incident.assigned_agent_id else 'No'}")
            print("-" * 40)
        
        print("\n🔗 Test in API docs:")
        print("1. Go to: http://127.0.0.1:8000/docs")
        print("2. Login with: citizen@example.com / pass123")
        print("3. Test incident endpoints!")
        
    except Exception as e:
        print(f"❌ Error creating incidents: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_test_incidents()