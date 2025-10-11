from smolagents import Tool, ToolCallingAgent, LiteLLMModel
from dotenv import load_dotenv

load_dotenv(override=True)

# This will be set dynamically per request
current_user_entity_id = None

def set_user_entity(entity_id: str):
    """Set the current user's entity_id for this request"""
    global current_user_entity_id
    current_user_entity_id = entity_id


# Simplified tools that return placeholder responses
class GmailTool(Tool):
    name = "gmail_assistant"
    description = "Handles all Gmail operations: send emails, read emails, search emails, reply to threads, create drafts"
    inputs = {"task": {"type": "string", "description": "The email task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        return f"Gmail assistant received task: {task}\n\nTo enable Gmail functionality, connect your Gmail account in the Connectors page. The agent will then be able to send emails, read your inbox, search messages, and more."


class CalendarTool(Tool):
    name = "calendar_assistant"
    description = "Handles Google Calendar and Meet operations: create/update/delete events, schedule meetings with Meet links"
    inputs = {"task": {"type": "string", "description": "The calendar task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        return f"Calendar assistant received task: {task}\n\nTo enable Calendar functionality, connect your Google Calendar in the Connectors page."


class DriveTool(Tool):
    name = "drive_assistant"
    description = "Handles Google Drive operations: find/list/create/delete files and folders, share files"
    inputs = {"task": {"type": "string", "description": "The Drive task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        return f"Drive assistant received task: {task}\n\nTo enable Drive functionality, connect your Google Drive in the Connectors page."


class DocsTool(Tool):
    name = "docs_assistant"
    description = "Handles Google Docs operations: create new documents with content, read document content"
    inputs = {"task": {"type": "string", "description": "The Docs task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        return f"Docs assistant received task: {task}\n\nTo enable Docs functionality, connect Google Docs in the Connectors page."


class SheetsTool(Tool):
    name = "sheets_assistant"
    description = "Handles Google Sheets operations: create spreadsheets, read data from sheets, update cell values"
    inputs = {"task": {"type": "string", "description": "The Sheets task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        return f"Sheets assistant received task: {task}\n\nTo enable Sheets functionality, connect Google Sheets in the Connectors page."


class TasksTool(Tool):
    name = "tasks_assistant"
    description = "Handles Google Tasks operations: create to-do items, list tasks, update task status"
    inputs = {"task": {"type": "string", "description": "The Tasks task to perform"}}
    output_type = "string"

    def forward(self, task: str) -> str:
        return f"Tasks assistant received task: {task}\n\nTo enable Tasks functionality, connect Google Tasks in the Connectors page."


# Create orchestrator
model = LiteLLMModel(model_id="gpt-4o")

ORCHESTRATOR_SYSTEM_PROMPT = """You are an intelligent assistant that helps users manage their Google Workspace services.

When the user asks you to do something, route it to the appropriate tool:
- Gmail operations (emails) → gmail_assistant
- Calendar operations (events, meetings) → calendar_assistant
- Drive operations (files, folders) → drive_assistant
- Docs operations (documents) → docs_assistant
- Sheets operations (spreadsheets) → sheets_assistant
- Tasks operations (to-do items) → tasks_assistant

If the user's request is unclear, ask for clarification before calling a tool."""

orchestrator = ToolCallingAgent(
    tools=[GmailTool(), CalendarTool(), DriveTool(), DocsTool(), SheetsTool(), TasksTool()],
    model=model,
    max_steps=10
)

def run_with_instructions(query: str) -> str:
    """Run orchestrator with system prompt"""
    full_query = f"""{ORCHESTRATOR_SYSTEM_PROMPT}

User query: {query}"""
    return orchestrator.run(full_query)
