import firebase_admin
from firebase_admin import credentials
from pathlib import Path

# Locate the backend folder.
BASE_DIR = Path(__file__).resolve().parent

# Locate the Firebase service account file.
SERVICE_ACCOUNT_FILE = BASE_DIR / "firebase-service-account.json"

# Initialize Firebase Admin.
if not firebase_admin._apps:
    credential = credentials.Certificate(str(SERVICE_ACCOUNT_FILE))
    firebase_admin.initialize_app(credential)

print("Firebase Admin initialized successfully!")