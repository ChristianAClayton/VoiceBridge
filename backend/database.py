
# VoiceBridge Database Connection

import os
from dotenv import load_dotenv
from pymongo import MongoClient

# Load environment variables from the .env file
load_dotenv()

# Get MongoDB connection information
MONGODB_URI = os.getenv("MONGODB_URI")
DATABASE_NAME = os.getenv("DATABASE_NAME", "VoiceBridge")

# Create the MongoDB client
client = MongoClient(
    MONGODB_URI,
    serverSelectionTimeoutMS=5000
)

# Select the VoiceBridge database
database = client[DATABASE_NAME]

# Test the database connection
def test_connection():
    try:
        client.admin.command("ping")
        print("Successfully connected to MongoDB Atlas!")
        return True
    except Exception as error:
        print("MongoDB connection failed:", error)
        return False
