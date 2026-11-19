
# VoiceBridge Database Initialization

from database import database

# Create database collections
collections = ["users", "proposals", "votes", "comments"]

for collection in collections:
    if collection not in database.list_collection_names():
        database.create_collection(collection)
        print(f"Created collection: {collection}")
    else:
        print(f"Collection already exists: {collection}")

# Prevent students from voting more than once
# on the same proposal.
database.votes.create_index(
    [("user_id", 1), ("proposal_id", 1)],
    unique=True
)

print("VoiceBridge database initialization complete!")
