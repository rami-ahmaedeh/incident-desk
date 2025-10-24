# Incident Management System# Incident Desk Backend# Incident Desk Backend API



A comprehensive incident tracking and management system built with FastAPI and PostgreSQL, designed for organizations to efficiently handle IT support requests, infrastructure issues, and service tickets.



## 🎯 OverviewA FastAPI-based incident management system for IT support with role-based access control and real-time notifications.A simple incident management system built with FastAPI and PostgreSQL for tracking and resolving IT support issues.



This system provides a complete solution for incident management with role-based access control, real-time notifications, and comprehensive audit logging. It's designed to streamline the process from incident creation to resolution.



## ✨ Key Features## Features## Features



### Core Functionality

- **Multi-Role User Management**: Citizens, Agents, Operators, and Administrators

- **Complete Incident Lifecycle**: From creation to resolution with status tracking- **User Management**: Role-based access (citizen, agent, operator, admin)### User Management

- **Smart Assignment System**: Automatic and manual incident assignment to agents

- **Real-time Notifications**: In-app notifications for incident updates and status changes- **Incident Management**: Create, assign, update, and track incidents- **Role-Based Access Control**:

- **File Attachment Support**: Upload and manage incident-related documents

- **Comprehensive Audit Trail**: Track all changes and user actions- **Real-time Notifications**: In-app notifications for incident updates  - `citizen` - Submit and view own incidents



### Technical Features- **Audit Logging**: Track all incident changes  - `operator` - Assign incidents to agents

- **RESTful API**: Complete REST API with automatic OpenAPI documentation

- **JWT Authentication**: Secure token-based authentication system- **File Attachments**: Support for incident attachments  - `agent` - Handle assigned incidents and add notes

- **Role-Based Authorization**: Fine-grained permissions for different user types

- **Database-First Design**: PostgreSQL with proper constraints and relationships- **RESTful API**: Complete REST API with OpenAPI documentation  - `admin` - Full system access

- **CORS Support**: Configured for frontend integration



## 🛠 Technology Stack

## Technology Stack### Incident Management

- **Backend Framework**: FastAPI (Python 3.8+)

- **Database**: PostgreSQL with SQLAlchemy ORM- Create and track incidents

- **Authentication**: JWT tokens with bcrypt password hashing

- **Validation**: Pydantic models for request/response validation- **Backend**: FastAPI (Python)- Assignment workflow from operators to agents

- **Documentation**: Automatic OpenAPI (Swagger) documentation

- **File Storage**: Local file system with organized directory structure- **Database**: PostgreSQL- Status updates and progress tracking



## 🚀 Quick Start- **Authentication**: JWT tokens- Add notes and comments



### Prerequisites- **ORM**: SQLAlchemy- File attachments for supporting documents



Before you begin, ensure you have the following installed:- **Validation**: Pydantic

- Python 3.8 or higher

- PostgreSQL 12+ database server## Tech Stack

- pip (Python package manager)

- Virtual environment tool (recommended)## Quick Start



### Installation Steps- **Backend**: FastAPI



1. **Clone and Navigate**### Prerequisites- **Database**: PostgreSQL with SQLAlchemy

   ```bash

   git clone <your-repository-url>- **Authentication**: JWT tokens

   cd incident_desk_backend

   ```- Python 3.8+- **File Handling**: File uploads with validation



2. **Create Virtual Environment**- PostgreSQL

   ```bash

   # Create virtual environment- Virtual environment (recommended)## Project Structure

   python -m venv .venv

   

   # Activate virtual environment

   # On Windows:### Installation```

   .venv\Scripts\activate

   incident_desk_backend/

   # On macOS/Linux:

   source .venv/bin/activate1. **Clone the repository**├── app/

   ```

```bash│   ├── core/           # Configuration and database

3. **Install Dependencies**

   ```bashgit clone <repository-url>│   ├── models/         # Database models

   pip install -r requirements.txt

   ```cd incident_desk_backend│   ├── schemas/        # Request/response schemas



4. **Environment Configuration**```│   ├── routers/        # API endpoints

   ```bash

   # Create environment file│   └── services/       # Business logic

   copy .env.example .env  # Windows

   cp .env.example .env    # macOS/Linux2. **Create virtual environment**├── scripts/            # Setup and test scripts

   

   # Edit .env with your database credentials```bash├── requirements.txt    # Dependencies

   ```

python -m venv .venv├── .env               # Environment variables

   Required environment variables:

   ```env.venv\Scripts\activate  # Windows└── run.py             # Application entry point

   DATABASE_URL=postgresql://username:password@localhost/incident_db

   SECRET_KEY=your-super-secret-key-here# source .venv/bin/activate  # Linux/Mac```

   DB_PASSWORD=your_database_password

   ``````



5. **Database Setup**## Setup Instructions

   ```bash

   # Create database tables3. **Install dependencies**

   python scripts/create_tables.py

   ```bash### 1. Install Dependencies

   # Create notification system table

   python scripts/create_notifications_table.pypip install -r requirements.txt```bash

   

   # Create test users (optional)```pip install -r requirements.txt

   python scripts/create_test_users.py

   ``````



6. **Start the Application**4. **Environment Setup**

   ```bash

   python run.py```bash### 2. Configure Database

   ```

copy .env.example .envUpdate `.env` file with your PostgreSQL credentials:

The API will be running at: **http://localhost:8000**

# Edit .env with your database credentials```env

## 📚 API Documentation

```DATABASE_URL=postgresql+psycopg2://postgres:your_password@localhost:5432/postgres

Once the server is running, you can access:

DB_PASSWORD=your_password

- **Interactive API Documentation (Swagger UI)**: http://localhost:8000/docs

- **Alternative Documentation (ReDoc)**: http://localhost:8000/redoc5. **Database Setup**SECRET_KEY=your_secret_key

- **OpenAPI Schema**: http://localhost:8000/openapi.json

```bash```

## 🔐 User Roles & Permissions

# Create database tables

### Role Hierarchy

python scripts/create_tables.py### 3. Create Database Tables

1. **Admin** - Complete system access and user management

2. **Operator** - Incident assignment and workflow management```bash

3. **Agent** - Handle assigned incidents and add updates

4. **Citizen** - Create incidents and track their progress# Create test userspython scripts/create_tables.py



### Permission Matrixpython scripts/create_test_users.py```



| Feature | Citizen | Agent | Operator | Admin |

|---------|---------|-------|----------|-------|

| Create Incidents | ✅ | ✅ | ✅ | ✅ |# Create notifications table### 4. Create Test Users

| View Own Incidents | ✅ | ✅ | ✅ | ✅ |

| View All Incidents | ❌ | Assigned Only | ✅ | ✅ |python scripts/create_notifications_table.py```bash

| Assign Incidents | ❌ | ❌ | ✅ | ✅ |

| Update Incident Status | Own Only | Assigned Only | ✅ | ✅ |```python scripts/create_test_users.py

| Add Notes/Comments | Own Only | Assigned Only | ✅ | ✅ |

| Upload Attachments | ✅ | ✅ | ✅ | ✅ |```

| User Management | ❌ | ❌ | ❌ | ✅ |

| System Administration | ❌ | ❌ | ❌ | ✅ |6. **Run the application**



## 🔌 API Endpoints```bash### 5. Run the Application



### Authenticationpython run.py```bash

```

POST   /api/v1/auth/login        - User authentication```python run.py

POST   /api/v1/auth/register     - New user registration

GET    /api/v1/auth/me           - Current user information```

```

The API will be available at: http://localhost:8000

### Incident Management

```The API will be available at:

GET    /api/v1/incidents/        - List incidents (role-filtered)

POST   /api/v1/incidents/        - Create new incident## API Documentation- **API Documentation**: http://127.0.0.1:8000/docs

GET    /api/v1/incidents/{id}    - Get incident details

PUT    /api/v1/incidents/{id}    - Update incident- **Health Check**: http://127.0.0.1:8000/health

PUT    /api/v1/incidents/{id}/assign - Assign to agent

POST   /api/v1/incidents/{id}/notes - Add note/comment- **Swagger UI**: http://localhost:8000/docs

```

- **ReDoc**: http://localhost:8000/redoc## API Endpoints

### Notifications

```

GET    /api/v1/notifications/           - Get user notifications

GET    /api/v1/notifications/unread-count - Get unread notification count## API Endpoints### Authentication

PUT    /api/v1/notifications/{id}/read  - Mark notification as read

PUT    /api/v1/notifications/mark-all-read - Mark all as read- `POST /api/v1/auth/login` - User login

```

### Authentication- `POST /api/v1/auth/register` - User registration

### File Management

```- `POST /api/v1/auth/login` - User login

POST   /api/v1/incidents/{id}/attachments - Upload file

GET    /api/v1/incidents/{id}/attachments - List attachments- `POST /api/v1/auth/register` - User registration### Users

GET    /api/v1/attachments/{id}/download  - Download file

```- `GET /api/v1/auth/me` - Get current user- `GET /api/v1/users/me` - Current user profile



### Administration (Admin Only)- `GET /api/v1/users/` - List users

```

GET    /api/v1/admin/users          - List all users### Incidents

PUT    /api/v1/admin/users/{id}/role - Update user role

GET    /api/v1/admin/dashboard      - System statistics- `GET /api/v1/incidents/` - List incidents### Incidents

```

- `POST /api/v1/incidents/` - Create incident- `GET /api/v1/incidents/` - List incidents

## 🗄️ Database Schema

- `GET /api/v1/incidents/{id}` - Get incident details- `POST /api/v1/incidents/` - Create incident

### Core Tables

- `PUT /api/v1/incidents/{id}` - Update incident- `GET /api/v1/incidents/{id}` - Get incident details

- **users**: User accounts with roles and authentication

- **incidents**: Main incident records with status and priority- `PUT /api/v1/incidents/{id}/assign` - Assign incident to agent- `PUT /api/v1/incidents/{id}/assign` - Assign incident

- **incident_notes**: Comments and updates on incidents

- **notifications**: In-app notification system- `PUT /api/v1/incidents/{id}` - Update incident

- **attachments**: File attachments linked to incidents

- **audit_logs**: Comprehensive change tracking### Notifications- `POST /api/v1/incidents/{id}/notes` - Add note



### Key Relationships- `GET /api/v1/notifications/` - Get user notifications



- Users can create multiple incidents (one-to-many)- `GET /api/v1/notifications/unread-count` - Get unread count### Attachments

- Incidents can be assigned to agents (foreign key relationship)

- Incidents have multiple notes and attachments (one-to-many)- `PUT /api/v1/notifications/{id}/read` - Mark as read- `POST /api/v1/attachments/incident/{id}/upload` - Upload file

- Notifications are linked to users and incidents

- All significant changes are tracked in audit logs- `GET /api/v1/attachments/{id}/download` - Download file



## 🧪 Testing### Admin



### Test Users- `GET /api/v1/admin/users` - List all users## Test Users



The system includes pre-configured test accounts:- `PUT /api/v1/admin/users/{id}/role` - Update user role



```- `GET /api/v1/admin/dashboard` - Admin dashboard```

Admin Account:

Email: admin@example.comEmail: citizen@example.com, Password: pass123 - Citizen role

Password: admin123

## User RolesEmail: operator@example.com, Password: pass123 - Operator role  

Operator Account:

Email: operator@example.com  Email: agent@example.com, Password: pass123 - Agent role

Password: operator123

- **Citizen**: Create and view own incidentsEmail: admin@example.com, Password: pass123 - Admin role

Agent Account:

Email: agent@example.com- **Agent**: Handle assigned incidents```

Password: agent123

- **Operator**: Assign incidents, manage workflow

Citizen Account:

Email: citizen@example.com- **Admin**: Full system access## Demo

Password: citizen123

```



### Testing the API## Test CredentialsRun the demo script to see all features:



You can test the API using:```bash

- The interactive Swagger UI at `/docs`

- curl commands```python scripts/demo_assignment.py

- Postman or similar API testing tools

- The provided test scriptsAdmin: admin@example.com / admin123```



Example login request:Operator: operator@example.com / operator123

```bash

curl -X POST "http://localhost:8000/api/v1/auth/login" \Agent: agent@example.com / agent123Built with FastAPI and PostgreSQL

     -H "Content-Type: application/x-www-form-urlencoded" \Citizen: citizen@example.com / citizen123

     -d "username=admin@example.com&password=admin123"```

```

## Database Schema

## 📁 Project Structure

- **users**: User accounts and roles

```- **incidents**: Incident records

incident_desk_backend/- **incident_notes**: Notes on incidents

├── app/- **attachments**: File attachments

│   ├── core/              # Core configuration and database- **notifications**: In-app notifications

│   │   ├── config.py      # Application settings- **audit_logs**: Change tracking

│   │   ├── database.py    # Database connection

│   │   ├── dependencies.py # Dependency injection## Development

│   │   └── security.py    # Authentication utilities

│   ├── models/            # SQLAlchemy database models### Project Structure

│   │   └── models.py      # All database models```

│   ├── schemas/           # Pydantic validation schemasapp/

│   │   └── schemas.py     # Request/response models├── core/           # Core configuration

│   ├── routers/           # FastAPI route handlers├── models/         # Database models

│   │   ├── auth.py        # Authentication endpoints├── schemas/        # Pydantic schemas

│   │   ├── incidents.py   # Incident management├── routers/        # API endpoints

│   │   ├── notifications.py # Notification system├── services/       # Business logic

│   │   ├── admin.py       # Admin functions└── utils/          # Utilities

│   │   ├── users.py       # User management

│   │   └── attachments.py # File handlingscripts/            # Database scripts

│   ├── services/          # Business logic layer```

│   │   ├── user_service.py # User operations

│   │   ├── incident_service.py # Incident operations### Environment Variables

│   │   ├── notification_service.py # Notification logic

│   │   ├── file_service.py # File managementSee `.env.example` for required environment variables.

│   │   └── simple_audit.py # Audit logging

│   └── main.py           # FastAPI application setup## License

├── scripts/              # Database and utility scripts

│   ├── create_tables.py  # Database schema creationMIT License
│   ├── create_test_users.py # Test user creation
│   └── create_notifications_table.py # Notification table
├── uploads/              # File storage directory
├── requirements.txt      # Python dependencies
├── run.py               # Application entry point
└── .env                 # Environment variables
```

## ⚙️ Configuration

### Environment Variables

All configuration is handled through environment variables:

```env
# Database Configuration
DATABASE_URL=postgresql://user:password@localhost/dbname
DB_HOST=localhost
DB_PORT=5432
DB_NAME=incident_db
DB_USER=postgres
DB_PASSWORD=your_password

# Security Settings
SECRET_KEY=your-secret-key-minimum-32-characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=60

# Application Settings
DEBUG=True
ENVIRONMENT=development

# CORS Configuration
CORS_ORIGINS=http://localhost:3000,http://localhost:8080

# File Upload Settings
MAX_FILE_SIZE=10485760  # 10MB in bytes
UPLOAD_FOLDER=uploads

# Email Configuration (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
EMAIL_ENABLED=False
```

## 🚀 Production Deployment

### Security Checklist

- [ ] Use a strong SECRET_KEY (minimum 32 characters)
- [ ] Set DEBUG=False in production
- [ ] Configure proper CORS origins
- [ ] Use HTTPS in production
- [ ] Set up database connection pooling
- [ ] Configure proper file upload limits
- [ ] Set up regular database backups
- [ ] Configure logging and monitoring

### Performance Optimization

- Database indexing on frequently queried fields
- Connection pooling for database access
- File storage optimization for attachments
- Caching for read-heavy operations
- Rate limiting for API endpoints

## 🐛 Troubleshooting

### Common Issues

**Database Connection Problems:**
- Verify PostgreSQL is running
- Check DATABASE_URL format
- Ensure database exists and user has proper permissions

**Authentication Issues:**
- Verify SECRET_KEY is set correctly
- Check token expiration settings
- Ensure user accounts are active

**File Upload Problems:**
- Check file size limits
- Verify upload directory permissions
- Ensure file types are in allowed list

### Logging

The application provides comprehensive logging for:
- Database operations and errors
- Authentication attempts and failures
- API requests and responses
- File upload/download operations
- All error conditions with stack traces

## 🤝 Contributing

If you'd like to contribute to this project:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-feature`)
3. Make your changes with appropriate tests
4. Commit your changes (`git commit -am 'Add new feature'`)
5. Push to the branch (`git push origin feature/new-feature`)
6. Create a Pull Request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For questions, issues, or support:
- Check the API documentation at `/docs`
- Review this README and troubleshooting section
- Create an issue in the repository for bugs or feature requests

---

**Version**: 1.0.0  
**Last Updated**: October 2025  
**Maintained by**: Development Team