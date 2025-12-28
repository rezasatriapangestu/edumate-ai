"""
EduMate AI - Database Models and Schema
SQLAlchemy ORM Models for SQLite
"""

from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, Boolean, ForeignKey
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import json

# Database setup
DATABASE_URL = "sqlite:///./edumate.db"
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# Models
class Settings(Base):
    """User settings and configuration"""
    __tablename__ = "settings"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False, index=True)
    value = Column(Text, nullable=False)
    description = Column(String(255), nullable=True)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)
    
    def __repr__(self):
        return f"<Settings(key={self.key})>"


class ChatSession(Base):
    """Chat session metadata"""
    __tablename__ = "chat_sessions"
    
    id = Column(Integer, primary_key=True, index=True)
    session_name = Column(String(255), nullable=False)
    mode = Column(String(50), nullable=False)  # general_chat, quiz_generator, etc.
    created_at = Column(DateTime, default=datetime.now)
    updated_at = Column(DateTime, default=datetime.now, onupdate=datetime.now)
    is_active = Column(Boolean, default=True)
    
    # Relationships
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")
    
    def __repr__(self):
        return f"<ChatSession(id={self.id}, name={self.session_name}, mode={self.mode})>"


class ChatMessage(Base):
    """Individual chat messages"""
    __tablename__ = "chat_messages"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("chat_sessions.id"), nullable=False)
    role = Column(String(20), nullable=False)  # user, assistant, system
    content = Column(Text, nullable=False)
    timestamp = Column(DateTime, default=datetime.now)
    
    # File attachment metadata (JSON string)
    file_metadata = Column(Text, nullable=True)  # {filename, path, type, extracted_text}
    
    # AI provider metadata
    provider = Column(String(20), nullable=True)  # ollama, gemini
    model_name = Column(String(100), nullable=True)
    tokens_used = Column(Integer, nullable=True)
    
    # Relationships
    session = relationship("ChatSession", back_populates="messages")
    
    def __repr__(self):
        return f"<ChatMessage(id={self.id}, session_id={self.session_id}, role={self.role})>"
    
    def get_file_metadata(self):
        """Parse file_metadata JSON"""
        if self.file_metadata:
            try:
                return json.loads(self.file_metadata)
            except:
                return None
        return None
    
    def set_file_metadata(self, metadata: dict):
        """Set file_metadata as JSON"""
        if metadata:
            self.file_metadata = json.dumps(metadata)


class AIProviderLog(Base):
    """Log of AI provider usage for analytics"""
    __tablename__ = "ai_provider_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    provider = Column(String(20), nullable=False, index=True)  # ollama, gemini
    model_name = Column(String(100), nullable=False)
    mode = Column(String(50), nullable=False)
    success = Column(Boolean, default=True)
    error_message = Column(Text, nullable=True)
    response_time_ms = Column(Integer, nullable=True)
    tokens_used = Column(Integer, nullable=True)
    timestamp = Column(DateTime, default=datetime.now, index=True)
    
    def __repr__(self):
        return f"<AIProviderLog(provider={self.provider}, model={self.model_name}, success={self.success})>"


# Database helper functions
def init_db():
    """Initialize database - create all tables"""
    Base.metadata.create_all(bind=engine)
    
    # Insert default settings if not exist
    db = SessionLocal()
    try:
        # Check if settings exist
        if db.query(Settings).count() == 0:
            default_settings = [
                Settings(
                    key="ai_provider",
                    value="ollama",
                    description="Default AI provider: ollama or gemini"
                ),
                Settings(
                    key="ollama_model",
                    value="llama2",
                    description="Ollama model name"
                ),
                Settings(
                    key="ollama_url",
                    value="http://localhost:11434",
                    description="Ollama server URL"
                ),
                Settings(
                    key="gemini_api_key",
                    value="",
                    description="Google Gemini API key"
                ),
                Settings(
                    key="gemini_model",
                    value="gemini-pro",
                    description="Gemini model name"
                ),
                Settings(
                    key="auto_switch",
                    value="true",
                    description="Auto-switch to Gemini if Ollama fails"
                )
            ]
            db.add_all(default_settings)
            db.commit()
            print("✅ Default settings created")
    except Exception as e:
        print(f"⚠️ Error initializing default settings: {e}")
        db.rollback()
    finally:
        db.close()


def close_db():
    """Close database connections"""
    engine.dispose()


def get_db():
    """Dependency for FastAPI routes - provides DB session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# Helper functions for settings
def get_setting(db, key: str, default=None):
    """Get a setting value by key"""
    setting = db.query(Settings).filter(Settings.key == key).first()
    if setting:
        # Parse boolean strings
        if setting.value.lower() in ("true", "false"):
            return setting.value.lower() == "true"
        return setting.value
    return default


def set_setting(db, key: str, value: str, description: str = None):
    """Set or update a setting"""
    setting = db.query(Settings).filter(Settings.key == key).first()
    if setting:
        setting.value = str(value)
        if description:
            setting.description = description
        setting.updated_at = datetime.now()
    else:
        setting = Settings(key=key, value=str(value), description=description)
        db.add(setting)
    db.commit()
    return setting
