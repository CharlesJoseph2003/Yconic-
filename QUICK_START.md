# Quick Start Guide - Yconic Integration

## Start the Application

### Option 1: Use Start Script (Windows)
```bash
# Double-click start.bat or run:
start.bat
```

### Option 2: Manual Start

**Terminal 1 - Backend:**
```bash
python fastapi_app.py
```

**Terminal 2 - Frontend:**
```bash
cd packages/frontend
npm run dev
```

## Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://127.0.0.1:8000

## First Time Setup (3 Steps)

### 1. Sign Up (30 seconds)
- Open http://localhost:3000
- Enter your email: `yourname@example.com`
- Click "Get Started"

### 2. Connect Services (2 minutes)
- Click "Connectors" in sidebar
- Click "Google Services" tab
- For each service you want:
  - Click "Connect" button
  - Sign in with Google in popup
  - Authorize the app
  - Popup closes automatically

**Recommended services to connect:**
- Gmail (for email)
- Google Calendar (for meetings)
- Google Drive (for files)

### 3. Start Chatting!
- Click "Chat" in sidebar
- Type your request
- Get instant results

## Example Queries

### Gmail
```
"Send an email to john@example.com with subject 'Meeting' and content 'Let's meet tomorrow'"
"List my last 10 emails"
"Search for emails from sarah@company.com"
```

### Calendar
```
"Create a meeting tomorrow at 2pm titled 'Project Review'"
"Show my calendar for next week"
"Find a free slot this week"
```

### Drive
```
"List my files"
"Create a folder called 'Project Files'"
"Share my Introduction doc with user@example.com"
```

### Docs
```
"Create a document called 'Meeting Notes' with content: [your text]"
"Read my Introduction document"
```

### Sheets
```
"Create a spreadsheet called 'Budget 2024'"
"Update cell A1 in my Budget spreadsheet with value 1000"
```

### Tasks
```
"Add a task: Finish the report by Friday"
"List my tasks"
"Mark 'Finish report' as complete"
```

## Features

✅ **Conversational Memory** - Continues previous conversation
✅ **Multi-Service** - Works across all Google services
✅ **Session History** - Saves chat sessions
✅ **Smart Routing** - Automatically picks the right tool
✅ **Clarifying Questions** - Asks for missing details

## Troubleshooting

### "Connection refused" error
- Make sure backend is running on port 8000
- Check: http://127.0.0.1:8000 (should show API info)

### Service not working
- Check if service is connected in Connectors page
- Reconnect the service if needed

### "User not found"
- Clear browser data (F12 → Application → Clear)
- Sign up again

## Tips

💡 **Be specific**: "Send email to john@example.com" works better than "send email"

💡 **Natural language**: Write as you would ask a person

💡 **Multi-step**: The agent can handle complex requests like "Create a doc, add text, then share it"

💡 **New chat**: Click "New Chat" to start fresh conversation

## What's Next?

- Try combining multiple services in one request
- Create complex workflows (e.g., "Schedule meeting and send calendar invite via email")
- Explore all connected services

## Need Help?

- Check [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md) for detailed docs
- View API docs: http://127.0.0.1:8000 (when backend running)
- Check console logs for errors

---

**You're all set! Start chatting with your AI assistant.**
