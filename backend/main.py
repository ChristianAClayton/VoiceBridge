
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
        "https://voicebridge75--34ne7nszhb.expo.app",
    ],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ==================================================
# REQUEST MODELS
# ==================================================

# Define the information needed to create a proposal.
class ProposalRequest(BaseModel):
    title: str
    description: str
    category: str


# Define the information needed to update a proposal.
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


# Define the information needed to change a user's role.
class UserRoleRequest(BaseModel):
    role: Literal["student", "admin"]


# Define the account information a user can update.
# Both fields are optional so existing name-only updates still work.
class UserProfileUpdateRequest(BaseModel):
    name: str | None = None
    is_anonymous: bool | None = None


# Define notification preferences for the signed-in user.
class NotificationPreferencesRequest(BaseModel):
    status_updates: bool = True
    new_comments: bool = True


# ==================================================
# AUTHOR DISPLAY HELPER
# ==================================================

# Return the correct public display name for a user.
def get_author_display_name(uid: str) -> str:
    profile = database.users.find_one(
        {"uid": uid},
        {"_id": 0, "name": 1, "is_anonymous": 1}
    )

    if profile is None:
        return "Anonymous"

    # Hide the user's name when anonymous posting is enabled.
    if profile.get("is_anonymous", False):
        return "Anonymous"

    return profile.get("name") or "Unknown User"


# ==================================================
# NOTIFICATION HELPER
# ==================================================

# Create a notification for a user.
def create_notification(
    recipient_uid: str,
    notification_type: str,
    title: str,
    message: str,
    proposal_id: str
):
    # Check the recipient's saved notification preferences.
    recipient = database.users.find_one({"uid": recipient_uid}) or {}
    preferences = recipient.get("notification_preferences", {})

    preference_key = {
        "status_update": "status_updates",
        "new_comment": "new_comments"
    }.get(notification_type)

    # Missing preferences default to enabled for existing users.
    if preference_key and preferences.get(preference_key, True) is False:
        return

    notification = {
        "recipient_uid": recipient_uid,
        "type": notification_type,
        "title": title,
        "message": message,
        "proposal_id": proposal_id,
        "is_read": False,
        "created_at": datetime.now(timezone.utc)
    }

    database.notifications.insert_one(notification)


# ==================================================
# HOME AND HEALTH ENDPOINTS
# ==================================================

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


# ==================================================
# AUTHENTICATION ENDPOINTS
# ==================================================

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
        "is_anonymous": False,
        "created_at": datetime.now(timezone.utc)
    }

    database.users.insert_one(new_user)

    return {
        "message": "User registered successfully",
        "uid": user["uid"],
        "role": "student"
    }


# ==================================================
# USER ENDPOINTS
# ==================================================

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

    # Return default preferences for older accounts.
    profile.setdefault(
        "notification_preferences",
        {
            "status_updates": True,
            "new_comments": True
        }
    )

    # Existing accounts default to non-anonymous.
    profile.setdefault("is_anonymous", False)

    return profile


# Update the authenticated user's account information.
@app.put("/users/me")
def update_user_profile(
    request: UserProfileUpdateRequest,
    user: dict = Depends(verify_firebase_token)
):
    updates = {}

    # Validate and prepare the name if it was provided.
    if request.name is not None:
        cleaned_name = request.name.strip()

        if not cleaned_name:
            raise HTTPException(
                status_code=400,
                detail="Name cannot be empty."
            )

        if len(cleaned_name) > 100:
            raise HTTPException(
                status_code=400,
                detail="Name cannot be longer than 100 characters."
            )

        updates["name"] = cleaned_name

    # Save the anonymous preference if it was provided.
    if request.is_anonymous is not None:
        updates["is_anonymous"] = request.is_anonymous

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No account information was provided."
        )

    # Update only the authenticated user's profile.
    result = database.users.update_one(
        {"uid": user["uid"]},
        {"$set": updates}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="User profile not found. Please register first."
        )

    return {
        "message": "Account information updated successfully.",
        **updates
    }


# Retrieve notification preferences for the authenticated user.
@app.get("/users/me/notification-preferences")
def get_notification_preferences(
    user: dict = Depends(verify_firebase_token)
):
    profile = database.users.find_one(
        {"uid": user["uid"]},
        {"_id": 0, "notification_preferences": 1}
    )

    if profile is None:
        raise HTTPException(
            status_code=404,
            detail="User profile not found. Please register first."
        )

    preferences = profile.get(
        "notification_preferences",
        {
            "status_updates": True,
            "new_comments": True
        }
    )

    return preferences


# Save notification preferences for the authenticated user.
@app.put("/users/me/notification-preferences")
def update_notification_preferences(
    request: NotificationPreferencesRequest,
    user: dict = Depends(verify_firebase_token)
):
    result = database.users.update_one(
        {"uid": user["uid"]},
        {
            "$set": {
                "notification_preferences": {
                    "status_updates": request.status_updates,
                    "new_comments": request.new_comments
                }
            }
        }
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="User profile not found. Please register first."
        )

    return {
        "message": "Notification preferences saved successfully.",
        "notification_preferences": {
            "status_updates": request.status_updates,
            "new_comments": request.new_comments
        }
    }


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


# Update a registered user's role (admin only).
@app.put("/users/{uid}/role")
def update_user_role(
    uid: str,
    request: UserRoleRequest,
    admin: dict = Depends(verify_admin)
):
    # Prevent administrators from changing their own role.
    if uid == admin["uid"]:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own role."
        )

    # Find the target user.
    target_user = database.users.find_one({"uid": uid})

    if target_user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found."
        )

    # Prevent removing the last administrator.
    if (
        target_user.get("role") == "admin"
        and request.role == "student"
    ):
        admin_count = database.users.count_documents(
            {"role": "admin"}
        )

        if admin_count <= 1:
            raise HTTPException(
                status_code=400,
                detail="You cannot remove the last administrator."
            )

    # Save the new role.
    database.users.update_one(
        {"uid": uid},
        {"$set": {"role": request.role}}
    )

    return {
        "message": "User role updated successfully.",
        "uid": uid,
        "role": request.role
    }


# ==================================================
# PROPOSAL ENDPOINTS
# ==================================================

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

        # Resolve the current author's anonymous preference.
        proposal["author_name"] = get_author_display_name(
            proposal.get("creator_id", "")
        )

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

    # Resolve the current author's anonymous preference.
    proposal["author_name"] = get_author_display_name(
        proposal.get("creator_id", "")
    )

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
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    # Find the proposal in the database.
    existing_proposal = database.proposals.find_one({
        "_id": ObjectId(proposal_id)
    })

    if existing_proposal is None:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

    # Find the user's database profile.
    profile = database.users.find_one({"uid": user["uid"]})

    if profile is None:
        raise HTTPException(
            status_code=403,
            detail="User profile not found"
        )

    # Check whether the user is an administrator.
    is_admin = profile.get("role") == "admin"

    # Students can only edit their own proposals.
    if (
        not is_admin
        and existing_proposal.get("creator_id") != user["uid"]
    ):
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own proposals"
        )

    # Students can only edit proposals that are open.
    if (
        not is_admin
        and existing_proposal.get("status") != "open"
    ):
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
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    # Find the proposal.
    existing_proposal = database.proposals.find_one({
        "_id": ObjectId(proposal_id)
    })

    if existing_proposal is None:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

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

    # Delete notifications associated with the proposal.
    database.notifications.delete_many({
        "proposal_id": proposal_id
    })

    return {"message": "Proposal deleted successfully"}


# ==================================================
# VOTING ENDPOINTS
# ==================================================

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


# ==================================================
# COMMENT ENDPOINTS
# ==================================================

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

    # Notify the proposal creator when another user comments.
    if proposal["creator_id"] != user["uid"]:
        create_notification(
            recipient_uid=proposal["creator_id"],
            notification_type="new_comment",
            title="New Proposal Comment",
            message=f'Someone commented on your proposal "{proposal["title"]}".',
            proposal_id=proposal_id
        )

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

        # Resolve the current author's anonymous preference.
        comment["author_name"] = get_author_display_name(
            comment.get("user_id", "")
        )

    return comments


# ==================================================
# PROPOSAL STATUS AND NOTIFICATION ENDPOINTS
# ==================================================

# Update proposal status (administrator only).
@app.put("/proposals/{proposal_id}/status")
def update_proposal_status(
    proposal_id: str,
    request: StatusRequest,
    admin: dict = Depends(verify_admin)
):
    # Check whether the proposal ID is valid.
    if not ObjectId.is_valid(proposal_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid proposal ID"
        )

    # Find the proposal before updating its status.
    proposal = database.proposals.find_one(
        {"_id": ObjectId(proposal_id)}
    )

    if proposal is None:
        raise HTTPException(
            status_code=404,
            detail="Proposal not found"
        )

    # Update the proposal status.
    database.proposals.update_one(
        {"_id": ObjectId(proposal_id)},
        {"$set": {"status": request.status}}
    )

    # Notify the student who created the proposal.
    create_notification(
        recipient_uid=proposal["creator_id"],
        notification_type="status_update",
        title="Proposal Status Updated",
        message=f'Your proposal "{proposal["title"]}" is now {request.status}.',
        proposal_id=proposal_id
    )

    return {
        "message": "Proposal status updated successfully",
        "proposal_id": proposal_id,
        "status": request.status
    }


# ==================================================
# NOTIFICATION ENDPOINTS
# ==================================================

# Retrieve notifications for the authenticated user.
@app.get("/notifications")
def get_notifications(
    user: dict = Depends(verify_firebase_token)
):
    notifications = list(
        database.notifications.find(
            {"recipient_uid": user["uid"]}
        ).sort("created_at", -1)
    )

    for notification in notifications:
        notification["_id"] = str(notification["_id"])

    return {
        "count": len(notifications),
        "notifications": notifications
    }


# Mark a notification as read.
@app.put("/notifications/{notification_id}/read")
def mark_notification_as_read(
    notification_id: str,
    user: dict = Depends(verify_firebase_token)
):
    # Check whether the notification ID is valid.
    if not ObjectId.is_valid(notification_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid notification ID"
        )

    # Update the notification only if it belongs to this user.
    result = database.notifications.update_one(
        {
            "_id": ObjectId(notification_id),
            "recipient_uid": user["uid"]
        },
        {"$set": {"is_read": True}}
    )

    if result.matched_count == 0:
        raise HTTPException(
            status_code=404,
            detail="Notification not found"
        )

    return {
        "message": "Notification marked as read"
    }
