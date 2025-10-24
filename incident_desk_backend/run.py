#!/usr/bin/env python3
"""
Incident Desk Backend Server
Run with: python run.py
"""

import uvicorn


if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host="localhost",  # Changed from "127.0.0.1"
        port=8000,
        reload=True,
        log_level="info"
    )