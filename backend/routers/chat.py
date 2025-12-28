"""
EduMate AI - Chat History Router
API endpoints for managing chat sessions and history
"""

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

from models.db import get_db, ChatSession, ChatMessage


router = APIRouter()


# Response Models
class MessageResponse(BaseModel):
    id: int
    role: str
    content: str
    timestamp: str
    provider: Optional[str]
    model_name: Optional[str]
    
    class Config:
        from_attributes = True


class SessionResponse(BaseModel):
    id: int
    session_name: str
    mode: str
    created_at: str
    updated_at: str
    message_count: int
    
    class Config:
        from_attributes = True


@router.get("/sessions", response_model=List[SessionResponse])
async def get_all_sessions(
    limit: int = 50,
    offset: int = 0,
    db: Session = Depends(get_db)
):
    """Get all chat sessions with pagination"""
    sessions = db.query(ChatSession).filter(
        ChatSession.is_active == True
    ).order_by(
        ChatSession.updated_at.desc()
    ).limit(limit).offset(offset).all()
    
    return [
        {
            "id": s.id,
            "session_name": s.session_name,
            "mode": s.mode,
            "created_at": s.created_at.isoformat(),
            "updated_at": s.updated_at.isoformat(),
            "message_count": len(s.messages)
        }
        for s in sessions
    ]


@router.get("/sessions/{session_id}")
async def get_session_detail(
    session_id: int,
    db: Session = Depends(get_db)
):
    """Get session details with all messages"""
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    messages = db.query(ChatMessage).filter(
        ChatMessage.session_id == session_id
    ).order_by(ChatMessage.timestamp).all()
    
    return {
        "session": {
            "id": session.id,
            "session_name": session.session_name,
            "mode": session.mode,
            "created_at": session.created_at.isoformat(),
            "updated_at": session.updated_at.isoformat()
        },
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "timestamp": m.timestamp.isoformat(),
                "provider": m.provider,
                "model_name": m.model_name,
                "file_metadata": m.get_file_metadata()
            }
            for m in messages
        ]
    }


@router.delete("/sessions/{session_id}")
async def delete_session(
    session_id: int,
    db: Session = Depends(get_db)
):
    """Delete a chat session (soft delete)"""
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session.is_active = False
    db.commit()
    
    return {
        "success": True,
        "message": f"Session {session_id} deleted"
    }


@router.post("/sessions/{session_id}/rename")
async def rename_session(
    session_id: int,
    new_name: str,
    db: Session = Depends(get_db)
):
    """Rename a chat session"""
    session = db.query(ChatSession).filter(
        ChatSession.id == session_id
    ).first()
    
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session.session_name = new_name
    session.updated_at = datetime.now()
    db.commit()
    
    return {
        "success": True,
        "message": "Session renamed",
        "new_name": new_name
    }


@router.get("/messages/{message_id}")
async def get_message(
    message_id: int,
    db: Session = Depends(get_db)
):
    """Get specific message details"""
    message = db.query(ChatMessage).filter(
        ChatMessage.id == message_id
    ).first()
    
    if not message:
        raise HTTPException(status_code=404, detail="Message not found")
    
    return {
        "id": message.id,
        "session_id": message.session_id,
        "role": message.role,
        "content": message.content,
        "timestamp": message.timestamp.isoformat(),
        "provider": message.provider,
        "model_name": message.model_name,
        "tokens_used": message.tokens_used,
        "file_metadata": message.get_file_metadata()
    }


@router.get("/search")
async def search_messages(
    query: str,
    mode: Optional[str] = None,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """Search messages by content"""
    search_query = db.query(ChatMessage).join(ChatSession)
    
    # Filter by content
    search_query = search_query.filter(
        ChatMessage.content.contains(query)
    )
    
    # Filter by mode if specified
    if mode:
        search_query = search_query.filter(ChatSession.mode == mode)
    
    messages = search_query.order_by(
        ChatMessage.timestamp.desc()
    ).limit(limit).all()
    
    return {
        "query": query,
        "results_count": len(messages),
        "messages": [
            {
                "id": m.id,
                "session_id": m.session_id,
                "role": m.role,
                "content": m.content[:200] + "..." if len(m.content) > 200 else m.content,
                "timestamp": m.timestamp.isoformat()
            }
            for m in messages
        ]
    }
