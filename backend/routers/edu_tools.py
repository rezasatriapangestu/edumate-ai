"""
EduMate AI - EduMate Tools Router
API endpoints for AI-powered educational tools
"""

from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import os
import uuid
from datetime import datetime

from models.db import get_db, ChatSession, ChatMessage
from services.ai_handler import AIHandler
from services.file_processor import process_file, validate_file_upload, get_file_metadata


router = APIRouter()


# Request/Response Models
class ChatRequest(BaseModel):
    message: str
    mode: str = "general_chat"
    session_id: Optional[int] = None
    include_history: bool = True


class ChatResponse(BaseModel):
    success: bool
    response: Optional[str] = None
    error: Optional[str] = None
    metadata: dict
    session_id: int
    message_id: int


@router.post("/chat", response_model=ChatResponse)
async def chat_with_ai(
    request: ChatRequest,
    db: Session = Depends(get_db)
):
    """
    Main chat endpoint - handles all EduMate tool modes
    
    Modes:
    - general_chat: General conversation
    - quiz_generator: Generate quizzes from material
    - paraphraser: Academic paraphrasing
    - summarizer: Summarize academic papers
    - explainer: Explain complex concepts
    """
    try:
        # Get or create chat session
        if request.session_id:
            session = db.query(ChatSession).filter(
                ChatSession.id == request.session_id
            ).first()
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
            # Update session mode if changed
            session.mode = request.mode
            session.updated_at = datetime.now()
        else:
            # Create new session
            session = ChatSession(
                session_name=f"{request.mode}_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
                mode=request.mode
            )
            db.add(session)
            db.flush()  # Get session ID
        
        # Get conversation history if requested
        conversation_history = []
        if request.include_history and request.session_id:
            history_msgs = db.query(ChatMessage).filter(
                ChatMessage.session_id == session.id
            ).order_by(ChatMessage.timestamp).limit(10).all()
            
            conversation_history = [
                {"role": msg.role, "content": msg.content}
                for msg in history_msgs
            ]
        
        # Save user message
        user_msg = ChatMessage(
            session_id=session.id,
            role="user",
            content=request.message
        )
        db.add(user_msg)
        
        # Generate AI response
        ai_handler = AIHandler(db)
        success, response_text, metadata = ai_handler.generate_response(
            user_message=request.message,
            mode=request.mode,
            conversation_history=conversation_history
        )
        
        if not success:
            db.rollback()
            return ChatResponse(
                success=False,
                error=metadata.get("error", "AI generation failed"),
                metadata=metadata,
                session_id=session.id,
                message_id=0
            )
        
        # Save assistant response
        assistant_msg = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=response_text,
            provider=metadata.get("provider"),
            model_name=metadata.get("model"),
            tokens_used=metadata.get("tokens_used")
        )
        db.add(assistant_msg)
        db.commit()
        
        return ChatResponse(
            success=True,
            response=response_text,
            metadata=metadata,
            session_id=session.id,
            message_id=assistant_msg.id
        )
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")


@router.post("/chat/stream")
async def chat_with_ai_stream(
    request: ChatRequest,
    db: Session = Depends(get_db)
):
    """
    STREAMING chat endpoint - returns Server-Sent Events
    
    Real-time streaming reduces Time to First Token dramatically.
    Frontend receives data chunk by chunk as AI generates it.
    
    Modes:
    - general_chat: General conversation
    - quiz_generator: Generate quizzes from material
    - paraphraser: Academic paraphrasing
    - summarizer: Summarize academic papers
    - explainer: Explain complex concepts
    """
    try:
        # Get or create chat session
        if request.session_id:
            session = db.query(ChatSession).filter(
                ChatSession.id == request.session_id
            ).first()
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
            # Update session mode if changed
            session.mode = request.mode
            session.updated_at = datetime.now()
        else:
            # Create new session
            session = ChatSession(
                session_name=f"{request.mode}_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
                mode=request.mode
            )
            db.add(session)
            db.flush()  # Get session ID
        
        # Get conversation history if requested
        conversation_history = []
        if request.include_history and request.session_id:
            history_msgs = db.query(ChatMessage).filter(
                ChatMessage.session_id == session.id
            ).order_by(ChatMessage.timestamp).limit(10).all()
            
            conversation_history = [
                {"role": msg.role, "content": msg.content}
                for msg in history_msgs
            ]
        
        # Save user message
        user_msg = ChatMessage(
            session_id=session.id,
            role="user",
            content=request.message
        )
        db.add(user_msg)
        db.commit()
        
        # Stream generator function
        def generate_stream():
            """Generator that yields SSE-formatted streaming data"""
            full_response = ""
            ai_handler = AIHandler(db)
            
            try:
                # Get streaming response
                for chunk_json in ai_handler.generate_response_stream(
                    user_message=request.message,
                    mode=request.mode,
                    conversation_history=conversation_history,
                    session_id=session.id  # Pass session_id for streaming response
                ):
                    # Parse chunk
                    import json
                    chunk_data = json.loads(chunk_json)
                    
                    # Accumulate response
                    if "content" in chunk_data:
                        full_response += chunk_data["content"]
                    
                    # Send chunk as Server-Sent Event
                    yield f"data: {chunk_json}\n\n"
                    
                    # If done, save to database
                    if chunk_data.get("done"):
                        # Save assistant response
                        assistant_msg = ChatMessage(
                            session_id=session.id,
                            role="assistant",
                            content=full_response,
                            provider=chunk_data.get("provider"),
                            model_name=chunk_data.get("model")
                        )
                        db.add(assistant_msg)
                        db.commit()
                        
                        # Send final metadata
                        yield f"data: {json.dumps({'session_id': session.id, 'message_id': assistant_msg.id})}\n\n"
                
            except Exception as e:
                error_data = json.dumps({"error": str(e), "done": True})
                yield f"data: {error_data}\n\n"
                db.rollback()
        
        # Return StreamingResponse
        return StreamingResponse(
            generate_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no"  # Disable nginx buffering
            }
        )
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")



@router.post("/chat-with-file")
async def chat_with_file(
    message: str = Form(...),
    mode: str = Form("general_chat"),
    session_id: Optional[int] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db)
):
    """
    Chat with file attachment (multimodal)
    Extracts text from image/PDF and combines with user message
    """
    try:
        # Validate file
        is_valid, error = validate_file_upload(file.filename)
        if not is_valid:
            raise HTTPException(status_code=400, detail=error)
        
        # Save uploaded file
        upload_dir = "uploads"
        os.makedirs(upload_dir, exist_ok=True)
        
        file_id = str(uuid.uuid4())
        file_extension = os.path.splitext(file.filename)[1]
        save_path = os.path.join(upload_dir, f"{file_id}{file_extension}")
        
        # Write file
        with open(save_path, "wb") as f:
            content = await file.read()
            f.write(content)
        
        # Determine file type
        file_ext = os.path.splitext(file.filename)[1].lower()
        is_image = file_ext in ['.jpg', '.jpeg', '.png', '.bmp', '.webp']
        
        extracted_text = ""
        images = None
        
        if is_image:
            # Process as Image Vision
            import base64
            with open(save_path, "rb") as image_file:
                encoded_string = base64.b64encode(image_file.read()).decode('utf-8')
            images = [encoded_string]
            
            # For vision, we don't necessarily need extracted text, 
            # and we definitely don't need the filename tag that duplicates the badge
            combined_message = message
            
            # Get basic metadata
            file_meta = get_file_metadata(save_path)
            file_meta["filename"] = file.filename  # Restore original filename
            file_meta["type"] = "image_vision"
            
        else:
            # Not an image (PDF, Text, etc.) - Use File Processor (OCR/Text Extraction)
            success, extracted_text, error = process_file(save_path)
            
            if not success:
                os.remove(save_path)  # Clean up
                raise HTTPException(
                    status_code=400,
                    detail=f"File processing failed: {error}"
                )
            
            # Get file metadata
            file_meta = get_file_metadata(save_path)
            file_meta["filename"] = file.filename  # Restore original filename
            file_meta["extracted_text_length"] = len(extracted_text)
            
            # Combine user message with extracted text
            # We omit the [Attached File] tag since the UI badge handles identification
            combined_message = f"""{message}

[[EXTRACTED_CONTENT_START]]
{extracted_text}
[[EXTRACTED_CONTENT_END]]"""
        
        # Get or create session
        if session_id:
            session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
            if not session:
                raise HTTPException(status_code=404, detail="Session not found")
            session.mode = mode
            session.updated_at = datetime.now()
        else:
            session = ChatSession(
                session_name=f"{mode}_with_file_{datetime.now().strftime('%Y%m%d_%H%M%S')}",
                mode=mode
            )
            db.add(session)
            db.flush()
        
        # Save user message with file metadata
        user_msg = ChatMessage(
            session_id=session.id,
            role="user",
            content=combined_message
        )
        user_msg.set_file_metadata(file_meta)
        db.add(user_msg)
        
        # Generate AI response
        ai_handler = AIHandler(db)
        success, response_text, metadata = ai_handler.generate_response(
            user_message=combined_message,
            mode=mode,
            images=images
        )
        
        if not success:
            db.rollback()
            return {
                "success": False,
                "error": metadata.get("error", "AI generation failed"),
                "metadata": metadata,
                "session_id": session.id
            }
        
        # Save assistant response
        assistant_msg = ChatMessage(
            session_id=session.id,
            role="assistant",
            content=response_text,
            provider=metadata.get("provider"),
            model_name=metadata.get("model")
        )
        db.add(assistant_msg)
        db.commit()
        
        return {
            "success": True,
            "response": response_text,
            "metadata": metadata,
            "session_id": session.id,
            "message_id": assistant_msg.id,
            "file_info": file_meta
        }
    
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Server error: {str(e)}")


@router.get("/modes")
async def get_available_modes():
    """Get all available EduMate tool modes"""
    from core.prompts import get_available_modes
    return get_available_modes()


@router.get("/status")
async def get_ai_status(db: Session = Depends(get_db)):
    """Check AI providers availability"""
    ai_handler = AIHandler(db)
    availability = ai_handler.check_availability()
    
    return {
        "providers": availability,
        "primary_provider": ai_handler.provider,
        "auto_switch_enabled": ai_handler.auto_switch
    }
