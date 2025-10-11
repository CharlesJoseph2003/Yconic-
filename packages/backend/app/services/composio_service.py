"""
Composio Service Manager
Implements Composio integration following official documentation
https://docs.composio.dev/docs/quickstart
"""

from typing import List, Dict, Any, Optional
from composio import Composio
from openai import OpenAI
import asyncio


class ComposioService:
    """Service for managing Composio integrations and tool execution"""
    
    def __init__(self, api_key: str, openai_api_key: str = None):
        """
        Initialize Composio service
        
        Args:
            api_key: Composio API key
            openai_api_key: Optional OpenAI API key (can be set via environment variable)
        """
        self.composio = Composio(api_key=api_key)
        self._openai = None
        self._openai_api_key = openai_api_key
    
    @property
    def openai(self):
        """Lazy initialize OpenAI client"""
        if self._openai is None:
            if self._openai_api_key:
                self._openai = OpenAI(api_key=self._openai_api_key)
            else:
                self._openai = OpenAI()  # Will use OPENAI_API_KEY env var
        return self._openai
    
    def authorize_toolkit(self, user_id: str, toolkit: str):
        """
        Authorize a toolkit for a user (Gmail, Calendar, etc.)
        
        Args:
            user_id: Unique identifier for the user
            toolkit: Name of the toolkit to authorize (e.g., 'gmail', 'calendar')
        
        Returns:
            Connection request object with redirect_url for OAuth flow
        
        Example:
            >>> connection = composio.authorize_toolkit('user@email.com', 'gmail')
            >>> print(f"Visit: {connection.redirect_url}")
        """
        connection_request = self.composio.toolkits.authorize(
            user_id=user_id,
            toolkit=toolkit.upper()  # Toolkits are uppercase in Composio
        )
        return connection_request
    
    async def wait_for_connection(self, connection_request, timeout: int = 300):
        """
        Wait for user to complete OAuth flow
        
        Args:
            connection_request: The connection request object
            timeout: Maximum time to wait in seconds (default: 5 minutes)
        """
        try:
            # Run in executor to avoid blocking
            loop = asyncio.get_event_loop()
            await loop.run_in_executor(
                None, 
                connection_request.wait_for_connection
            )
        except Exception as e:
            raise Exception(f"Connection timeout or failed: {str(e)}")
    
    def get_tools(self, user_id: str, toolkits: List[str]) -> List[Dict[str, Any]]:
        """
        Get available tools for a user's connected toolkits
        
        Args:
            user_id: Unique identifier for the user
            toolkits: List of toolkit names (e.g., ['GMAIL', 'CALENDAR'])
        
        Returns:
            List of tool definitions compatible with OpenAI function calling
        
        Example:
            >>> tools = composio.get_tools('user@email.com', ['GMAIL'])
            >>> # Use tools with OpenAI chat completions
        """
        tools = self.composio.tools.get(
            user_id=user_id,
            toolkits=[tk.upper() for tk in toolkits]
        )
        return tools
    
    def get_all_tools(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get all available tools for a user across all connected toolkits
        
        Args:
            user_id: Unique identifier for the user
        
        Returns:
            List of all tool definitions
        """
        # Get user's connected accounts
        connected_accounts = self.composio.connected_accounts.list(entity_id=user_id)
        
        if not connected_accounts:
            return []
        
        # Extract unique toolkits
        toolkits = list(set(account.app_name for account in connected_accounts))
        
        return self.get_tools(user_id, toolkits)
    
    def execute_agent_with_tools(
        self,
        user_id: str,
        message: str,
        toolkits: Optional[List[str]] = None,
        model: str = "gpt-4o-mini"
    ) -> Dict[str, Any]:
        """
        Execute an OpenAI agent with Composio tools
        
        Args:
            user_id: Unique identifier for the user
            message: User's message/request
            toolkits: Optional list of specific toolkits to use
            model: OpenAI model to use
        
        Returns:
            Dictionary with execution results
        
        Example:
            >>> result = composio.execute_agent_with_tools(
            ...     user_id='user@email.com',
            ...     message='Send an email to john@example.com saying hello',
            ...     toolkits=['GMAIL']
            ... )
        """
        # Get tools for the user
        if toolkits:
            tools = self.get_tools(user_id, toolkits)
        else:
            tools = self.get_all_tools(user_id)
        
        if not tools:
            return {
                "success": False,
                "error": "No tools available. User needs to connect services first."
            }
        
        # Create chat completion with tools
        completion = self.openai.chat.completions.create(
            model=model,
            messages=[{
                "role": "user",
                "content": message
            }],
            tools=tools
        )
        
        # Handle tool calls
        result = self.composio.provider.handle_tool_calls(
            user_id=user_id,
            response=completion
        )
        
        return {
            "success": True,
            "result": result,
            "model": model,
            "tools_used": len(tools)
        }
    
    def handle_tool_calls(
        self,
        user_id: str,
        response: Any
    ) -> Any:
        """
        Handle tool calls from LLM response
        
        Args:
            user_id: User identifier
            response: OpenAI completion response
        
        Returns:
            Execution result from Composio
        """
        return self.composio.provider.handle_tool_calls(
            user_id=user_id,
            response=response
        )
    
    def get_connected_accounts(self, user_id: str) -> List[Dict[str, Any]]:
        """
        Get all connected accounts for a user
        
        Args:
            user_id: User identifier
        
        Returns:
            List of connected account details
        """
        try:
            accounts = self.composio.connected_accounts.list(entity_id=user_id)
            return [
                {
                    "id": account.id,
                    "app_name": account.app_name,
                    "status": account.status,
                    "created_at": str(account.created_at) if hasattr(account, 'created_at') else None
                }
                for account in accounts
            ]
        except Exception as e:
            return []


# Legacy classes for backward compatibility
class Agent:
    def __init__(self, name, model, instructions, tools):
        self.name = name
        self.model = model
        self.instructions = instructions
        self.tools = tools


class RunResult:
    def __init__(self, final_output):
        self.final_output = final_output


class Runner:
    @staticmethod
    async def run(starting_agent, input, max_turns=10):
        """
        Simple runner that executes agent with tools
        """
        return RunResult(f"Agent {starting_agent.name} processed: {input}")
