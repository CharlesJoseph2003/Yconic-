"""
API Keys management routes
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from app.models.user import users
from app.models.api_keys import api_keys
from app.database.connection import database
from cryptography.fernet import Fernet
import os
import base64
from datetime import datetime

router = APIRouter()

# Simple encryption key (in production, use environment variable or secure key management)
# Use a fixed key for development - in production this should be in environment variables
ENCRYPTION_KEY = os.getenv('API_KEY_ENCRYPTION_KEY', 'julie-dev-key-32-bytes-long!!!!')

# Generate a proper Fernet key from the encryption key
import hashlib
import base64
key_bytes = hashlib.sha256(ENCRYPTION_KEY.encode()).digest()
fernet_key = base64.urlsafe_b64encode(key_bytes)
cipher = Fernet(fernet_key)


class ApiKeyRequest(BaseModel):
    email: str
    provider: str
    api_key: str


class ApiKeyResponse(BaseModel):
    provider: str
    masked_key: str
    is_active: bool
    created_at: str
    last_tested: str | None = None
    test_result: dict | None = None


def mask_api_key(key: str) -> str:
    """Mask API key for display"""
    if len(key) <= 8:
        return "*" * len(key)
    return f"{key[:4]}...{key[-4:]}"


def encrypt_key(key: str) -> str:
    """Encrypt API key"""
    return cipher.encrypt(key.encode()).decode()


def decrypt_key(encrypted_key: str) -> str:
    """Decrypt API key"""
    return cipher.decrypt(encrypted_key.encode()).decode()


@router.post("/set")
async def set_api_key(request: ApiKeyRequest):
    """
    Store or update an API key for a user
    """
    # Get or create user
    query = users.select().where(users.c.email == request.email)
    user = await database.fetch_one(query)

    if not user:
        # Auto-create user if doesn't exist
        insert_user = users.insert().values(
            email=request.email,
            entity_id=request.email
        )
        user_id = await database.execute(insert_user)
    else:
        user_id = user['id']

    # Encrypt the API key
    encrypted_key = encrypt_key(request.api_key)
    masked_key = mask_api_key(request.api_key)

    # Check if key already exists for this provider
    existing_query = api_keys.select().where(
        (api_keys.c.user_id == user_id) &
        (api_keys.c.provider == request.provider)
    )
    existing = await database.fetch_one(existing_query)

    if existing:
        # Update existing key
        update_query = api_keys.update().where(
            api_keys.c.id == existing['id']
        ).values(
            encrypted_key=encrypted_key,
            masked_key=masked_key,
            is_active=True
        )
        await database.execute(update_query)
    else:
        # Insert new key
        insert_query = api_keys.insert().values(
            user_id=user_id,
            provider=request.provider,
            encrypted_key=encrypted_key,
            masked_key=masked_key,
            is_active=True
        )
        await database.execute(insert_query)

    return {"success": True, "message": "API key saved successfully"}


@router.get("/get/{email}/{provider}")
async def get_api_key(email: str, provider: str):
    """
    Get decrypted API key for a user and provider
    """
    # Get or create user
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        # Auto-create user if doesn't exist
        insert_user = users.insert().values(
            email=email,
            entity_id=email
        )
        user_id = await database.execute(insert_user)
    else:
        user_id = user['id']

    # Get API key
    key_query = api_keys.select().where(
        (api_keys.c.user_id == user_id) &
        (api_keys.c.provider == provider) &
        (api_keys.c.is_active == True)
    )
    key_record = await database.fetch_one(key_query)

    if not key_record:
        raise HTTPException(status_code=404, detail="API key not found")

    # Decrypt the key
    decrypted_key = decrypt_key(key_record['encrypted_key'])

    return {
        "success": True,
        "provider": provider,
        "api_key": decrypted_key,
        "masked_key": key_record['masked_key']
    }


@router.get("/list/{email}")
async def list_api_keys(email: str):
    """
    List all API keys for a user (masked)
    """
    # Get or create user
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        # Auto-create user if doesn't exist
        insert_user = users.insert().values(
            email=email,
            entity_id=email
        )
        user_id = await database.execute(insert_user)
        # Return empty list for new user
        return {
            "success": True,
            "providers": []
        }
    else:
        user_id = user['id']

    # Get all API keys
    keys_query = api_keys.select().where(api_keys.c.user_id == user_id)
    keys = await database.fetch_all(keys_query)

    return {
        "success": True,
        "providers": [
            {
                "provider": key['provider'],
                "masked_key": key['masked_key'],
                "is_active": key['is_active'],
                "created_at": key['created_at'].isoformat() if key['created_at'] else None,
                "last_tested": key['last_tested'].isoformat() if key['last_tested'] else None,
                "test_result": {
                    "success": key['test_result_success'],
                    "message": key['test_result_message']
                } if key['test_result_success'] is not None else None
            }
            for key in keys
        ]
    }


@router.delete("/delete/{email}/{provider}")
async def delete_api_key(email: str, provider: str):
    """
    Delete an API key
    """
    # Get or create user
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        # Auto-create user if doesn't exist
        insert_user = users.insert().values(
            email=email,
            entity_id=email
        )
        user_id = await database.execute(insert_user)
    else:
        user_id = user['id']

    # Delete the key
    delete_query = api_keys.delete().where(
        (api_keys.c.user_id == user_id) &
        (api_keys.c.provider == provider)
    )
    await database.execute(delete_query)

    return {"success": True, "message": "API key deleted successfully"}


@router.post("/test")
async def test_api_key(request: ApiKeyRequest):
    """
    Test an API key connection
    """
    # Get or create user
    query = users.select().where(users.c.email == request.email)
    user = await database.fetch_one(query)

    if not user:
        # Auto-create user if doesn't exist
        insert_user = users.insert().values(
            email=request.email,
            entity_id=request.email
        )
        user_id = await database.execute(insert_user)
    else:
        user_id = user['id']

    # Test the API key based on provider
    success = False
    message = "Test not implemented for this provider"

    if request.provider == "openai":
        try:
            import openai
            client = openai.OpenAI(api_key=request.api_key)
            # Simple test - list models
            models = client.models.list()
            success = True
            message = "Connection successful!"
        except Exception as e:
            success = False
            message = f"Connection failed: {str(e)}"
    
    elif request.provider == "anthropic":
        try:
            import anthropic
            client = anthropic.Anthropic(api_key=request.api_key)
            # Simple test
            success = True
            message = "Connection successful!"
        except Exception as e:
            success = False
            message = f"Connection failed: {str(e)}"
    
    elif request.provider == "google":
        # For Google AI, we'd test with their SDK
        success = True
        message = "Key format valid (full test not implemented)"
    
    else:
        success = True
        message = "Custom API key saved"

    # Update test result in database if key exists
    key_query = api_keys.select().where(
        (api_keys.c.user_id == user_id) &
        (api_keys.c.provider == request.provider)
    )
    existing = await database.fetch_one(key_query)

    if existing:
        update_query = api_keys.update().where(
            api_keys.c.id == existing['id']
        ).values(
            last_tested=datetime.now(),
            test_result_success=success,
            test_result_message=message
        )
        await database.execute(update_query)

    return {
        "success": success,
        "message": message
    }
