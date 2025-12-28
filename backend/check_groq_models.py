from groq import Groq
from models.db import SessionLocal, get_setting

# Initialize DB session to get key
db = SessionLocal()
api_key = get_setting(db, "groq_api_key", "")
db.close()

if not api_key:
    with open("groq_models_list.txt", "w") as f:
        f.write("Error: No Groq API Key found")
    exit(1)

try:
    client = Groq(api_key=api_key)
    models = client.models.list()
    
    with open("groq_models_list.txt", "w") as f:
        f.write("Available Groq Models:\n")
        for m in models.data:
            f.write(f"- {m.id}\n")

except Exception as e:
    with open("groq_models_list.txt", "w") as f:
        f.write(f"Error listing models: {e}")
