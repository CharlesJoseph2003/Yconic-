# Testing Guide - Yconic Integration

## Pre-Testing Setup

### 1. Check Python Dependencies
```bash
pip install -r requirements.txt
```

### 2. Check Frontend Dependencies
```bash
cd packages/frontend
npm install
```

### 3. Verify Environment Files

**Backend (root directory)**:
- File: `.env` (or environment variables)
- Required:
  - `COMPOSIO_API_KEY=ak_JlLjwjKl_CaU-e20aIoV`
  - OpenAI API key (if not in .env, add it)

**Frontend (packages/frontend)**:
- File: `.env.local`
- Required:
  - `NEXT_PUBLIC_BACKEND_URL=http://127.0.0.1:8000`
  - `NEXT_PUBLIC_OPENAI_API_KEY` (your key)

## Start Testing

### Phase 1: Backend Startup (2 minutes)

```bash
# From root directory
python fastapi_app.py
```

**Expected Output:**
```
INFO:     Uvicorn running on http://127.0.0.1:8000
INFO:     Application startup complete
```

**Verify Backend:**
1. Open http://127.0.0.1:8000 in browser
2. Should see JSON with:
   - `"message": "Google Workspace AI Assistant API"`
   - `"version": "2.0"`
   - List of endpoints

✅ **Backend is ready if you see the API info**

### Phase 2: Frontend Startup (2 minutes)

```bash
# New terminal
cd packages/frontend
npm run dev
```

**Expected Output:**
```
ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

**Verify Frontend:**
1. Open http://localhost:3000
2. Should see beautiful signup page with:
   - Bot icon
   - "Welcome to Yconic" heading
   - Email input field
   - "Get Started" button

✅ **Frontend is ready if you see the signup page**

### Phase 3: User Signup (1 minute)

1. Enter email: `test@example.com` (or your email)
2. Click "Get Started"
3. Should redirect to Chat page

**What to verify:**
- No errors in browser console (F12)
- URL changes to `/chat`
- Chat interface appears
- Welcome message shows

**Backend logs should show:**
```
POST /signup 200 OK
```

✅ **Signup works if redirected to chat**

### Phase 4: Connect Google Services (3 minutes)

1. Click "Connectors" in sidebar
2. Click "Google Services" tab
3. You should see 7 services:
   - Gmail
   - Google Calendar
   - Google Drive
   - Google Docs
   - Google Sheets
   - Google Tasks
   - Google Meet

**Test Gmail Connection:**
1. Click "Connect" on Gmail
2. OAuth popup should open
3. Sign in with Google account
4. Authorize the app
5. Popup closes automatically
6. Gmail shows "Connected" status

**Backend logs should show:**
```
POST /connect/gmail 200 OK
GET /services/test@example.com 200 OK
```

✅ **Connection works if service shows "Connected"**

**Repeat for at least 2 more services** (Calendar, Drive recommended)

### Phase 5: Chat Testing (5 minutes)

#### Test 1: Simple Email Query

1. Go to Chat page
2. Type: `List my last 5 emails`
3. Press Enter or click Send

**What should happen:**
- Your message appears immediately (right side, blue)
- Loading indicator appears (3 bouncing dots)
- Backend processes (may take 5-30 seconds)
- Response appears (left side, gray card)
- Response should list emails or ask for clarification

**Backend logs:**
```
POST /chat 200 OK
```

✅ **Chat works if you get a response**

#### Test 2: Create Calendar Event

Type: `Create a meeting tomorrow at 2pm titled "Team Sync"`

**Expected response:**
- Agent creates the event
- Returns success message with event details
- Or asks for clarification (e.g., "Which calendar?")

#### Test 3: Drive Operation

Type: `List my files in Drive`

**Expected response:**
- List of your Google Drive files
- Or message saying Drive is not connected (if you didn't connect it)

#### Test 4: Multi-turn Conversation

1. Type: `Send an email`
2. Agent should ask: "Who should I send it to?"
3. Reply: `Send it to john@example.com`
4. Agent should ask: "What should be the subject?"
5. Reply: `Subject: Hello, Content: Hi John!`
6. Agent should send the email

✅ **Multi-turn works if agent remembers context**

#### Test 5: New Chat

1. Click "New Chat" button (top right)
2. Chat history clears
3. Welcome message appears again
4. localStorage session_id is cleared

✅ **New Chat works if history clears**

### Phase 6: Error Handling (2 minutes)

#### Test Disconnected Service

1. Type: `Send an email to test@example.com`
2. If Gmail is disconnected, should get error message
3. Agent might suggest connecting Gmail

#### Test Backend Down

1. Stop backend (Ctrl+C in terminal)
2. Try sending a chat message
3. Should see error toast: "Failed to send message"
4. Error message in chat

✅ **Error handling works if you see error messages**

## Test Checklist

### Backend
- [ ] `python fastapi_app.py` starts without errors
- [ ] http://127.0.0.1:8000 shows API info
- [ ] No import errors
- [ ] Database `users.db` is created
- [ ] Logs show incoming requests

### Frontend
- [ ] `npm run dev` starts without errors
- [ ] http://localhost:3000 loads signup page
- [ ] No console errors (F12 → Console)
- [ ] Tailwind CSS loads (styled page)
- [ ] Can navigate between pages

### Integration
- [ ] Signup creates user in database
- [ ] Connect service opens OAuth popup
- [ ] Service shows "Connected" after auth
- [ ] Chat sends message to backend
- [ ] Backend returns response
- [ ] Response displays in chat
- [ ] New chat clears history
- [ ] Session persists on page refresh

### Services (Test at least 3)
- [ ] Gmail - List emails
- [ ] Calendar - Create event
- [ ] Drive - List files
- [ ] Docs - Create document
- [ ] Sheets - Create spreadsheet
- [ ] Tasks - Add task
- [ ] Meet - Create meeting

### User Experience
- [ ] Loading indicators show
- [ ] Error messages display
- [ ] Toast notifications work
- [ ] Smooth animations
- [ ] Dark mode works (toggle in settings)
- [ ] Responsive on mobile

## Common Issues & Solutions

### Issue: "Connection refused" in chat

**Solution:**
```bash
# Make sure backend is running
curl http://127.0.0.1:8000
# Should return JSON, not "connection refused"
```

### Issue: OAuth popup blocked

**Solution:**
- Allow popups in browser for localhost:3000
- Try again

### Issue: "User not found"

**Solution:**
```bash
# Clear browser storage
# F12 → Application → Storage → Clear storage
# Or clear localStorage manually
localStorage.clear()
```

### Issue: Agent takes too long

**Explanation:**
- First request may take 20-30 seconds
- Agent is processing your request through multiple tools
- Subsequent requests are faster

### Issue: Import errors in backend

**Solution:**
```bash
pip install --upgrade openai composio-openai-agents smolagents litellm fastapi databases
```

### Issue: "Module not found" in frontend

**Solution:**
```bash
cd packages/frontend
npm install
```

### Issue: Database locked

**Solution:**
```bash
# Stop all backend instances
# Delete and recreate database
rm users.db
python fastapi_app.py
```

## Performance Benchmarks

### Expected Response Times:

- **Signup:** < 1 second
- **Connect service:** 2-5 seconds (OAuth flow)
- **First chat message:** 15-30 seconds (cold start)
- **Subsequent messages:** 5-15 seconds
- **Simple queries:** 3-10 seconds

### If responses are too slow:

1. Check internet connection
2. Check Composio API status
3. Check OpenAI API status
4. Verify backend logs for errors

## Success Criteria

Your integration is working if:

✅ User can signup in < 10 seconds
✅ User can connect Gmail in < 2 minutes
✅ User can send chat message and get response
✅ Agent correctly routes to Gmail tool
✅ Response is accurate and helpful
✅ Session persists on refresh
✅ New chat clears history

## Next Steps After Testing

Once all tests pass:

1. **Try complex queries:**
   - "Create a doc called Project Plan, add a section about Timeline, then share it with team@company.com"
   - "Find my last email from Sarah and create a calendar event based on the meeting time she suggested"

2. **Test edge cases:**
   - Very long messages
   - Special characters
   - Multiple requests quickly
   - Disconnecting services mid-chat

3. **Optimize:**
   - Add caching
   - Improve error messages
   - Add retry logic
   - Implement streaming responses

## Debugging Tools

### Browser Console (F12)
- Check for JavaScript errors
- View network requests
- Inspect localStorage
- Check API responses

### Backend Logs
- Watch terminal for errors
- Check HTTP status codes
- Verify tool calls

### Database Inspection
```bash
sqlite3 users.db
.tables
SELECT * FROM users;
SELECT * FROM connections;
SELECT * FROM chat_sessions;
.quit
```

## Support

If you encounter issues:

1. Check console/terminal for errors
2. Verify environment variables
3. Ensure all dependencies installed
4. Review [INTEGRATION_GUIDE.md](./INTEGRATION_GUIDE.md)
5. Try restarting both servers

---

**Happy Testing!** 🚀

Test timestamp: Run tests after any code changes
Estimated total testing time: **15-20 minutes** for complete flow
