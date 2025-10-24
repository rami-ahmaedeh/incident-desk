# 🚨 Incident Management System (IMS)

A full-stack **Incident & Service Request Management System** designed for IT support, infrastructure management, and citizen reporting.  
The system empowers **citizens, agents, operators, and administrators** to manage incidents efficiently — from reporting to resolution — with real-time updates, audit logs, and secure authentication.

---

## 🧩 Project Overview

The **Incident Management System** is divided into two main components:

| Component | Technology | Description |
|------------|-------------|-------------|
| **Frontend** | React + Vite | Responsive multi-role web application |
| **Backend** | FastAPI + PostgreSQL | RESTful API server with authentication and database integration |

---

## 🌟 Key Features

### 🔐 Multi-Role User Management
- **Citizen**: Report and track own incidents  
- **Agent**: Manage assigned incidents and provide updates  
- **Operator**: Assign and monitor incidents across the system  
- **Admin**: Full access for user, system, and audit management  

### 🧭 Core Functionality
- Incident creation, update, and tracking  
- File attachments for documentation and evidence  
- Role-based dashboards and permissions  
- CSV import/export for bulk operations  
- Real-time notifications and updates  
- Audit logs for system transparency  
- Authentication via JWT tokens  

### 💡 Advanced Features
- Responsive design (mobile, tablet, desktop)  
- Live notification system  
- Data filtering and search  
- GPS location tracking for incidents  
- Priority and status lifecycle management  
- Comprehensive audit logging  

---

## 🏗️ Tech Stack

| Layer | Technology |
|-------|-------------|
| **Frontend** | React 19.1.1, React Router, Zustand, React Hook Form, Zod, React Query, Vite |
| **Backend** | FastAPI (Python 3.8+), SQLAlchemy, Pydantic, PostgreSQL |
| **Authentication** | JWT Tokens (Access & Refresh), bcrypt password hashing |
| **Deployment** | Vite Build (Frontend), Uvicorn / Gunicorn (Backend) |
| **Styling** | Modular CSS with responsive design principles |
| **Notifications** | Real-time in-app updates |
| **Documentation** | Automatic OpenAPI / Swagger UI |

---

## ⚙️ Setup Guide

### 🖥️ Prerequisites
- Node.js ≥ 18  
- Python ≥ 3.8  
- PostgreSQL ≥ 12  
- npm or yarn  
- Git  

---

## 🚀 Frontend Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd incident_desk_frontend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment configuration**
   Create a `.env` file in the frontend root:
   ```env
   VITE_API_BASE_URL=http://localhost:8000
   VITE_API_VERSION=/api/v1
   ```

4. **Run development server**
   ```bash
   npm run dev
   ```

5. **Access the app**
   Open [http://localhost:5173](http://localhost:5173)

---

## ⚙️ Backend Setup

1. **Navigate to backend**
   ```bash
   cd incident_desk_backend
   ```

2. **Create and activate virtual environment**
   ```bash
   python -m venv .venv
   .venv\Scripts\activate   # Windows
   # or
   source .venv/bin/activate   # macOS/Linux
   ```

3. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Environment configuration**
   ```bash
   copy .env.example .env   # Windows
   cp .env.example .env     # macOS/Linux
   ```

   Edit `.env`:
   ```env
   DATABASE_URL=postgresql://postgres:your_password@localhost/incident_db
   SECRET_KEY=your_secret_key
   ```

5. **Setup the database**
   ```bash
   python scripts/create_tables.py
   python scripts/create_test_users.py
   python scripts/create_notifications_table.py
   ```

6. **Run the backend**
   ```bash
   python run.py
   ```
   API will be live at: **http://localhost:8000**

---

## 🧱 Project Structure

```
incident_management_system/
├── incident_desk_frontend/     # React frontend
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── store/
│   │   ├── lib/
│   │   └── styles/
│   └── .env
├── incident_desk_backend/      # FastAPI backend
│   ├── app/
│   │   ├── core/
│   │   ├── models/
│   │   ├── routers/
│   │   ├── schemas/
│   │   └── services/
│   ├── scripts/
│   ├── uploads/
│   ├── requirements.txt
│   └── run.py
└── README.md                   # Main project documentation
```

---

## 🔌 API Overview

| Category | Endpoint | Description |
|-----------|-----------|-------------|
| **Auth** | `/api/v1/auth/login`, `/api/v1/auth/register` | Login & registration |
| **Users** | `/api/v1/admin/users`, `/users/{id}` | Manage users & roles |
| **Incidents** | `/api/v1/incidents/` | CRUD operations on incidents |
| **Attachments** | `/api/v1/incidents/{id}/attachments` | File uploads/downloads |
| **Notifications** | `/api/v1/notifications/` | User notifications |
| **Audit Logs** | `/api/v1/admin/audit/logs` | Track all actions |

**Docs available at:**  
- Swagger UI → [http://localhost:8000/docs](http://localhost:8000/docs)  
- ReDoc → [http://localhost:8000/redoc](http://localhost:8000/redoc)

---

## 🔒 Security

- JWT authentication  
- Role-based access control  
- CSRF protection  
- Input validation (Pydantic & Zod)  
- Auto logout on token expiry  
- Secure password hashing with bcrypt  

---

## 🧪 Testing

- ✅ Form validation  
- ✅ API integration  
- ✅ Role-based permission tests  
- ✅ Responsive UI testing  
- ✅ Database integrity validation  

---

## 🧰 Common Issues & Fixes

**Port already in use**
```bash
npx kill-port 5173
```

**Backend connection issue**
- Ensure FastAPI is running on port 8000  
- Verify `.env` configuration  
- Check PostgreSQL is active  

**Frontend API fetch errors**
- Update `VITE_API_BASE_URL` in `.env`  
- Ensure CORS configuration matches frontend URL  

---

## 🌐 Deployment

### Frontend
```bash
npm run build
```
Output: `/dist`

### Backend
Use a production server:
```bash
gunicorn -w 4 -k uvicorn.workers.UvicornWorker run:app
```

**Recommended Production Setup**
- HTTPS with Nginx reverse proxy  
- PostgreSQL with connection pooling  
- Environment variables for secrets  
- DEBUG=False  

---

## 👥 Contributors

- **Backend Development:** FastAPI Team  
- **Frontend Development:** React Team  
- **Database Design:** PostgreSQL/SQLAlchemy  
- **Documentation:** Development Team  

---

## 📄 License

This project is licensed under the **MIT License**.

---

## 🔗 Related Repositories

- [Frontend Repository](#)  
- [Backend Repository](#)  
- [Documentation Wiki](#)

---

**Built with ❤️ using React + FastAPI + PostgreSQL**
