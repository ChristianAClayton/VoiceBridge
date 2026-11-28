
import os
import json
from pathlib import Path

import firebase_admin
from firebase_admin import credentials

# Locate the backend directory.
BASE_DIR = Path(__file__).resolve().parent

# Read Firebase credentials from Render when deployed.
firebase_json = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON")

if firebase_json:
    # Load the service account from the environment variable.
    service_account_info = json.loads(firebase_json)
    credential = credentials.Certificate(service_account_info)
else:
    # Use the local JSON file during development.
    service_account_file = BASE_DIR / "firebase-service-account.json"
    credential = credentials.Certificate(str(service_account_file))

# Initialize Firebase Admin only once.
if not firebase_admin._apps:
    firebase_admin.initialize_app(credential)

print("Firebase Admin initialized successfully!")
