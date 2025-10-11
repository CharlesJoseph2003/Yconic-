"""
Service connection routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.service import ConnectServiceRequest, ConnectServiceResponse
from app.models.user import users
from app.models.connection import connections
from app.database.connection import database
from app.config import get_settings
from composio import Composio
from composio_openai_agents import OpenAIAgentsProvider

router = APIRouter()
settings = get_settings()

# Initialize Composio
composio = Composio(api_key=settings.composio_api_key, provider=OpenAIAgentsProvider())


@router.post("/connect/{service}", response_model=ConnectServiceResponse)
async def connect_service(service: str, request: ConnectServiceRequest):
    """
    Generate OAuth URL for user to connect a service (Gmail, Calendar, etc.)

    Example: POST /connect/gmail with {"email": "user@example.com"}
    """
    if service not in settings.auth_configs:
        raise HTTPException(status_code=400, detail=f"Service {service} not supported")

    # Get user from database
    query = users.select().where(users.c.email == request.email)
    user = await database.fetch_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found. Please signup first.")

    # Check if already connected
    conn_query = connections.select().where(
        (connections.c.user_id == user['id']) & (connections.c.service_name == service)
    )
    existing_conn = await database.fetch_one(conn_query)

    if existing_conn:
        return ConnectServiceResponse(
            auth_url="",
            message=f"{service} already connected",
            service=service
        )

    # Create connection link
    connection_request = composio.connected_accounts.link(
        user_id=user['entity_id'],
        auth_config_id=settings.auth_configs[service]
    )

    # Store the connection in database (assuming user will complete OAuth)
    await database.execute(
        connections.insert().values(
            user_id=user['id'],
            service_name=service,
            composio_connection_id="pending"  # Will be updated when we can verify
        )
    )

    return ConnectServiceResponse(
        auth_url=connection_request.redirect_url,
        message=f"Please visit the auth_url to connect {service}. After authorizing, the service will be available.",
        service=service
    )


@router.get("/services/{email}")
async def get_connected_services(email: str):
    """
    Get list of services connected for a user
    """
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Get connections from database
    conn_query = connections.select().where(connections.c.user_id == user['id'])
    user_connections = await database.fetch_all(conn_query)

    return {
        "email": email,
        "connected_services": [
            {
                "service": conn['service_name'],
                "connected_at": conn['connected_at']
            }
            for conn in user_connections
        ]
    }


@router.delete("/disconnect/{service}")
async def disconnect_service(service: str, email: str):
    """
    Disconnect a service for a user
    """
    # Get user
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Get the connection from database
    conn_query = connections.select().where(
        (connections.c.user_id == user['id']) & (connections.c.service_name == service)
    )
    connection = await database.fetch_one(conn_query)

    if not connection:
        raise HTTPException(status_code=404, detail=f"No {service} connection found")

    # Delete from database
    await database.execute(
        connections.delete().where(connections.c.id == connection['id'])
    )

    return {"message": f"{service} disconnected successfully"}


@router.post("/oauth/callback")
async def oauth_callback(code: str, state: str):
    """
    Handle OAuth callback from Composio
    """
    # This is a simplified example
    # In reality, you'd:
    # 1. Extract user_id and service from state parameter
    # 2. Verify the connection was created in Composio
    # 3. Store the connection in your database

    return {"message": "OAuth callback received"}
