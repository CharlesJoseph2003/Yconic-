"""
Chat and query routes with Composio integration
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

# Import composio_service from services module (initialized there)
def get_composio_service():
    """Lazy import to avoid circular dependency"""
    from app.api.services import composio_service
    return composio_service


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
        # Use OpenAI with Composio tools integration
        if provider == "openai":
            import openai
            client = openai.OpenAI(api_key=decrypted_key)
            
            # Build messages for OpenAI
            messages_list = conversation_history + [{"role": "user", "content": request.message}]
            
            # Get Composio tools for the user (if they have connected services)
            tools = None
            try:
                entity_id = user['entity_id'] if user else request.email
                composio_svc = get_composio_service()
                tools = composio_svc.get_all_tools(entity_id)
                print(f"📱 Found {len(tools)} Composio tools for {entity_id}")
            except Exception as e:
                print(f"⚠️ Could not fetch Composio tools: {e}")
                tools = None
            
            # Add system message if tools are available
            if tools and len(tools) > 0:
                # Add system message at the beginning if not present
                if not messages_list or messages_list[0].get("role") != "system":
                    system_message = {
                        "role": "system",
                        "content": (
                            "You are Julie, an AI assistant with access to the user's connected services. "
                            "You can perform real actions like sending emails, creating calendar events, "
                            "managing files, and more. Use the available tools when the user requests actions. "
                            "Be helpful, accurate, and always confirm before performing sensitive operations."
                        )
                    }
                    messages_list = [system_message] + messages_list
            
            # Create completion with or without tools
            if tools and len(tools) > 0:
                # Chat with Composio tools enabled
                completion = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=messages_list,
                    tools=tools,
                    temperature=0.7,
                    max_tokens=2000
                )
                
                # Check if the model wants to use tools
                if completion.choices[0].message.tool_calls:
                    # Handle tool calls through Composio
                    try:
                        composio_svc = get_composio_service()
                        tool_result = composio_svc.handle_tool_calls(
                            user_id=entity_id,
                            response=completion
                        )
                        
                        # The tool execution result
                        if hasattr(tool_result, 'content'):
                            response_text = tool_result.content
                        elif isinstance(tool_result, dict) and 'content' in tool_result:
                            response_text = tool_result['content']
                        else:
                            response_text = str(tool_result)
                        
                        print(f"🔧 Tool execution result: {response_text[:200]}...")
                    except Exception as e:
                        print(f"❌ Tool execution failed: {e}")
                        response_text = f"I tried to use a tool but encountered an error: {str(e)}"
                else:
                    # No tool calls, just get the regular response
                    response_text = completion.choices[0].message.content
            else:
                # No tools available, use standard chat
                completion = client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=messages_list,
                    temperature=0.7,
                    max_tokens=2000
                )
                response_text = completion.choices[0].message.content
            
        elif provider == "anthropic":
            import anthropic
            client = anthropic.Anthropic(api_key=decrypted_key)
            
            # Build messages for Anthropic
            messages_list = conversation_history + [{"role": "user", "content": request.message}]
            
            message = client.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=1000,
                messages=messages_list
            )
            
            response_text = message.content[0].text
            
        else:
            raise HTTPException(
                status_code=400,
                detail=f"Provider '{provider}' is not supported. Please use OpenAI or Anthropic."
            )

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
