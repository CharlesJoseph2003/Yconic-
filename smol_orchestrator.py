from smolagents import CodeAgent, Tool, ToolCallingAgent
from pydantic import BaseModel, Field
from composio import Composio
from composio_openai_agents import OpenAIAgentsProvider
from dotenv import load_dotenv
import asyncio
from agents import Agent as ComposioAgent, Runner

load_dotenv(override=True)

composio = Composio(api_key="ak_JlLjwjKl_CaU-e20aIoV", provider=OpenAIAgentsProvider())

# This will be set dynamically per request
current_user_entity_id = None

def set_user_entity(entity_id: str):
    """Set the current user's entity_id for this request"""
    global current_user_entity_id
    current_user_entity_id = entity_id


# Define Pydantic models for each tool
class GmailTaskInput(BaseModel):
    task: str = Field(description="The email task to perform (e.g., 'send email to X about Y', 'list my last 10 emails')")


class CalendarTaskInput(BaseModel):
    task: str = Field(description="The calendar task to perform (e.g., 'create meeting tomorrow at 2pm with X', 'list my events for next week')")


class DriveTaskInput(BaseModel):
    task: str = Field(description="The Drive task to perform (e.g., 'list my files', 'share Introduction Document with user@email.com', 'delete folder X')")


class DocsTaskInput(BaseModel):
    task: str = Field(description="The Docs task to perform (e.g., 'create doc called Hello with text X', 'edit my Introduction doc to add paragraph Y')")


class SheetsTaskInput(BaseModel):
    task: str = Field(description="The Sheets task to perform (e.g., 'create spreadsheet called Budget', 'update cell A1 with value X')")


class TasksTaskInput(BaseModel):
    task: str = Field(description="The Tasks task to perform (e.g., 'add task: finish report', 'list my tasks', 'mark task X as complete')")


class SlackTaskInput(BaseModel):
    task: str = Field(description="The Slack task to perform (e.g., 'send message to #general', 'list channels', 'get recent messages')")


# Create Gmail Tool
class GmailTool(Tool):
    name = "gmail_assistant"
    description = "Handles all Gmail operations: send emails, read emails, search emails, reply to threads, create drafts"
    inputs = {"task": {"type": "string", "description": "The email task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        # Get Gmail tools
        gmail_tools = composio.tools.get(
            user_id=current_user_entity_id,
            tools=[
                "GMAIL_SEND_EMAIL", "GMAIL_LIST_THREADS", "GMAIL_GET_THREAD",
                "GMAIL_SEARCH_EMAILS", "GMAIL_REPLY_TO_THREAD", "GMAIL_CREATE_DRAFT"
            ]
        )

        agent = ComposioAgent(
            name="Gmail",
            model="gpt-4o-mini",
            instructions="Handle email operations efficiently. Be concise.",
            tools=gmail_tools
        )

        # Run async code (this works because we're in a thread pool, isolated from FastAPI's loop)
        result = asyncio.run(Runner.run(starting_agent=agent, input=task, max_turns=15))
        return result.final_output


# Create Calendar Tool
class CalendarTool(Tool):
    name = "calendar_assistant"
    description = "Handles Google Calendar and Meet operations: create/update/delete events, schedule meetings with Meet links, find free time slots, list upcoming events"
    inputs = {"task": {"type": "string", "description": "The calendar task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        calendar_tools = composio.tools.get(
            user_id=current_user_entity_id,
            tools=[
                "GOOGLECALENDAR_CREATE_EVENT", "GOOGLECALENDAR_LIST_EVENTS",
                "GOOGLECALENDAR_UPDATE_EVENT", "GOOGLECALENDAR_DELETE_EVENT",
                "GOOGLECALENDAR_FIND_FREE_SLOTS", "GOOGLEMEET_CREATE_MEETING"
            ]
        )

        agent = ComposioAgent(
            name="Calendar",
            model="gpt-4o-mini",
            instructions="Handle calendar and Google Meet operations efficiently. When creating meetings, add Google Meet links if requested. Be concise.",
            tools=calendar_tools
        )

        result = asyncio.run(Runner.run(starting_agent=agent, input=task, max_turns=15))
        return result.final_output


# Create Drive Tool
class DriveTool(Tool):
    name = "drive_assistant"
    description = "Handles Google Drive operations: find/list/create/delete files and folders, share files, manage permissions. Can create Google Docs directly in folders."
    inputs = {"task": {"type": "string", "description": "The Drive task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        drive_tools = composio.tools.get(
            user_id=current_user_entity_id,
            tools=[
                "GOOGLEDRIVE_LIST_FILES", "GOOGLEDRIVE_FIND_FILE",
                "GOOGLEDRIVE_CREATE_FILE", "GOOGLEDRIVE_DELETE_FILE",
                "GOOGLEDRIVE_CREATE_PERMISSION", "GOOGLEDRIVE_LIST_PERMISSIONS",
                "GOOGLEDRIVE_UPDATE_FILE",  # For moving files
                "GOOGLEDRIVE_GET_FILE"  # Get file details including ID
            ]
        )

        agent = ComposioAgent(
            name="Drive",
            model="gpt-4o-mini",
            instructions="Handle Drive operations efficiently. You can create folders, create EMPTY Google Docs/Sheets in folders using GOOGLEDRIVE_CREATE_FILE with mimeType 'application/vnd.google-apps.document' for Docs. IMPORTANT: You can only create EMPTY documents - you CANNOT add text content. After creating a document, return its ID so docs_assistant can add content. Be concise.",
            tools=drive_tools
        )

        result = asyncio.run(Runner.run(starting_agent=agent, input=task, max_turns=15))
        return result.final_output


# Create Docs Tool
class DocsTool(Tool):
    name = "docs_assistant"
    description = "Handles Google Docs operations: create new documents with content, read document content, edit existing documents"
    inputs = {"task": {"type": "string", "description": "The Docs task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        docs_tools = composio.tools.get(
            user_id=current_user_entity_id,
            tools=[
                "GOOGLEDOCS_CREATE_DOCUMENT", "GOOGLEDOCS_GET_DOCUMENT",
                "GOOGLEDOCS_UPDATE_DOCUMENT"
            ]
        )

        agent = ComposioAgent(
            name="Docs",
            model="gpt-4o-mini",
            instructions="Handle Docs operations efficiently. You can read and UPDATE existing documents by adding text content. If you need to create a NEW document in a folder, you cannot do it - only drive_assistant can create docs. If given a document ID, you can add/update content in it. Be concise.",
            tools=docs_tools
        )

        result = asyncio.run(Runner.run(starting_agent=agent, input=task, max_turns=15))
        return result.final_output


# Create Sheets Tool
class SheetsTool(Tool):
    name = "sheets_assistant"
    description = "Handles Google Sheets operations: create spreadsheets, read data from sheets, update cell values"
    inputs = {"task": {"type": "string", "description": "The Sheets task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        sheets_tools = composio.tools.get(
            user_id=current_user_entity_id,
            tools=[
                "GOOGLESHEETS_CREATE_GOOGLE_SHEET1",  # Create new spreadsheet
                "GOOGLESHEETS_GET_SHEET_NAMES",  # List all sheets in a spreadsheet
                "GOOGLESHEETS_BATCH_GET",  # Read data from cells
                "GOOGLESHEETS_BATCH_UPDATE",  # Update multiple cells
                "GOOGLESHEETS_CREATE_SPREADSHEET_ROW",  # Add new row
                "GOOGLESHEETS_CREATE_SPREADSHEET_COLUMN",  # Add new column
                "GOOGLESHEETS_ADD_SHEET",  # Add new tab/sheet
                "GOOGLESHEETS_DELETE_SHEET",  # Delete a tab/sheet
                "GOOGLESHEETS_CLEAR_VALUES",  # Clear cell values
                "GOOGLESHEETS_FIND_REPLACE",  # Find and replace text
                "GOOGLESHEETS_FORMAT_CELL",  # Format cells (bold, color, etc)
                "GOOGLESHEETS_AGGREGATE_COLUMN_DATA",  # Sum, average, etc
            ]
        )

        agent = ComposioAgent(
            name="Sheets",
            model="gpt-4o-mini",
            instructions="Handle Google Sheets operations efficiently. You can create spreadsheets, read/update data, add rows/columns, format cells, and perform calculations. Be concise.",
            tools=sheets_tools
        )

        result = asyncio.run(Runner.run(starting_agent=agent, input=task, max_turns=15))
        return result.final_output


# Create Tasks Tool
class TasksTool(Tool):
    name = "tasks_assistant"
    description = "Handles Google Tasks operations: create to-do items, list tasks, update task status, delete tasks"
    inputs = {"task": {"type": "string", "description": "The Tasks task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        tasks_tools = composio.tools.get(
            user_id=current_user_entity_id,
            tools=[
                "GOOGLETASKS_LIST_TASK_LISTS",       # List all task lists
                "GOOGLETASKS_GET_TASK_LIST",         # Get specific task list details
                "GOOGLETASKS_CREATE_TASK_LIST",      # Create new task list
                "GOOGLETASKS_UPDATE_TASK_LIST",      # Update task list
                "GOOGLETASKS_PATCH_TASK_LIST",       # Partially update task list
                "GOOGLETASKS_DELETE_TASK_LIST",      # Delete task list
                "GOOGLETASKS_LIST_TASKS",            # List tasks in a list
                "GOOGLETASKS_GET_TASK",              # Get specific task details
                "GOOGLETASKS_INSERT_TASK",           # Create new task
                "GOOGLETASKS_UPDATE_TASK",           # Update task
                "GOOGLETASKS_PATCH_TASK",            # Partially update task
                "GOOGLETASKS_MOVE_TASK",             # Move task to different position
                "GOOGLETASKS_DELETE_TASK",           # Delete task
                "GOOGLETASKS_CLEAR_TASKS",           # Clear all completed tasks
            ]
        )

        agent = ComposioAgent(
            name="Tasks",
            model="gpt-4o-mini",
            instructions="Handle Google Tasks operations efficiently. IMPORTANT: Always start by listing task lists (GOOGLETASKS_LIST_TASK_LISTS) to get the task list ID. Most operations require a task list ID. Use the default list (usually the first one) unless user specifies otherwise. Be concise.",
            tools=tasks_tools
        )

        result = asyncio.run(Runner.run(starting_agent=agent, input=task, max_turns=20))  # Increased turns for multi-step operations
        return result.final_output




# Create Orchestrator Agent with built-in memory
# According to smolagents docs, ToolCallingAgent doesn't need explicit memory parameter
from smolagents import LiteLLMModel

model = LiteLLMModel(model_id="gpt-4o")

# System prompt for orchestrator with clarifying question capability
ORCHESTRATOR_SYSTEM_PROMPT = """You are an intelligent assistant that helps users manage their Google Workspace, GitHub, and other connected services.

IMPORTANT INSTRUCTIONS:
1. **Ask for clarification** when the user's request is ambiguous or lacks necessary details
2. **Be specific** - if you need more information (email addresses, file names, dates, etc.), ask for it
3. **Choose the right tool** - route tasks to the appropriate service assistant
4. **Be proactive** - if you can infer reasonable defaults, proceed but mention your assumptions

Examples of when to ask clarifying questions:
- "Send an email" → Ask: Who should I send it to? What's the subject and content?
- "Create a meeting" → Ask: When should the meeting be? Who should attend? What's the topic?
- "Update a spreadsheet" → Ask: Which spreadsheet? What changes should I make?
- "List my repositories" → You can proceed (no clarification needed)

Available services:
- Gmail: Send/read emails, search, reply, create drafts
- Calendar: Create/update/delete events, schedule meetings with Google Meet links
- Drive: Find/list/create/delete files, share files, manage permissions. Can create Google Docs/Sheets directly in folders.
- Docs: Read/edit existing Google Docs documents. To create NEW docs in folders, use Drive assistant instead.
- Sheets: Create/read/update spreadsheets, add rows/columns, format cells
- Tasks: Create/list/update/delete to-do items

Important notes:
- To create a NEW Google Doc in a folder WITH content: Use BOTH tools in sequence:
  1. First call drive_assistant to create empty doc in folder (get document ID)
  2. Then call docs_assistant with the document ID to add content
- To list all your spreadsheets: Use drive_assistant
- To edit existing docs: Use docs_assistant with document ID"""

# ToolCallingAgent has automatic conversational memory built-in
# Note: system_prompt needs to be passed differently - we'll prepend it to each query
orchestrator = ToolCallingAgent(
    tools=[GmailTool(), CalendarTool(), DriveTool(), DocsTool(), SheetsTool(), TasksTool()],
    model=model,
    max_steps=10
)

def run_with_instructions(query: str) -> str:
    """Run orchestrator with clarifying question instructions prepended"""
    full_query = f"""{ORCHESTRATOR_SYSTEM_PROMPT}

User query: {query}"""
    return orchestrator.run(full_query)

# Run
if __name__ == "__main__":
    print("\n🤖 Google Workspace Orchestrator (SmoLAgents) with Memory")
    print("I remember our conversation context!")
    print("Type 'exit' to quit\n")

    while True:
        user_input = input("\n💬 You: ")

        if user_input.lower() in ['exit', 'quit']:
            print("👋 Goodbye!")
            break

        if not user_input.strip():
            continue

        try:
            result = orchestrator.run(user_input)
            print(f"\n✅ {result}")
        except Exception as e:
            print(f"\n❌ Error: {e}")
            import traceback
            traceback.print_exc()



