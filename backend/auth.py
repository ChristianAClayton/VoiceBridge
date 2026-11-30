
from fastapi import HTTPException, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import firebase_config
from firebase_admin import auth
from database import database


# Create the Bearer authentication scheme for Swagger.
security = HTTPBearer(auto_error=False)


# Verify the Firebase login token.
def verify_firebase_token(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    # Ensure that an authorization token was provided.
    if credentials is None:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    # Extract the Firebase token.
    token = credentials.credentials

    # Verify the token and check whether it has been revoked.
    try:
        decoded_token = auth.verify_id_token(
            token,
            check_revoked=True
        )

        return decoded_token

    except Exception as error:
        print("Firebase token verification failed:", error)

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Firebase token"
        )


# Verify that the authenticated user is an administrator.
def verify_admin(user: dict = Depends(verify_firebase_token)):

    # Retrieve the user's profile from MongoDB.
    profile = database.users.find_one({"uid": user["uid"]})

    # Ensure that the user has a registered profile.
    if profile is None:
        raise HTTPException(
            status_code=403,
            detail="User profile not found"
        )

    # Ensure that the user's database role is administrator.
    if profile.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Administrator access required"
        )

    # Return the authenticated administrator.
    return user
