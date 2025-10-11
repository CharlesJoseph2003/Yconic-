"""
Service connection routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.service import ConnectServiceRequest, ConnectServiceResponse
from app.models.user import users
from app.models.connection import connections
from app.database.connection import database
from app.config import get_settings
from app.services.composio_service import ComposioService

router = APIRouter()
settings = get_settings()

# Initialize Composio Service
try:
    # Try to get OpenAI API key from settings, fall back to env var
    openai_key = getattr(settings, 'openai_api_key', None)
    composio_service = ComposioService(api_key=settings.composio_api_key, openai_api_key=openai_key)
except Exception as e:
    # Initialize without OpenAI if it fails
    print(f"Warning: ComposioService initialized without OpenAI: {e}")
    composio_service = ComposioService(api_key=settings.composio_api_key)

# Also create connect router without prefix for backward compatibility
connect_router = APIRouter()


@router.post("/connect/{service}", response_model=ConnectServiceResponse)
@connect_router.post("/connect/{service}", response_model=ConnectServiceResponse)
async def connect_service(service: str, request: ConnectServiceRequest):
    """
    Generate OAuth URL for user to connect a service (Gmail, Calendar, etc.)
    Uses Composio's toolkit authorization following official docs.

    Example: POST /connect/gmail with {"email": "user@example.com"}
    """
    # Get or create user
    query = users.select().where(users.c.email == request.email)
    user = await database.fetch_one(query)

    if not user:
        # Auto-create user
        insert_user = users.insert().values(
            email=request.email,
            entity_id=request.email
        )
        user_id = await database.execute(insert_user)
        # Fetch the created user
        user = await database.fetch_one(users.select().where(users.c.id == user_id))
    
    user_id = user['id']
    entity_id = user['entity_id']

    # Check if already connected
    conn_query = connections.select().where(
        (connections.c.user_id == user_id) & (connections.c.service_name == service)
    )
    existing_conn = await database.fetch_one(conn_query)

    if existing_conn:
        return ConnectServiceResponse(
            auth_url="",
            message=f"{service} already connected",
            service=service
        )

    try:
        # Use Composio's authorize_toolkit method (official docs approach)
        connection_request = composio_service.authorize_toolkit(
            user_id=entity_id,
            toolkit=service  # Will be uppercased in the service
        )

        # Store the connection in database
        await database.execute(
            connections.insert().values(
                user_id=user_id,
                service_name=service,
                composio_connection_id="pending"
            )
        )

        return ConnectServiceResponse(
            auth_url=connection_request.redirect_url,
            message=f"Please visit the auth_url to connect {service}. Complete the OAuth flow in your browser.",
            service=service
        )
    
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to create connection: {str(e)}")


@router.get("/{email}")
async def get_connected_services(email: str):
    """
    Get list of services connected for a user from Composio
    """
    # Get or create user
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        # Auto-create user
        insert_user = users.insert().values(
            email=email,
            entity_id=email
        )
        user_id = await database.execute(insert_user)
        return {
            "email": email,
            "connected_services": []
        }
    
    # Get connected accounts from Composio
    try:
        accounts = composio_service.get_connected_accounts(user['entity_id'])
        
        return {
            "email": email,
            "connected_services": [
                {
                    "service": account['app_name'].lower(),
                    "status": account['status'],
                    "connected_at": account.get('created_at')
                }
                for account in accounts
            ]
        }
    except Exception as e:
        # Fallback to database if Composio API fails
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
@connect_router.delete("/disconnect/{service}")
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


@router.get("/tools/{email}")
async def get_available_tools(email: str):
    """
    Get all available Composio tools for a user's connected services
    """
    # Get user
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    try:
        tools = composio_service.get_all_tools(user['entity_id'])
        return {
            "email": email,
            "tools_count": len(tools),
            "tools": tools
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to get tools: {str(e)}")


@router.post("/execute")
async def execute_action(email: str, message: str, toolkits: list[str] = None):
    """
    Execute an action using Composio tools
    
    Example: POST /services/execute with 
    {
        "email": "user@example.com",
        "message": "Send an email to john@example.com saying hello",
        "toolkits": ["gmail"]  // optional
    }
    """
    # Get user
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)
    
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    try:
        result = composio_service.execute_agent_with_tools(
            user_id=user['entity_id'],
            message=message,
            toolkits=toolkits
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to execute action: {str(e)}")


@router.post("/oauth/callback")
async def oauth_callback(code: str, state: str):
    """
    Handle OAuth callback from Composio
    """
    # This is handled automatically by Composio
    # The connection status is updated in their system
    return {"message": "OAuth callback received"}
