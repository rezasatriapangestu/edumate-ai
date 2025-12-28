from models.db import SessionLocal, set_setting

# Initialize DB session
db = SessionLocal()

try:
    # Update the API key
    api_key = "AlzaSyABT7_i533uZxdwKh8Pw5QGSvTsG3f5U-M"
    set_setting(db, "gemini_api_key", api_key, "Google Gemini API key")
    print(f"✅ Successfully updated Gemini API key: {api_key[:10]}...")
except Exception as e:
    print(f"❌ Failed to update key: {e}")
finally:
    db.close()
