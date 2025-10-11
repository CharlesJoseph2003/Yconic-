from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from composio import Composio
from composio_openai_agents import OpenAIAgentsProvider
from dotenv import load_dotenv
import asyncio
import databases
import sqlalchemy
import uuid

load_dotenv(override=True)

# Database setup (using SQLite for simplicity - use PostgreSQL in production)
DATABASE_URL = "sqlite:///./users.db"
database = databases.Database(DATABASE_URL)
metadata = sqlalchemy.MetaData()

# Users table
users = sqlalchemy.Table(
    "users",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("email", sqlalchemy.String, unique=True),
    sqlalchemy.Column("entity_id", sqlalchemy.String, unique=True),  # Used for Composio
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now())
)

# Connections table (tracks which services user has connected)
connections = sqlalchemy.Table(
    "connections",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, sqlalchemy.ForeignKey("users.id")),
    sqlalchemy.Column("service_name", sqlalchemy.String),  # gmail, calendar, drive, etc.
    sqlalchemy.Column("composio_connection_id", sqlalchemy.String),
    sqlalchemy.Column("connected_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now())
)

# Chat sessions table (tracks conversation history)
chat_sessions = sqlalchemy.Table(
    "chat_sessions",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("user_id", sqlalchemy.Integer, sqlalchemy.ForeignKey("users.id")),
    sqlalchemy.Column("session_id", sqlalchemy.String, unique=True),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now()),
    sqlalchemy.Column("updated_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now(), onupdate=sqlalchemy.func.now())
)

# Chat messages table (stores individual messages in a session)
chat_messages = sqlalchemy.Table(
    "chat_messages",
    metadata,
    sqlalchemy.Column("id", sqlalchemy.Integer, primary_key=True),
    sqlalchemy.Column("session_id", sqlalchemy.String, sqlalchemy.ForeignKey("chat_sessions.session_id")),
    sqlalchemy.Column("role", sqlalchemy.String),  # 'user' or 'assistant'
    sqlalchemy.Column("content", sqlalchemy.Text),
    sqlalchemy.Column("created_at", sqlalchemy.DateTime, server_default=sqlalchemy.func.now())
)

engine = sqlalchemy.create_engine(DATABASE_URL)
metadata.create_all(engine)

# FastAPI app
app = FastAPI(title="Google Workspace AI Assistant API")

# CORS middleware - allow frontend to make requests
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Composio setup
composio = Composio(api_key="ak_JlLjwjKl_CaU-e20aIoV", provider=OpenAIAgentsProvider())

# Auth config IDs
AUTH_CONFIGS = {
    "gmail": "ac_2rRGkiYox5z-",
    "calendar": "ac_7SwRZf9IhNOk",
    "drive": "ac_wbvmqF2m9b4e",
    "docs": "ac_W2NUn7ck2YdP",
    "sheets": "ac_yu4IpQP7a3DS",
    "tasks": "ac_TYZLCju5PZo3",
    "meet": "ac_wpFtFeMLSukE",
    "github": "ac_hvDDgmZNP2VO",
    "classroom": "ac_IrT1oy469EOR"
}


# Request/Response Models
class UserSignup(BaseModel):
    email: str


class ConnectServiceRequest(BaseModel):
    email: str
    service: str  # gmail, calendar, drive, etc.


class QueryRequest(BaseModel):
    email: str
    query: str


class ChatRequest(BaseModel):
    email: str
    session_id: str = None  # Optional - will create new session if not provided
    message: str


class ConnectServiceResponse(BaseModel):
    auth_url: str
    message: str


class QueryResponse(BaseModel):
    result: str


class ChatResponse(BaseModel):
    session_id: str
    message: str
    response: str
    history: list = []


# Startup/Shutdown events
@app.on_event("startup")
async def startup():
    await database.connect()


@app.on_event("shutdown")
async def shutdown():
    await database.disconnect()


# Endpoints
@app.post("/signup")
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


@app.post("/connect/{service}")
async def connect_service(service: str, request: ConnectServiceRequest):
    """
    Generate OAuth URL for user to connect a service (Gmail, Calendar, etc.)

    Example: POST /connect/gmail with {"email": "user@example.com"}
    """
    if service not in AUTH_CONFIGS:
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
        return {"message": f"{service} already connected", "connected_at": existing_conn['connected_at']}

    # Create connection link
    connection_request = composio.connected_accounts.link(
        user_id=user['entity_id'],
        auth_config_id=AUTH_CONFIGS[service]
    )

    # Store the connection in database (assuming user will complete OAuth)
    await database.execute(
        connections.insert().values(
            user_id=user['id'],
            service_name=service,
            composio_connection_id="pending"  # Will be updated when we can verify
        )
    )

    return {
        "auth_url": connection_request.redirect_url,
        "message": f"Please visit the auth_url to connect {service}. After authorizing, the service will be available.",
        "service": service
    }


@app.get("/services/{email}")
async def get_connected_services(email: str):
    """
    Get list of services connected for a user (syncs from Composio)
    """
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Get connections from database (no need to sync from Composio)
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


@app.post("/query")
async def handle_query(request: QueryRequest):
    """
    Handle user queries using the orchestrator (stateless - no memory between calls)

    Example: {"email": "user@example.com", "query": "Send email to john@example.com"}
    """
    # Get user
    query = users.select().where(users.c.email == request.email)
    user = await database.fetch_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # TODO: Check if user has required services connected
    # For now, we'll try to execute and let it fail if not connected

    # Import the orchestrator
    from smol_orchestrator import run_with_instructions, set_user_entity
    import asyncio
    from concurrent.futures import ThreadPoolExecutor

    try:
        # Set the user's entity_id for this request
        set_user_entity(user['entity_id'])

        # Run orchestrator in a separate thread to avoid event loop conflicts
        loop = asyncio.get_event_loop()
        with ThreadPoolExecutor() as executor:
            result = await loop.run_in_executor(
                executor,
                run_with_instructions,
                request.query
            )

        return {
            "email": request.email,
            "query": request.query,
            "result": str(result)
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing query: {str(e)}")


@app.post("/chat")
async def chat(request: ChatRequest):
    """
    Chat endpoint with memory - maintains conversation context across messages

    Example:
    - First message: {"email": "user@example.com", "message": "Send an email"}
    - Agent: "Who should I send it to?"
    - Follow-up: {"email": "user@example.com", "session_id": "abc123", "message": "Send it to john@example.com"}
    """
    # Get user
    query = users.select().where(users.c.email == request.email)
    user = await database.fetch_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Get or create session
    if request.session_id:
        # Verify session exists and belongs to user
        session_query = chat_sessions.select().where(
            (chat_sessions.c.session_id == request.session_id) &
            (chat_sessions.c.user_id == user['id'])
        )
        session = await database.fetch_one(session_query)

        if not session:
            raise HTTPException(status_code=404, detail="Session not found")

        session_id = request.session_id

        # Get conversation history
        history_query = chat_messages.select().where(
            chat_messages.c.session_id == session_id
        ).order_by(chat_messages.c.created_at)
        messages = await database.fetch_all(history_query)

    else:
        # Create new session
        session_id = str(uuid.uuid4())
        await database.execute(
            chat_sessions.insert().values(
                user_id=user['id'],
                session_id=session_id
            )
        )
        messages = []

    # Store user message
    await database.execute(
        chat_messages.insert().values(
            session_id=session_id,
            role="user",
            content=request.message
        )
    )

    # Build conversation context for orchestrator
    conversation_context = "\n\n".join([
        f"{'User' if msg['role'] == 'user' else 'Assistant'}: {msg['content']}"
        for msg in messages
    ])

    # Add current message to context
    if conversation_context:
        full_context = f"{conversation_context}\n\nUser: {request.message}"
    else:
        full_context = request.message

    # Import the orchestrator
    from smol_orchestrator import run_with_instructions, set_user_entity
    from concurrent.futures import ThreadPoolExecutor

    try:
        # Set the user's entity_id for this request
        set_user_entity(user['entity_id'])

        # Run orchestrator in a separate thread with conversation context
        loop = asyncio.get_event_loop()
        with ThreadPoolExecutor() as executor:
            result = await loop.run_in_executor(
                executor,
                run_with_instructions,
                full_context
            )

        response_text = str(result)

        # Store assistant response
        await database.execute(
            chat_messages.insert().values(
                session_id=session_id,
                role="assistant",
                content=response_text
            )
        )

        # Get updated history
        history_query = chat_messages.select().where(
            chat_messages.c.session_id == session_id
        ).order_by(chat_messages.c.created_at)
        updated_messages = await database.fetch_all(history_query)

        return {
            "session_id": session_id,
            "message": request.message,
            "response": response_text,
            "history": [
                {"role": msg['role'], "content": msg['content']}
                for msg in updated_messages
            ]
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing chat: {str(e)}")


@app.delete("/disconnect/{service}")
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

    # Optionally delete from Composio (if you have the connection ID)
    # composio.connected_accounts.delete(connection['composio_connection_id'])

    return {"message": f"{service} disconnected successfully"}


@app.post("/oauth/callback")
async def oauth_callback(code: str, state: str):
    """
    Handle OAuth callback from Composio
    This is called automatically after user authorizes

    In production, Composio will redirect here with the connection details
    You'd extract user info from state and update the connections table
    """
    # This is a simplified example
    # In reality, you'd:
    # 1. Extract user_id and service from state parameter
    # 2. Verify the connection was created in Composio
    # 3. Store the connection in your database

    return {"message": "OAuth callback received"}


@app.get("/chat/sessions/{email}")
async def get_chat_sessions(email: str):
    """
    Get all chat sessions for a user
    """
    query = users.select().where(users.c.email == email)
    user = await database.fetch_one(query)

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    sessions_query = chat_sessions.select().where(
        chat_sessions.c.user_id == user['id']
    ).order_by(chat_sessions.c.updated_at.desc())

    sessions = await database.fetch_all(sessions_query)

    return {
        "email": email,
        "sessions": [
            {
                "session_id": session['session_id'],
                "created_at": session['created_at'],
                "updated_at": session['updated_at']
            }
            for session in sessions
        ]
    }


@app.get("/chat/history/{session_id}")
async def get_chat_history(session_id: str):
    """
    Get full conversation history for a session
    """
    history_query = chat_messages.select().where(
        chat_messages.c.session_id == session_id
    ).order_by(chat_messages.c.created_at)

    messages = await database.fetch_all(history_query)

    if not messages:
        raise HTTPException(status_code=404, detail="Session not found or empty")

    return {
        "session_id": session_id,
        "history": [
            {
                "role": msg['role'],
                "content": msg['content'],
                "created_at": msg['created_at']
            }
            for msg in messages
        ]
    }


# Health check
@app.get("/")
async def root():
    return {
        "message": "Google Workspace AI Assistant API",
        "version": "2.0",
        "features": ["Multi-user support", "OAuth connections", "Chat with memory", "Clarifying questions"],
        "endpoints": {
            "signup": "POST /signup - Create a new user account",
            "connect_service": "POST /connect/{service} - Connect a Google/GitHub service",
            "get_services": "GET /services/{email} - List connected services",
            "query": "POST /query - One-time query (stateless, no memory)",
            "chat": "POST /chat - Chat with memory (maintains context)",
            "get_sessions": "GET /chat/sessions/{email} - List all chat sessions",
            "get_history": "GET /chat/history/{session_id} - Get conversation history"
        }
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)
