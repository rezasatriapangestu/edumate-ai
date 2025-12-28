"""
EduMate AI - AI Handler Service with Streaming Support
Hybrid AI Orchestrator (Ollama Local + Gemini Cloud)
"""

import time
import logging
import json
from typing import Optional, Dict, Any, Tuple, Generator, AsyncGenerator
from datetime import datetime

# AI Libraries
try:
    import ollama
    OLLAMA_AVAILABLE = True
except ImportError:
    OLLAMA_AVAILABLE = False
    logging.warning("Ollama library not installed. Local AI will be disabled.")

try:
    import google.generativeai as genai
    GENAI_AVAILABLE = True
except ImportError:
    GENAI_AVAILABLE = False
    logging.warning("Google GenerativeAI library not installed. Cloud AI will be disabled.")

try:
    from groq import Groq
    GROQ_AVAILABLE = True
except ImportError:
    GROQ_AVAILABLE = False
    logging.warning("Groq library not installed. Groq Cloud AI will be disabled.")

from core.prompts import get_system_prompt
from models.db import get_setting, AIProviderLog


class AIHandler:
    """
    Hybrid AI Handler - manages both Ollama and Gemini
    Automatically switches between providers based on availability
    """
    
    def __init__(self, db_session):
        """
        Initialize AI Handler
        
        Args:
            db_session: SQLAlchemy database session
        """
        self.db = db_session
        self.gemini_configured = False
        self.groq_configured = False
        self.groq_client = None
        
        # Load settings from database
        self.load_settings()
    
    def load_settings(self):
        """Load AI configuration from database"""
        self.provider = get_setting(self.db, "ai_provider", "ollama")
        self.ollama_model = get_setting(self.db, "ollama_model", "llama2")
        self.ollama_url = get_setting(self.db, "ollama_url", "http://localhost:11434")
        self.gemini_api_key = get_setting(self.db, "gemini_api_key", "")
        self.gemini_model = get_setting(self.db, "gemini_model", "gemini-2.0-flash-exp")
        self.auto_switch = get_setting(self.db, "auto_switch", True)

        # Configure Gemini if API key is available
        if GENAI_AVAILABLE and self.gemini_api_key:
            try:
                # MIGRATION FIX: Check for constrained models and update to 'gemini-2.0-flash-exp' (Experimental often has open/separate quotas)
                if self.gemini_model in ["gemini-pro", "gemini-1.5-flash", "gemini-2.0-flash", "gemini-2.0-flash-lite"]:
                    logging.info(f"🔄 Migrating constrained model '{self.gemini_model}' to 'gemini-2.0-flash-exp'")
                    from models.db import set_setting
                    self.gemini_model = "gemini-2.0-flash-exp"
                    set_setting(self.db, "gemini_model", "gemini-2.0-flash-exp", "Updated to Experimental model for better access")
                
                genai.configure(api_key=self.gemini_api_key)
                self.gemini_configured = True
                logging.info(f"✅ Gemini API configured with model: {self.gemini_model}")
            except Exception as e:
                logging.error(f"❌ Gemini configuration failed: {e}")
                self.gemini_configured = False
        
        # Configure Groq if API key is available
        self.groq_api_key = get_setting(self.db, "groq_api_key", "")
        self.groq_model = get_setting(self.db, "groq_model", "llama3-70b-8192")
        
        if GROQ_AVAILABLE and self.groq_api_key:
            try:
                self.groq_client = Groq(api_key=self.groq_api_key)
                self.groq_configured = True
                logging.info(f"✅ Groq API configured with model: {self.groq_model}")
            except Exception as e:
                logging.error(f"❌ Groq configuration failed: {e}")
                self.groq_configured = False
    
    def generate_response(
        self,
        user_message: str,
        mode: str = "general_chat",
        conversation_history: list = None,
        images: list = None
    ) -> Tuple[bool, Optional[str], Dict[str, Any]]:
        """
        Generate AI response using hybrid approach (BLOCKING)
        
        Args:
            user_message: User's input message
            mode: EduMate tool mode (general_chat, quiz_generator, etc.)
            conversation_history: List of previous messages for context
        
        Returns:
            Tuple of (success, response_text, metadata)
        """
        # Get system prompt for mode
        try:
            system_prompt = get_system_prompt(mode)
        except ValueError as e:
            return False, None, {"error": str(e)}
        
        # Build conversation context
        messages = self._build_messages(system_prompt, user_message, conversation_history)
        
        # Try primary provider
        # Try primary provider
        if self.provider == "ollama":
            success, response, metadata = self._generate_ollama(messages, images)
            if not success and self.auto_switch and self.gemini_configured:
                logging.warning("⚠️ Ollama failed, switching to Gemini...")
                success, response, metadata = self._generate_gemini(messages, images)
        elif self.provider == "groq":
            success, response, metadata = self._generate_groq(messages)
            if not success and self.auto_switch:
                if self.gemini_configured:
                    logging.warning("⚠️ Groq failed, switching to Gemini...")
                    success, response, metadata = self._generate_gemini(messages, images)
                elif OLLAMA_AVAILABLE:
                    logging.warning("⚠️ Groq failed, switching to Ollama...")
                    success, response, metadata = self._generate_ollama(messages, images)
        else:  # gemini (default)
            success, response, metadata = self._generate_gemini(messages, images)
            if not success and self.auto_switch and OLLAMA_AVAILABLE:
                logging.warning("⚠️ Gemini failed, switching to Ollama...")
                success, response, metadata = self._generate_ollama(messages, images)
        
        return success, response, metadata
    
    def generate_response_stream(
        self,
        user_message: str,
        mode: str = "general_chat",
        conversation_history: list = None,
        session_id: int = None,
        images: list = None
    ) -> Generator[str, None, None]:
        """
        Generate AI response as a STREAM (yields chunks)
        
        Args:
            user_message: User's input message
            mode: EduMate tool mode
            conversation_history: List of previous messages
            session_id: Current session ID to include in response
        
        Yields:
            JSON strings containing streaming chunks
        """
        # Get system prompt for mode
        try:
            system_prompt = get_system_prompt(mode)
        except ValueError as e:
            yield json.dumps({"error": str(e), "done": True}) + "\n"
            return
        
        # Build conversation context
        messages = self._build_messages(system_prompt, user_message, conversation_history)
        
        # Try primary provider with streaming
        if self.provider == "ollama":
            yield from self._generate_ollama_stream(messages, session_id, images)
        elif self.provider == "gemini":
            try:
                # Attempt Gemini stream
                yield from self._generate_gemini_stream(messages, session_id, images)
            except Exception as e:
                # If Gemini fails and auto_switch is enabled, fallback to Ollama
                if self.auto_switch and OLLAMA_AVAILABLE:
                    logging.warning(f"⚠️ Gemini streaming failed ({e}), switching to Ollama...")
                    yield from self._generate_ollama_stream(messages, session_id, images)
                else:
                    # Re-raise or yield error if no fallback
                    yield json.dumps({"error": str(e), "done": True}) + "\n"
        elif self.provider == "groq":
            try:
                yield from self._generate_groq_stream(messages, session_id)
            except Exception as e:
                if self.auto_switch:
                    if self.gemini_configured:
                        yield from self._generate_gemini_stream(messages, session_id, images)
                    elif OLLAMA_AVAILABLE:
                        yield from self._generate_ollama_stream(messages, session_id, images)
                else:
                    yield json.dumps({"error": str(e), "done": True}) + "\n"
        else:
            yield json.dumps({"error": "No provider configured", "done": True}) + "\n"
    
    def _build_messages(
        self,
        system_prompt: str,
        user_message: str,
        conversation_history: list = None
    ) -> list:
        """Build message array for AI"""
        messages = [{"role": "system", "content": system_prompt}]
        
        # Add conversation history if available
        if conversation_history:
            for msg in conversation_history[-5:]:  # Limit to last 5 messages for speed
                messages.append({
                    "role": msg.get("role", "user"),
                    "content": msg.get("content", "")
                })
        
        # Add current user message
        messages.append({"role": "user", "content": user_message})
        
        return messages

    
    def _generate_ollama(self, messages: list, images: list = None) -> Tuple[bool, Optional[str], Dict[str, Any]]:
        """
        Generate response using Ollama (Local) - BLOCKING
        
        Args:
            messages: Conversation messages
        
        Returns:
            Tuple of (success, response, metadata)
        """
        if not OLLAMA_AVAILABLE:
            return False, None, {"error": "Ollama library not available"}
        
        start_time = time.time()
        metadata = {"provider": "ollama", "model": self.ollama_model}
        
        try:
            # Call Ollama API
            # If images provided, attach to the LAST message (user's message)
            if images:
                messages[-1]['images'] = images

            response = ollama.chat(
                model=self.ollama_model,
                messages=messages,
                options={"num_ctx": 4096}  # Limit context for speed on low-end devices
            )
            
            response_time = int((time.time() - start_time) * 1000)
            response_text = response['message']['content']
            
            # Extract metadata
            metadata.update({
                "response_time_ms": response_time,
                "success": True
            })
            
            # Log to database
            self._log_usage("ollama", self.ollama_model, True, response_time)
            
            logging.info(f"✅ Ollama response generated in {response_time}ms")
            return True, response_text, metadata
        
        except Exception as e:
            response_time = int((time.time() - start_time) * 1000)
            error_msg = str(e)
            
            metadata.update({
                "success": False,
                "error": error_msg,
                "response_time_ms": response_time
            })
            
            # Log failure
            self._log_usage("ollama", self.ollama_model, False, response_time, error_msg)
            
            logging.error(f"❌ Ollama error: {error_msg}")
            return False, None, metadata
    
    def _generate_ollama_stream(self, messages: list, session_id: int = None, images: list = None) -> Generator[str, None, None]:
        """
        Generate response using Ollama with STREAMING
        
        Args:
            messages: Conversation messages
            session_id: Current session ID to include in response
        
        Yields:
            JSON strings with streaming data
        """
        if not OLLAMA_AVAILABLE:
            yield json.dumps({"error": "Ollama library not available", "done": True}) + "\n"
            return
        
        start_time = time.time()
        full_response = ""
        
        try:
            # Call Ollama API with streaming enabled
            # If images provided, attach to the LAST message
            if images:
                messages[-1]['images'] = images

            stream = ollama.chat(
                model=self.ollama_model,
                messages=messages,
                stream=True,  # 🔥 Enable streaming
                options={"num_ctx": 4096}  # Limit context for speed
            )
            
            # Stream each chunk
            for chunk in stream:
                content = chunk['message']['content']
                full_response += content
                
                # Send chunk to client with session_id
                yield json.dumps({
                    "content": content,
                    "done": False,
                    "provider": "ollama",
                    "session_id": session_id  # Include session_id in every chunk
                }) + "\n"
            
            # Send completion signal
            response_time = int((time.time() - start_time) * 1000)
            
            yield json.dumps({
                "done": True,
                "provider": "ollama",
                "model": self.ollama_model,
                "response_time_ms": response_time,
                "full_response": full_response,
                "session_id": session_id  # Include session_id in done signal
            }) + "\n"
            
            # Log usage
            self._log_usage("ollama", self.ollama_model, True, response_time)
            
        except Exception as e:
            logging.error(f"❌ Ollama streaming error: {e}")
            yield json.dumps({
                "error": str(e),
                "done": True,
                "provider": "ollama"
            }) + "\n"
    
    def _generate_gemini(self, messages: list, images: list = None) -> Tuple[bool, Optional[str], Dict[str, Any]]:
        """
        Generate response using Google Gemini (Cloud) - BLOCKING
        
        Args:
            messages: Conversation messages
        
        Returns:
            Tuple of (success, response, metadata)
        """
        if not GENAI_AVAILABLE:
            return False, None, {"error": "Google GenerativeAI library not available"}
        
        if not self.gemini_configured:
            return False, None, {"error": "Gemini API key not configured"}
        
        start_time = time.time()
        metadata = {"provider": "gemini", "model": self.gemini_model}
        
        try:
            # Initialize Gemini model
            # For vision, we might need 'gemini-pro-vision' but 'gemini-1.5-flash' handles both.
            # Assuming the configured model supports vision if images are present.
            model = genai.GenerativeModel(self.gemini_model)
            
            content_parts = []
            
            # Add images for Gemini (requires Pillow Image objects or similar, usually)
            # Standard generic handling for now:
            # We assume images list contains base64 strings or paths.
            # Gemini Python SDK usually expects Pilot.Image or raw data.
            # Since we focused on Ollama, we'll keep Gemini basic or just pass text if no specific vision handling logic is added here yet.
            # BUT, to be safe and simple, let's just stick to text for Gemini unless we strictly implement its vision format.
            # For this task, user emphasized OLLAMA VISION.
            
            # Convert messages to Gemini format
            full_prompt = "\n\n".join([msg["content"] for msg in messages])
            
            # Generate response
            response = model.generate_content(full_prompt)
            
            response_time = int((time.time() - start_time) * 1000)
            response_text = response.text
            
            # Extract metadata
            metadata.update({
                "response_time_ms": response_time,
                "success": True
            })
            
            # Log to database
            self._log_usage("gemini", self.gemini_model, True, response_time)
            
            logging.info(f"✅ Gemini response generated in {response_time}ms")
            return True, response_text, metadata
        
        except Exception as e:
            response_time = int((time.time() - start_time) * 1000)
            error_msg = str(e)
            
            metadata.update({
                "success": False,
                "error": error_msg,
                "response_time_ms": response_time
            })
            
            # Log failure
            self._log_usage("gemini", self.gemini_model, False, response_time, error_msg)
            
            logging.error(f"❌ Gemini error: {error_msg}")
            return False, None, metadata
    
    def _generate_gemini_stream(self, messages: list, session_id: int = None, images: list = None) -> Generator[str, None, None]:
        """
        Generate response using Gemini with STREAMING
        
        Args:
            messages: Conversation messages
            session_id: Current session ID to include in response
        
        Yields:
            JSON strings with streaming data
        """
        if not GENAI_AVAILABLE:
            yield json.dumps({"error": "Gemini library not available", "done": True}) + "\n"
            return
        
        if not self.gemini_configured:
            yield json.dumps({"error": "Gemini API key not configured", "done": True}) + "\n"
            return
        
        start_time = time.time()
        full_response = ""
        
        try:
            # Initialize Gemini model
            model = genai.GenerativeModel(self.gemini_model)
            
            # Convert messages to Gemini format
            full_prompt = "\n\n".join([msg["content"] for msg in messages])
            
            # Generate with streaming
            response = model.generate_content(full_prompt, stream=True)
            
            # Stream each chunk
            for chunk in response:
                if chunk.text:
                    full_response += chunk.text
                    
                    yield json.dumps({
                        "content": chunk.text,
                        "done": False,
                        "provider": "gemini",
                        "session_id": session_id  # Include session_id in every chunk
                    }) + "\n"
            
            # Send completion signal
            response_time = int((time.time() - start_time) * 1000)
            
            yield json.dumps({
                "done": True,
                "provider": "gemini",
                "model": self.gemini_model,
                "response_time_ms": response_time,
                "full_response": full_response,
                "session_id": session_id  # Include session_id in done signal
            }) + "\n"
            
            # Log usage
            self._log_usage("gemini", self.gemini_model, True, response_time)
            
        except Exception as e:
            logging.error(f"❌ Gemini streaming error: {e}")
            # Reraise exception to trigger fallback in generate_response_stream
            raise e

    def _generate_groq(self, messages: list) -> Tuple[bool, Optional[str], Dict[str, Any]]:
        """Generate response using Groq (Cloud) - BLOCKING"""
        if not GROQ_AVAILABLE or not self.groq_configured:
            return False, None, {"error": "Groq not available or configured"}

        start_time = time.time()
        metadata = {"provider": "groq", "model": self.groq_model}

        try:
            # Map messages to Groq format (compatible with OpenAI)
            # System prompt is usually handled as a message, which _build_messages does.
            
            chat_completion = self.groq_client.chat.completions.create(
                messages=messages,
                model=self.groq_model,
            )

            response_time = int((time.time() - start_time) * 1000)
            response_text = chat_completion.choices[0].message.content

            metadata.update({
                "response_time_ms": response_time,
                "success": True
            })
            self._log_usage("groq", self.groq_model, True, response_time)
            logging.info(f"✅ Groq response generated in {response_time}ms")
            return True, response_text, metadata

        except Exception as e:
            response_time = int((time.time() - start_time) * 1000)
            error_msg = str(e)
            metadata.update({"success": False, "error": error_msg, "response_time_ms": response_time})
            self._log_usage("groq", self.groq_model, False, response_time, error_msg)
            logging.error(f"❌ Groq error: {error_msg}")
            return False, None, metadata

    def _generate_groq_stream(self, messages: list, session_id: int = None) -> Generator[str, None, None]:
        """Generate response using Groq with STREAMING"""
        if not GROQ_AVAILABLE or not self.groq_configured:
            yield json.dumps({"error": "Groq not available", "done": True}) + "\n"
            return

        start_time = time.time()
        full_response = ""

        try:
            stream = self.groq_client.chat.completions.create(
                messages=messages,
                model=self.groq_model,
                stream=True,
            )

            for chunk in stream:
                content = chunk.choices[0].delta.content
                if content:
                    full_response += content
                    yield json.dumps({
                        "content": content,
                        "done": False,
                        "provider": "groq",
                        "session_id": session_id
                    }) + "\n"

            response_time = int((time.time() - start_time) * 1000)
            yield json.dumps({
                "done": True,
                "provider": "groq",
                "model": self.groq_model,
                "response_time_ms": response_time,
                "full_response": full_response,
                "session_id": session_id
            }) + "\n"
            self._log_usage("groq", self.groq_model, True, response_time)

        except Exception as e:
            logging.error(f"❌ Groq streaming error: {e}")
            raise e
    
    def _log_usage(
        self,
        provider: str,
        model: str,
        success: bool,
        response_time_ms: int,
        error_message: str = None
    ):
        """Log AI provider usage to database"""
        try:
            log = AIProviderLog(
                provider=provider,
                model_name=model,
                mode="",  # Will be set by caller
                success=success,
                response_time_ms=response_time_ms,
                error_message=error_message,
                timestamp=datetime.now()
            )
            self.db.add(log)
            self.db.commit()
        except Exception as e:
            logging.error(f"Failed to log AI usage: {e}")
            self.db.rollback()
    
    def check_availability(self) -> Dict[str, bool]:
        """
        Check availability of AI providers
        
        Returns:
            Dictionary with provider availability status
        """
        status = {
            "ollama": False,
            "gemini": False,
            "groq": False
        }
        
        # Check Ollama
        if OLLAMA_AVAILABLE:
            try:
                ollama.list()  # Simple test call
                status["ollama"] = True
            except:
                pass
        
        # Check Gemini
        if self.gemini_configured:
            status["gemini"] = True

        # Check Groq
        if self.groq_configured:
            status["groq"] = True
        
        return status
