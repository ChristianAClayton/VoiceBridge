# VoiceBridge Database Connection

import os
from pathlib import Path
from dotenv import load_dotenv
from pymongo import MongoClient

# Locate the .env file in the backend directory
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

# Get MongoDB connection information
MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "VoiceBridge")

if not MONGODB_URI:
    raise ValueError("MONGODB_URI was not found in the backend .env file.")

# Create MongoDB client
client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=5000
)

database = client[DATABASE_NAME]

# Test database connection
def test_connection():
    try:
        client.admin.command("ping")
        print("Successfully connected to MongoDB Atlas!")
        return True
    except Exception as error:
        print("MongoDB connection failed:", error)
        return False