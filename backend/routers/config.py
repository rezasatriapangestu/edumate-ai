"""
EduMate AI - Configuration Router
API endpoints for managing settings
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional

from models.db import get_db, Settings, get_setting, set_setting


router = APIRouter()


# Request/Response Models
class SettingUpdate(BaseModel):
    key: str
    value: str
    description: Optional[str] = None


class SettingResponse(BaseModel):
    key: str
    value: str
    description: Optional[str]
    updated_at: str


@router.get("/settings")
async def get_all_settings(db: Session = Depends(get_db)):
    """Get all configuration settings"""
    settings = db.query(Settings).all()
    return {
        "settings": [
            {
                "key": s.key,
                "value": s.value,
                "description": s.description,
                "updated_at": s.updated_at.isoformat()
            }
            for s in settings
        ]
    }


@router.get("/settings/{key}")
async def get_setting_by_key(key: str, db: Session = Depends(get_db)):
    """Get specific setting by key"""
    value = get_setting(db, key)
    if value is None:
        raise HTTPException(status_code=404, detail=f"Setting '{key}' not found")
    
    setting = db.query(Settings).filter(Settings.key == key).first()
    return {
        "key": setting.key,
        "value": setting.value,
        "description": setting.description,
        "updated_at": setting.updated_at.isoformat()
    }


@router.put("/settings/{key}")
async def update_setting(
    key: str,
    request: SettingUpdate,
    db: Session = Depends(get_db)
):
    """Update or create a setting"""
    try:
        setting = set_setting(
            db,
            key=request.key,
            value=request.value,
            description=request.description
        )
        
        return {
            "success": True,
            "message": f"Setting '{key}' updated",
            "setting": {
                "key": setting.key,
                "value": setting.value,
                "description": setting.description,
                "updated_at": setting.updated_at.isoformat()
            }
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to update setting: {str(e)}")


@router.post("/settings/batch")
async def update_settings_batch(
    settings: list[SettingUpdate],
    db: Session = Depends(get_db)
):
    """Update multiple settings at once"""
    try:
        updated = []
        for setting_data in settings:
            setting = set_setting(
                db,
                key=setting_data.key,
                value=setting_data.value,
                description=setting_data.description
            )
            updated.append(setting.key)
        
        return {
            "success": True,
            "message": f"Updated {len(updated)} settings",
            "updated_keys": updated
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Batch update failed: {str(e)}")


@router.get("/ai-config")
async def get_ai_configuration(db: Session = Depends(get_db)):
    """Get AI-specific configuration"""
    return {
        "ai_provider": get_setting(db, "ai_provider", "ollama"),
        "ollama": {
            "model": get_setting(db, "ollama_model", "llama2"),
            "url": get_setting(db, "ollama_url", "http://localhost:11434")
        },
        "gemini": {
            "model": get_setting(db, "gemini_model", "gemini-pro"),
            "api_key_configured": bool(get_setting(db, "gemini_api_key", ""))
        },
        "groq": {
            "model": get_setting(db, "groq_model", "llama3-70b-8192"),
            "api_key_configured": bool(get_setting(db, "groq_api_key", ""))
        },
        "auto_switch": get_setting(db, "auto_switch", True)
    }


@router.put("/ai-config")
async def update_ai_configuration(
    provider: str,
    ollama_model: Optional[str] = None,
    ollama_url: Optional[str] = None,
    gemini_api_key: Optional[str] = None,
    gemini_model: Optional[str] = None,
    groq_api_key: Optional[str] = None,
    groq_model: Optional[str] = None,
    auto_switch: Optional[bool] = None,
    db: Session = Depends(get_db)
):
    """Update AI configuration"""
    try:
        updates = []
        
        if provider:
            set_setting(db, "ai_provider", provider)
            updates.append("ai_provider")
        
        if ollama_model:
            set_setting(db, "ollama_model", ollama_model)
            updates.append("ollama_model")
        
        if ollama_url:
            set_setting(db, "ollama_url", ollama_url)
            updates.append("ollama_url")
        
        if gemini_api_key is not None:
            set_setting(db, "gemini_api_key", gemini_api_key)
            updates.append("gemini_api_key")
        
        if gemini_model:
            set_setting(db, "gemini_model", gemini_model)
            updates.append("gemini_model")
            
        if groq_api_key is not None:
            set_setting(db, "groq_api_key", groq_api_key)
            updates.append("groq_api_key")
            
        if groq_model:
            set_setting(db, "groq_model", groq_model)
            updates.append("groq_model")
        
        if auto_switch is not None:
            set_setting(db, "auto_switch", str(auto_switch).lower())
            updates.append("auto_switch")
        
        return {
            "success": True,
            "message": "AI configuration updated",
            "updated_fields": updates
        }
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Configuration update failed: {str(e)}")


@router.get("/groq-models")
async def get_groq_models(db: Session = Depends(get_db)):
    """Fetch available models from Groq API"""
    try:
        from groq import Groq
    except ImportError:
        raise HTTPException(status_code=503, detail="Groq library not installed")

    api_key = get_setting(db, "groq_api_key", "")
    if not api_key:
        raise HTTPException(status_code=400, detail="Groq API key not configured")

    try:
        client = Groq(api_key=api_key)
        models = client.models.list()
        
        # Return list of model IDs
        return {
            "models": [m.id for m in models.data]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch Groq models: {str(e)}")


@router.get("/gemini-models")
async def get_gemini_models(db: Session = Depends(get_db)):
    """Fetch available models from Google Gemini API"""
    try:
        import google.generativeai as genai
    except ImportError:
        raise HTTPException(status_code=503, detail="Google GenerativeAI library not installed")

    api_key = get_setting(db, "gemini_api_key", "")
    if not api_key:
        raise HTTPException(status_code=400, detail="Gemini API key not configured")

    try:
        genai.configure(api_key=api_key)
        models = genai.list_models()
        
        # Filter for generateContent supported models
        valid_models = []
        for m in models:
            if 'generateContent' in m.supported_generation_methods:
                # Remove 'models/' prefix if present for cleaner display
                name = m.name.replace('models/', '')
                valid_models.append(name)
        
        return {
            "models": valid_models
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch Gemini models: {str(e)}")
