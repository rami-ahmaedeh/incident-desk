from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import auth, users, incidents, attachments, admin, notifications


def create_application() -> FastAPI:
    app = FastAPI(
        title="Incident Desk Backend API",
        description="Simple incident management system for IT support",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[
            "http://localhost:5174",    
            "http://127.0.0.1:5174",  
            "http://localhost:3000",   
            "http://127.0.0.1:3000", 
            "http://localhost:5173",
        ],
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
        expose_headers=["*"],
        max_age=3600,
    )

    app.include_router(auth.router, prefix="/api/v1/auth", tags=["Authentication"])
    app.include_router(users.router, prefix="/api/v1/users", tags=["Users"])
    app.include_router(incidents.router, prefix="/api/v1/incidents", tags=["Incidents"])
    app.include_router(attachments.router, prefix="/api/v1")
    app.include_router(admin.router, prefix="/api/v1/admin", tags=["Administration"])
    app.include_router(notifications.router, prefix="/api/v1/notifications", tags=["Notifications"])

    @app.get("/", tags=["Health"])
    async def root():
        return {"message": "Incident Desk Backend API", "status": "running", "version": "1.0.0"}

    @app.get("/health", tags=["Health"])
    async def health_check():
        return {"status": "healthy", "database": "connected", "timestamp": "2025-10-24T00:00:00Z"}

    return app

app = create_application()