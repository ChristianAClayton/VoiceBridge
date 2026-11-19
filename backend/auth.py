
from fastapi import HTTPException, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import firebase_config
from firebase_admin import auth
from database import database


# Create the Bearer authentication scheme for Swagger.
security = HTTPBearer()


# Verify the Firebase login token.
def verify_firebase_token(
    credentials: HTTPAuthorizationCredentials = Depends(security)
):
    # Extract the Firebase token.
    token = credentials.credentials

    # Verify the token with Firebase.
    try:
        decoded_token = auth.verify_id_token(token)
        return decoded_token

    except Exception as error:
        print("Firebase token verification error:", error)

        raise HTTPException(
            status_code=401,
            detail="Invalid or expired Firebase token"
        )


# Verify that the authenticated user is an administrator.
def verify_admin(user: dict = Depends(verify_firebase_token)):
    profile = database.users.find_one({"uid": user["uid"]})

    if profile is None:
        raise HTTPException(
            status_code=403,
            detail="User profile not found"
        )

    if profile.get("role") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Administrator access required"
        )

    return user
