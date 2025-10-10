# Next.js Migration Testing Checklist

## Pre-Testing Setup

### Development Environment
- [ ] Install all dependencies: `npm install`
- [ ] Build backend: `npm run build:backend`
- [ ] Build frontend: `npm run build:frontend`
- [ ] Verify no TypeScript errors

### Start Development Server
```bash
npm run dev
```

This should start:
- Next.js dev server on http://localhost:3000
- Electron application window

## Manual Testing Checklist

### 1. Application Startup ✓
- [ ] Application window opens successfully
- [ ] No console errors on startup
- [ ] Initial route loads (redirects to /chat)
- [ ] Window size and position are correct
- [ ] Title bar displays correctly (macOS/Windows/Linux)

### 2. Navigation Testing ✓
- [ ] Click on "Chat" in sidebar - navigates to /chat
- [ ] Click on "Tasks" in sidebar - navigates to /tasks
- [ ] Click on "Connectors" in sidebar - navigates to /connectors
- [ ] Click on "API Keys" in sidebar - navigates to /api-keys
- [ ] Click on "Settings" in sidebar - navigates to /settings
- [ ] Active route is highlighted in sidebar
- [ ] Browser back/forward buttons work (if applicable)
- [ ] Direct URL navigation works in development

### 3. Chat Interface Testing ✓
- [ ] Chat interface renders correctly
- [ ] Welcome message displays when no tasks
- [ ] Text input field is functional
- [ ] "Send" button is clickable
- [ ] Microphone button toggles recording state
- [ ] Attachment button is present
- [ ] Can type message and press Enter to send
- [ ] Can type message and click Send button
- [ ] Messages appear in chat after sending
- [ ] Bot icon and user icon display correctly
- [ ] Task status badges show correct colors
- [ ] Scroll behavior works correctly
- [ ] Auto-scroll to bottom on new messages

### 4. Task Manager Testing ✓
- [ ] Task manager page renders
- [ ] Stats cards display correct counts
- [ ] Filter buttons work (All, Pending, In Progress, Completed)
- [ ] Tasks list displays correctly
- [ ] Task cards show all information
- [ ] Status icons display correctly
- [ ] Delete button works on tasks
- [ ] Empty state shows when no tasks match filter
- [ ] Task creation from chat appears in task list

### 5. Service Connectors Testing ✓
- [ ] Connectors page renders
- [ ] All service cards display
- [ ] Service icons render correctly
- [ ] Toggle switches work
- [ ] Enabling a connector updates UI
- [ ] Disabling a connector updates UI
- [ ] Connected/Not Connected badges update
- [ ] Service categories are organized correctly
- [ ] Hover effects work on cards

### 6. API Key Manager Testing ✓
- [ ] API Keys page renders
- [ ] Security notice displays
- [ ] "Add API Key" button works
- [ ] Add dialog opens correctly
- [ ] Service dropdown populates
- [ ] Can enter API key (masked)
- [ ] Can enter optional name
- [ ] "Save" button adds key
- [ ] Key appears in list after adding
- [ ] Eye icon toggles key visibility
- [ ] Copy button works
- [ ] Delete button removes key
- [ ] Empty state shows when no keys
- [ ] Key masking works correctly

### 7. Settings Page Testing ✓
- [ ] Settings page renders
- [ ] Placeholder content displays
- [ ] Layout is consistent with other pages

### 8. Layout and UI Components ✓
- [ ] Sidebar displays on all pages
- [ ] Header displays on all pages
- [ ] Search bar in header is present
- [ ] Notification bell shows badge
- [ ] Theme toggle dropdown works
- [ ] User menu dropdown works
- [ ] Window controls work (Electron only)
  - [ ] Minimize button
  - [ ] Maximize/Restore button
  - [ ] Close button
- [ ] "New Task" button in sidebar works
- [ ] Badge counts update correctly

### 9. State Management Testing ✓
- [ ] AppContext provides state to all components
- [ ] Adding a task updates global state
- [ ] Deleting a task updates global state
- [ ] Connector changes persist in state
- [ ] Theme changes apply immediately
- [ ] State persists during navigation
- [ ] No state loss on page refresh (if applicable)

### 10. Styling and Visual Consistency ✓
- [ ] All colors match design system
- [ ] Dark mode works correctly
- [ ] Light mode works correctly
- [ ] System theme detection works
- [ ] Hover states work on interactive elements
- [ ] Focus states are visible
- [ ] Transitions are smooth
- [ ] Icons render correctly
- [ ] Fonts load properly
- [ ] No layout shifts on load
- [ ] Responsive behavior (if applicable)

### 11. IPC Communication Testing (Electron)
- [ ] Window can communicate with main process
- [ ] Secure storage IPC handlers work
- [ ] Backend process starts correctly
- [ ] Backend IPC messages are received
- [ ] Task creation sends IPC message
- [ ] Connector updates send IPC messages
- [ ] API key operations use secure storage
- [ ] No IPC errors in console
- [ ] Timeout handling works

### 12. Error Handling Testing ✓
- [ ] Error boundary catches errors
- [ ] Error page displays correctly
- [ ] "Try again" button works
- [ ] "Go to home" button works
- [ ] 404 page displays for invalid routes
- [ ] "Go Back" button works on 404
- [ ] Console errors are meaningful
- [ ] No sensitive data in error messages

### 13. Performance Testing ✓
- [ ] Initial load time is acceptable
- [ ] Navigation between pages is fast
- [ ] No memory leaks during navigation
- [ ] Smooth scrolling in chat
- [ ] No lag when typing
- [ ] Task list renders quickly
- [ ] No frame drops in animations

### 14. Security Testing ✓
- [ ] Context isolation is enabled (check DevTools)
- [ ] Node.js integration is disabled
- [ ] No eval() or unsafe code execution
- [ ] API keys are not visible in DevTools
- [ ] Secure storage encryption works
- [ ] No sensitive data in localStorage
- [ ] CSP headers are set (production)
- [ ] XSS protection is active

### 15. Build and Production Testing
- [ ] Frontend builds without errors: `npm run build:frontend`
- [ ] Backend builds without errors: `npm run build:backend`
- [ ] Electron packages correctly: `npm run build:electron`
- [ ] Production build runs successfully
- [ ] Static export contains all pages
- [ ] Assets load correctly in production
- [ ] No development-only code in production
- [ ] Application size is reasonable

## Platform-Specific Testing

### macOS
- [ ] Application icon displays
- [ ] Menu bar integration works
- [ ] Keyboard shortcuts work
- [ ] Window controls (traffic lights) work
- [ ] Dock integration works

### Windows
- [ ] Application icon displays
- [ ] System tray integration works
- [ ] Keyboard shortcuts work
- [ ] Window controls work
- [ ] Installer works correctly

### Linux
- [ ] Application icon displays
- [ ] Desktop integration works
- [ ] Keyboard shortcuts work
- [ ] Window controls work
- [ ] Package installs correctly

## Regression Testing

### Features from Original App
- [ ] All original features still work
- [ ] No functionality was lost
- [ ] Performance is same or better
- [ ] UI looks the same or better
- [ ] All keyboard shortcuts work

## Known Issues

Document any issues found during testing:

1. **Issue**: [Description]
   - **Severity**: Critical/High/Medium/Low
   - **Steps to Reproduce**: [Steps]
   - **Expected**: [Expected behavior]
   - **Actual**: [Actual behavior]
   - **Status**: Open/In Progress/Fixed

## Test Results Summary

- **Total Tests**: [Number]
- **Passed**: [Number]
- **Failed**: [Number]
- **Blocked**: [Number]
- **Not Tested**: [Number]

## Sign-off

- [ ] All critical tests passed
- [ ] All high-priority tests passed
- [ ] Known issues documented
- [ ] Ready for production deployment

**Tested By**: _______________
**Date**: _______________
**Version**: _______________
