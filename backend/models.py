
# VoiceBridge Database Models

from datetime import datetime, timezone

# Create a student or administrator account
def create_user(uid, name, email, role="student"):
    return {
        "uid": uid,
        "name": name,
        "email": email,
        "role": role,
        "created_at": datetime.now(timezone.utc)
    }


# Create a campus proposal
def create_proposal(title, description, category, creator_id):
    return {
        "title": title,
        "description": description,
        "category": category,
        "status": "open",
        "creator_id": creator_id,
        "created_at": datetime.now(timezone.utc)
    }


# Create a student vote
def create_vote(user_id, proposal_id, vote):
    return {
        "user_id": user_id,
        "proposal_id": proposal_id,
        "vote": vote,
        "created_at": datetime.now(timezone.utc)
    }


# Create a student comment
def create_comment(user_id, proposal_id, comment):
    return {
        "user_id": user_id,
        "proposal_id": proposal_id,
        "comment": comment,
        "created_at": datetime.now(timezone.utc)
    }
