
# ==================================================
# VoiceBridge - Main Backend Application
# Connecting Students and Administration
# ==================================================

from fastapi import FastAPI, HTTPException, Depends
from pydantic import BaseModel
from typing import Literal
from datetime import datetime, timezone
from bson import ObjectId
from pymongo.errors import DuplicateKeyError
from database import database
from auth import verify_firebase_token, verify_admin
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI()


app = FastAPI(
    title="VoiceBridge API",
    description="Connecting Students and Administration",
    version="1.0.0"
)

# Configure CORS to allow the frontend to communicate with the backend.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8081",
        "http://127.0.0.1:8081",
        "http://localhost:8082",
        "http://127.0.0.1:8082",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)



# Define the information needed to create a proposal.
class ProposalRequest(BaseModel):
    title: str
    description: str
    category: str

class ProposalUpdateRequest(BaseModel):
    title: str
    description: str
    category: str


# Define the information needed to register a user.
class RegisterRequest(BaseModel):
    name: str


# Define the information needed to submit a vote.
class VoteRequest(BaseModel):
    vote: Literal["support", "oppose"]


# Define the information needed to update proposal status.
class StatusRequest(BaseModel):
    status: Literal["open", "closed", "approved", "rejected"]


# Define the information needed to submit a comment.
class CommentRequest(BaseModel):
    comment: str


# Home endpoint.
@app.get("/")
def home():
    return {
        "message": "Welcome to VoiceBridge!",
        "status": "Backend is running"
    }


# Check whether the backend is running.
@app.get("/health")
def health_check():
    return {"status": "healthy"}


# Return information about the authenticated Firebase user.
@app.get("/auth/me")
def get_current_user(
    user: dict = Depends(verify_firebase_token)
):
    return {
        "message": "Authentication successful!",
        "uid": user["uid"],
        "email": user.get("email")
    }


# Register a new user in MongoDB.
@app.post("/auth/register")
def register_user(
    request: RegisterRequest,
    user: dict = Depends(verify_firebase_token)
):
    existing_user = database.users.find_one({"uid": user["uid"]})

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="User profile already exists"
        )

    new_user = {
        "uid": user["uid"],
        "name": request.name,
        "email": user.get("email"),
        "role": "student",
        "created_at": datetime.now(timezone.utc)
    }

    database.users.insert_one(new_user)

    return {
        "message": "User registered successfully",
        "uid": user["uid"],
        "role": "student"
    }


# Retrieve the authenticated user's MongoDB profile.
@app.get("/users/me")
def get_user_profile(
    user: dict = Depends(verify_firebase_token)
):
    profile = database.users.find_one(
        {"uid": user["uid"]},
        {"_id": 0}
    )

    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="User profile not found. Please register first."
        )

    return profile

# Retrieve all registered users (admin only).
@app.get("/users")
def get_all_users(
    admin: dict = Depends(verify_admin)
):
    users = list(
        database.users.find(
            {},
            {
                "_id": 0,
                "uid": 1,
                "name": 1,
                "email": 1,
                "role": 1
            }
        ).sort("name", 1)
    )

    return {
        "count": len(users),
        "users": users
    }

# Create a proposal using the authenticated user's Firebase UID.
@app.post("/proposals")
def create_proposal(
    request: ProposalRequest,
    user: dict = Depends(verify_firebase_token)
):
    proposal = {
        "title": request.title,
        "description": request.description,
        "category": request.category,
        "creator_id": user["uid"],
        "status": "open",
        "created_at": datetime.now(timezone.utc)
    }

    result = database.proposals.insert_one(proposal)

    return {
        "message": "Proposal created successfully",
        "proposal_id": str(result.inserted_id)
    }


# Retrieve all proposals.
@app.get("/proposals")
def get_proposals():
    proposals = list(database.proposals.find())

    for proposal in proposals:
        proposal["_id"] = str(proposal["_id"])

    return proposals


# Retrieve one proposal using its ID.
@app.get("/proposals/{proposal_id}")
def get_proposal(proposal_id: str):

    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    proposal = database.proposals.find_one(
        {"_id": ObjectId(proposal_id)}
    )

    if proposal is None:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

    proposal["_id"] = str(proposal["_id"])

    return proposal

# Update an existing proposal.
@app.put("/proposals/{proposal_id}")
def update_proposal(
    proposal_id: str,
    proposal: ProposalUpdateRequest,
    user: dict = Depends(verify_firebase_token)
):
    # Check whether the proposal ID is valid.
    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(status_code=400, detail="Invalid proposal ID")

    # Find the proposal in the database.
    existing_proposal = database.proposals.find_one({
        "_id": ObjectId(proposal_id)
    })

    if existing_proposal is None:
        raise HTTPException(status_code=404, detail="Proposal not found")

    # Find the user's database profile.
    profile = database.users.find_one({"uid": user["uid"]})

    if profile is None:
        raise HTTPException(status_code=403, detail="User profile not found")

    # Check whether the user is an administrator.
    is_admin = profile.get("role") == "admin"

    # Students can only edit their own proposals.
    if not is_admin and existing_proposal.get("creator_id") != user["uid"]:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own proposals"
        )

    # Students can only edit proposals that are open.
    if not is_admin and existing_proposal.get("status") != "open":
        raise HTTPException(
            status_code=403,
            detail="This proposal is no longer open for editing"
        )

    # Update the proposal information.
    database.proposals.update_one(
        {"_id": ObjectId(proposal_id)},
        {
            "$set": {
                "title": proposal.title,
                "description": proposal.description,
                "category": proposal.category
            }
        }
    )

    return {"message": "Proposal updated successfully"}

# Delete a proposal (administrators only).
@app.delete("/proposals/{proposal_id}")
def delete_proposal(
    proposal_id: str,
    admin: dict = Depends(verify_admin)
):
    # Check whether the proposal ID is valid.
    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(status_code=400, detail="Invalid proposal ID")

    # Find the proposal.
    existing_proposal = database.proposals.find_one({
        "_id": ObjectId(proposal_id)
    })

    if existing_proposal is None:
        raise HTTPException(status_code=404, detail="Proposal not found")

    # Delete the proposal.
    database.proposals.delete_one({
        "_id": ObjectId(proposal_id)
    })

    # Delete votes associated with the proposal.
    database.votes.delete_many({
        "proposal_id": proposal_id
    })

    # Delete comments associated with the proposal.
    database.comments.delete_many({
        "proposal_id": proposal_id
    })

    return {"message": "Proposal deleted successfully"}

# Submit a vote using the authenticated Firebase UID.
@app.post("/proposals/{proposal_id}/vote")
def submit_vote(
    proposal_id: str,
    request: VoteRequest,
    user: dict = Depends(verify_firebase_token)
):

    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    proposal = database.proposals.find_one(
        {"_id": ObjectId(proposal_id)}
    )

    if proposal is None:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

    if proposal["status"] != "open":
        raise HTTPException(
            status_code=400,
            detail="Voting is closed"
        )

    vote = {
        "user_id": user["uid"],
        "proposal_id": proposal_id,
        "vote": request.vote,
        "created_at": datetime.now(timezone.utc)
    }

    try:
        database.votes.insert_one(vote)

    except DuplicateKeyError:
        raise HTTPException(
            status_code=409,
            detail="You have already voted on this proposal"
        )

    return {
        "message": "Your vote was submitted successfully"
    }


# Retrieve voting results for a proposal.
@app.get("/proposals/{proposal_id}/results")
def get_results(proposal_id: str):

    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    proposal = database.proposals.find_one(
        {"_id": ObjectId(proposal_id)}
    )

    if proposal is None:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

    support_count = database.votes.count_documents({
        "proposal_id": proposal_id,
        "vote": "support"
    })

    oppose_count = database.votes.count_documents({
        "proposal_id": proposal_id,
        "vote": "oppose"
    })

    return {
        "proposal_id": proposal_id,
        "support": support_count,
        "oppose": oppose_count,
        "total_votes": support_count + oppose_count
    }


# Submit a comment on a proposal.
@app.post("/proposals/{proposal_id}/comments")
def add_comment(
    proposal_id: str,
    request: CommentRequest,
    user: dict = Depends(verify_firebase_token)
):

    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    proposal = database.proposals.find_one(
        {"_id": ObjectId(proposal_id)}
    )

    if proposal is None:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

    comment = {
        "user_id": user["uid"],
        "proposal_id": proposal_id,
        "comment": request.comment,
        "created_at": datetime.now(timezone.utc)
    }

    result = database.comments.insert_one(comment)

    return {
        "message": "Comment submitted successfully",
        "comment_id": str(result.inserted_id)
    }


# Retrieve comments for a proposal.
@app.get("/proposals/{proposal_id}/comments")
def get_comments(proposal_id: str):

    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    comments = list(
        database.comments.find({"proposal_id": proposal_id})
    )

    for comment in comments:
        comment["_id"] = str(comment["_id"])

    return comments


# Update proposal status (administrator only).
@app.put("/proposals/{proposal_id}/status")
def update_proposal_status(
    proposal_id: str,
    request: StatusRequest,
    admin: dict = Depends(verify_admin)
):

    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    result = database.proposals.update_one(
        {"_id": ObjectId(proposal_id)},
        {"$set": {"status": request.status}}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

    return {
        "message": "Proposal status updated successfully",
        "proposal_id": proposal_id,
        "status": request.status
    }
