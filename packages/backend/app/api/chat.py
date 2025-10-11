"""
Chat and query routes
"""
from fastapi import APIRouter, HTTPException
from app.schemas.chat import QueryRequest, QueryResponse, ChatRequest, ChatResponse
from app.models.user import users
from app.models.chat import chat_sessions, chat_messages
from app.database.connection import database
import uuid
import asyncio
from concurrent.futures import ThreadPoolExecutor

router = APIRouter()


@router.post("/query", response_model=QueryResponse)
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

    # Import the orchestrator
    from app.services.orchestrator import run_with_instructions, set_user_entity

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

        return QueryResponse(
            email=request.email,
            query=request.query,
            result=str(result)
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing query: {str(e)}")


@router.post("/chat", response_model=ChatResponse)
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
    from app.services.orchestrator import run_with_instructions, set_user_entity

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

        return ChatResponse(
            session_id=session_id,
            message=request.message,
            response=response_text,
            history=[
                {"role": msg['role'], "content": msg['content']}
                for msg in updated_messages
            ]
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error processing chat: {str(e)}")


@router.get("/sessions/{email}")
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


@router.get("/history/{session_id}")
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
