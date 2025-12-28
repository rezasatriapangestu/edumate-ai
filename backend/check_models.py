import google.generativeai as genai
from models.db import SessionLocal, get_setting

# Initialize DB session to get key
db = SessionLocal()
api_key = get_setting(db, "gemini_api_key", "")
db.close()

if not api_key:
    with open("models_list.txt", "w") as f:
        f.write("Error: No API key in DB")
    exit(1)

try:
    genai.configure(api_key=api_key)
    
    with open("models_list.txt", "w") as f:
        f.write("Available Models:\n")
        for m in genai.list_models():
            if 'generateContent' in m.supported_generation_methods:
                f.write(f"{m.name}\n")
        f.write("\nDone.")

except Exception as e:
    with open("models_list.txt", "w") as f:
        f.write(f"Error listing models: {e}")
