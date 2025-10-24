"""
Script to create test users in the database
Run this to populate your database with sample users for testing
"""
import sys
import os

# Add the parent directory to the path so we can import from app
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.database import SessionLocal
from app.core.security import get_password_hash
from app.models import User
from app.schemas import UserRole

def create_test_users():
    """Create test users with hashed passwords"""
    db = SessionLocal()
    
    try:
        # Test users data
        test_users = [
            {
                "email": "rami@admin.com",
                "password": "admin123",
                "role": UserRole.ADMIN,
                "full_name": "Rami Administrator",
                "is_active": True
            },
            {
                "email": "citizen@example.com",
                "password": "citizen123",  # Fixed: 8+ characters
                "role": UserRole.CITIZEN,
                "full_name": "Khaled Kh",
                "is_active": True
            },
            {
                "email": "operator@example.com", 
                "password": "operator123",  # Fixed: 8+ characters
                "role": UserRole.OPERATOR,
                "full_name": "Mohd Ah",
                "is_active": True
            },
            {
                "email": "agent@example.com",
                "password": "agent123",  # Fixed: 8+ characters
                "role": UserRole.AGENT,
                "full_name": "Ahmad Mo",
                "is_active": True
            },
            {
                "email": "admin@example.com",
                "password": "admin123",  # Fixed: 8+ characters
                "role": UserRole.ADMIN,
                "full_name": "Generic Admin", 
                "is_active": True
            }
        ]
        
        created_users = []
        
        for user_data in test_users:
            # Check if user already exists
            existing_user = db.query(User).filter(User.email == user_data["email"]).first()
            
            if existing_user:
                print(f"✅ User {user_data['email']} already exists (ID: {existing_user.user_id})")
                continue
            
            # Create new user with hashed password
            hashed_password = get_password_hash(user_data["password"])
            
            new_user = User(
                email=user_data["email"],
                password_hash=hashed_password,
                role=user_data["role"],
                full_name=user_data["full_name"],
                is_active=user_data["is_active"]
            )
            
            db.add(new_user)
            db.commit()
            db.refresh(new_user)
            
            created_users.append(new_user)
            print(f"✅ Created user: {new_user.email} (Role: {new_user.role}, ID: {new_user.user_id})")
        
        print(f"\n🎉 Successfully created {len(created_users)} new users!")
        print("\n📝 Test Credentials:")
        print("=" * 50)
        for user_data in test_users:
            print(f"Email: {user_data['email']}")
            print(f"Password: {user_data['password']}")
            print(f"Role: {user_data['role']}")
            print("-" * 30)
        
    except Exception as e:
        print(f"❌ Error creating users: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    create_test_users()