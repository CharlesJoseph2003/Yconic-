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
    else:
        user_id = user['id']
    
    # Get user's API key (prioritize OpenAI and Anthropic)
    from app.models.api_keys import api_keys
    
    # Try to get OpenAI or Anthropic key first
    api_key_query = api_keys.select().where(
        (api_keys.c.user_id == user_id) &
        (api_keys.c.is_active == True) &
        (api_keys.c.provider.in_(['openai', 'anthropic']))
    ).order_by(api_keys.c.created_at.desc())
    
    user_api_key = await database.fetch_one(api_key_query)
    
    if not user_api_key:
        # Check if they have any keys at all
        any_key_query = api_keys.select().where(
            (api_keys.c.user_id == user_id) &
            (api_keys.c.is_active == True)
        )
        any_key = await database.fetch_one(any_key_query)
        
        if any_key:
            raise HTTPException(
                status_code=400, 
                detail=f"No supported API key found. You have a '{any_key['provider']}' key, but chat requires OpenAI or Anthropic. Please add an OpenAI or Anthropic API key in Settings → API Keys"
            )
        else:
            raise HTTPException(
                status_code=400, 
                detail="No API key found. Please add an OpenAI or Anthropic API key in Settings → API Keys"
            )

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

    # Decrypt the API key
    from app.api.api_keys import decrypt_key
    decrypted_key = decrypt_key(user_api_key['encrypted_key'])
    provider = user_api_key['provider']
    
    # Build conversation history for smolagents
    conversation_history = []
    for msg in messages:
        conversation_history.append({
            "role": msg['role'],
            "content": msg['content']
        })
    
    try:
        # Use smolagents with the appropriate model
        from smolagents import CodeAgent, LiteLLMModel, Tool
        from composio import ComposioToolSet, App, Action
        from app.config import get_settings
        
        settings = get_settings()
        
        if provider == "openai":
            # Use LiteLLM for OpenAI
            model = LiteLLMModel(
                model_id="gpt-4o-mini",
                api_key=decrypted_key
            )
        elif provider == "anthropic":
            # Use LiteLLM for Anthropic
            model = LiteLLMModel(
                model_id="claude-3-5-sonnet-20241022",
                api_key=decrypted_key
            )
        else:
            raise HTTPException(
                status_code=400,
                detail=f"Provider '{provider}' is not supported. Please use OpenAI or Anthropic."
            )
        
        # Initialize Composio toolset
        composio_toolset = ComposioToolSet(api_key=settings.composio_api_key)
        
        # Get tools for the user's entity
        # For now, we'll get common tools - you can customize based on user's connected services
        try:
            tools = composio_toolset.get_tools(
                apps=[App.GMAIL, App.GOOGLECALENDAR, App.GOOGLEDRIVE],
                entity_id=user['entity_id'] if user else None
            )
        except Exception as e:
            # If Composio tools fail, continue without them
            print(f"Warning: Could not load Composio tools: {e}")
            tools = []
        
        # Create agent with the model and tools
        agent = CodeAgent(
            tools=tools,
            model=model,
            max_steps=5,  # Allow multiple steps for tool usage
            verbosity_level=1
        )
        
        # Build the prompt with conversation history
        if conversation_history:
            history_text = "\n".join([
                f"{msg['role'].capitalize()}: {msg['content']}"
                for msg in conversation_history
            ])
            full_prompt = f"Previous conversation:\n{history_text}\n\nUser: {request.message}"
        else:
            full_prompt = request.message
        
        # Run the agent
        response_text = agent.run(full_prompt)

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
