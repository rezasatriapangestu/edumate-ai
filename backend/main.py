"""
EduMate AI - FastAPI Backend Main Application
Scalable, Hybrid AI-powered Educational Tools
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
import os

from models.db import init_db, close_db
from routers import edu_tools, config, chat


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager - handles startup and shutdown"""
    # Startup: Initialize database
    print("🚀 Starting EduMate AI Backend...")
    init_db()
    print("✅ Database initialized")
    
    # Create upload directory if not exists
    os.makedirs("uploads", exist_ok=True)
    print("✅ Upload directory ready")
    
    yield
    
    # Shutdown: Clean up resources
    print("🛑 Shutting down EduMate AI Backend...")
    close_db()
    print("✅ Cleanup completed")


# Initialize FastAPI app
app = FastAPI(
    title="EduMate AI API",
    description="Hybrid AI Backend for Educational Tools (Ollama + Gemini)",
    version="1.0.0",
    lifespan=lifespan
)

# CORS configuration - allow frontend access
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",  # Next.js dev server
        "http://127.0.0.1:3000",
        "http://localhost:3001",  # Alternative ports
        "http://127.0.0.1:3001",
        "http://localhost:3002",
        "http://127.0.0.1:3002",
        "http://localhost:3003",
        "http://127.0.0.1:3003",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount static files (for uploaded files)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Register routers
app.include_router(edu_tools.router, prefix="/api/tools", tags=["EduMate Tools"])
app.include_router(config.router, prefix="/api/config", tags=["Configuration"])
app.include_router(chat.router, prefix="/api/chat", tags=["Chat History"])


@app.get("/")
async def root():
    """Root endpoint - API health check"""
    return {
        "message": "EduMate AI API",
        "status": "running",
        "version": "1.0.0",
        "docs": "/docs"
    }


@app.get("/api/health")
async def health_check():
    """Detailed health check endpoint"""
    return {
        "status": "healthy",
        "database": "connected",
        "services": {
            "ollama": "available",
            "gemini": "available"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,  # Hot reload for development
        log_level="info"
    )
