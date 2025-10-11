"""
Authentication and user management routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.user import UserSignup
from app.models.user import users
from app.database.connection import database

router = APIRouter()


@router.post("/signup")
async def signup(user: UserSignup):
    """
    Create a new user account
    """
    # Check if user exists
    query = users.select().where(users.c.email == user.email)
    existing = await database.fetch_one(query)

    if existing:
        return {"message": "User already exists", "email": user.email}

    # Create new user
    query = users.insert().values(email=user.email, entity_id=user.email)
    user_id = await database.execute(query)

    return {
        "message": "User created successfully",
        "email": user.email,
        "next_step": "Connect your services using /connect endpoint"
    }
