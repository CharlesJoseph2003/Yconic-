# Design Document: Next.js Migration for Electron AI Assistant

## Overview

This design document outlines the technical approach for migrating the existing Electron + React desktop AI assistant to use Next.js as the React framework. The migration will use Next.js's App Router with static export mode, which is ideal for Electron applications. The architecture will maintain the existing security model, monorepo structure, and IPC communication patterns while leveraging Next.js's improved routing, developer experience, and code organization capabilities.

## Architecture

### High-Level Architecture

The migrated application will maintain the three-process architecture:

1. **Electron Main Process** - Manages windows, lifecycle, and IPC
2. **Next.js Renderer Process** - UI layer built with Next.js (static export)
3. **Backend Node.js Process** - Business logic and agent capabilities

```
┌─────────────────────────────────────────────────────────────┐
│                    Electron Main Process                     │
│  ┌────────────┐  ┌──────────────┐  ┌──────────────────┐   │
│  │   Window   │  │ IPC Handlers │  │  Secure Storage  │   │
│  │ Management │  │              │  │                  │   │
│  └────────────┘  └──────────────┘  └──────────────────┘   │
└─────────────────────────────────────────────────────────────┘
           │                    │                    │
           ▼                    ▼                    ▼
┌─────────────────────────────────────────────────────────────┐
│              Next.js Renderer (Static Export)                │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  App Router                                           │  │
│  │  ├── app/                                             │  │
│  │  │   ├── layout.tsx (Root Layout with AppProvider)   │  │
│  │  │   ├── page.tsx (Redirect to /chat)                │  │
│  │  │   ├── chat/page.tsx                               │  │
│  │  │   ├── tasks/page.tsx                              │  │
│  │  │   ├── connectors/page.tsx                         │  │
│  │  │   ├── api-keys/page.tsx                           │  │
│  │  │   └── settings/page.tsx                           │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Components (Existing)                                │  │
│  │  ├── Layout.tsx                                       │  │
│  │  │   ├── Header.tsx                                   │  │
│  │  │   └── Sidebar.tsx                                  │  │
│  │  ├── ChatInterface.tsx                                │  │
│  │  ├── TaskManager.tsx                                  │  │
│  │  ├── ServiceConnectors.tsx                            │  │
│  │  └── ApiKeyManager.tsx                                │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Preload Script (IPC Bridge)                          │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
           │
           ▼
┌─────────────────────────────────────────────────────────────┐
│              Backend Node.js Process (Forked)                │
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────┐  │
│  │  Agent Core  │  │  Microservice│  │  Business Logic │  │
│  │              │  │  Connectors  │  │                 │  │
│  └──────────────┘  └──────────────┘  └─────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### Next.js Configuration Strategy

**Static Export Mode**: Next.js will be configured with `output: 'export'` to generate static HTML/CSS/JS files that Electron can load directly. This approach:
- Eliminates the need for a Next.js server in production
- Provides fast, reliable loading in Electron
- Maintains compatibility with Electron's security model
- Simplifies the build and distribution process

**App Router**: We'll use Next.js 13+ App Router for:
- File-based routing with the `app/` directory
- Improved layouts and nested routing
- Better code organization with colocation
- Server Components (rendered at build time for static export)

## Components and Interfaces

### 1. Project Structure

```
packages/
├── frontend/                    # Next.js application
│   ├── app/
│   │   ├── layout.tsx          # Root layout with AppProvider
│   │   ├── page.tsx            # Home page (redirects to /chat)
│   │   ├── chat/
│   │   │   └── page.tsx        # Chat interface page
│   │   ├── tasks/
│   │   │   └── page.tsx        # Task manager page
│   │   ├── connectors/
│   │   │   └── page.tsx        # Service connectors page
│   │   ├── api-keys/
│   │   │   └── page.tsx        # API key manager page
│   │   └── settings/
│   │       └── page.tsx        # Settings page
│   ├── components/             # Existing React components
│   │   ├── Layout.tsx
│   │   ├── Header.tsx
│   │   ├── Sidebar.tsx
│   │   ├── ChatInterface.tsx
│   │   ├── TaskManager.tsx
│   │   ├── ServiceConnectors.tsx
│   │   └── ApiKeyManager.tsx
│   ├── contexts/
│   │   └── AppContext.tsx      # Existing context
│   ├── lib/
│   │   └── electronService.ts  # IPC communication utilities
│   ├── styles/
│   │   └── globals.css         # Global styles
│   ├── public/                 # Static assets
│   ├── next.config.js          # Next.js configuration
│   ├── tsconfig.json
│   └── package.json
├── electron/                    # Electron main process
│   ├── main.js                 # Updated to load Next.js
│   ├── preload.js              # IPC bridge (unchanged)
│   ├── ipc.ts                  # IPC handlers (unchanged)
│   └── package.json
└── backend/                     # Backend process (unchanged)
    ├── src/
    ├── dist/
    └── package.json
```

### 2. Next.js Configuration

**next.config.js**:
```javascript
/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',              // Static export for Electron
  distDir: 'out',                // Output directory
  images: {
    unoptimized: true,           // Required for static export
  },
  trailingSlash: true,           // Better compatibility with file:// protocol
  // Disable features not compatible with static export
  experimental: {
    appDir: true,
  },
}

module.exports = nextConfig
```

### 3. Root Layout Component

**app/layout.tsx**:
```typescript
import { AppProvider } from '@/contexts/AppContext'
import { Layout } from '@/components/Layout'
import '@/styles/globals.css'

export const metadata = {
  title: 'AI Assistant',
  description: 'Desktop AI Assistant Application',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>
        <AppProvider>
          <Layout>
            {children}
          </Layout>
        </AppProvider>
      </body>
    </html>
  )
}
```

### 4. Page Components

Each route will have a simple page component that renders the corresponding feature component:

**app/chat/page.tsx**:
```typescript
import { ChatInterface } from '@/components/ChatInterface'

export default function ChatPage() {
  return <ChatInterface />
}
```

Similar structure for tasks, connectors, api-keys, and settings pages.

### 5. Updated Layout Component

The existing Layout component will be modified to use Next.js Link components for navigation:

```typescript
'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Header } from './Header'
import { Sidebar } from './Sidebar'

export function Layout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  
  return (
    <div className="flex h-screen">
      <Sidebar currentPath={pathname} />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  )
}
```

### 6. Updated Sidebar Component

The Sidebar will use Next.js Link components:

```typescript
'use client'

import Link from 'next/link'

const navItems = [
  { path: '/chat', label: 'Chat', icon: '💬' },
  { path: '/tasks', label: 'Tasks', icon: '✓' },
  { path: '/connectors', label: 'Connectors', icon: '🔌' },
  { path: '/api-keys', label: 'API Keys', icon: '🔑' },
  { path: '/settings', label: 'Settings', icon: '⚙️' },
]

export function Sidebar({ currentPath }: { currentPath: string }) {
  return (
    <aside className="w-64 bg-sidebar">
      <nav>
        {navItems.map((item) => (
          <Link
            key={item.path}
            href={item.path}
            className={currentPath === item.path ? 'active' : ''}
          >
            <span>{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  )
}
```

### 7. Electron Main Process Updates

**main.js** will be updated to handle Next.js in both dev and production:

```javascript
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
    },
  })

  if (process.env.NODE_ENV === 'development') {
    // Development: Connect to Next.js dev server
    mainWindow.loadURL('http://localhost:3000')
    mainWindow.webContents.openDevTools()
  } else {
    // Production: Load static Next.js export
    mainWindow.loadFile(path.join(__dirname, '../frontend/out/index.html'))
  }
}
```

## Data Models

No changes to existing data models. All TypeScript interfaces and types will be preserved:

- User models
- Task models
- Service connector configurations
- API key storage structures
- IPC message types

## Error Handling

### Next.js Error Boundaries

Implement error boundaries for graceful error handling:

**app/error.tsx**:
```typescript
'use client'

export default function Error({
  error,
  reset,
}: {
  error: Error
  reset: () => void
}) {
  return (
    <div className="error-container">
      <h2>Something went wrong!</h2>
      <button onClick={() => reset()}>Try again</button>
    </div>
  )
}
```

### IPC Error Handling

Maintain existing IPC error handling patterns:
- Timeout handling for backend requests
- Validation errors for secure storage
- Network errors for microservice connectors

## Testing Strategy

### Manual Testing Checklist

1. **Routing and Navigation**
   - Verify all routes load correctly
   - Test navigation between pages
   - Verify browser back/forward buttons work
   - Test direct URL access to each route

2. **Component Functionality**
   - Test chat interface interactions
   - Verify task CRUD operations
   - Test service connector configuration
   - Verify API key management

3. **IPC Communication**
   - Test secure storage operations
   - Verify backend process communication
   - Test microservice connector invocations

4. **Build and Distribution**
   - Test development mode startup
   - Verify production build completes
   - Test packaged Electron app on target platforms

5. **Security Validation**
   - Verify context isolation is enabled
   - Confirm Node.js integration is disabled
   - Test CSP compliance
   - Verify secure storage encryption

### Development Testing

- Use Next.js dev server hot reload for rapid iteration
- Test Electron integration frequently during development
- Verify IPC communication after each major change

## Migration Steps Overview

1. **Setup Next.js in frontend package**
   - Install Next.js and dependencies
   - Create next.config.js with static export
   - Set up App Router directory structure

2. **Migrate components to Next.js structure**
   - Create page components for each route
   - Update Layout to use Next.js navigation
   - Migrate context providers to root layout

3. **Update Electron main process**
   - Modify window loading logic for Next.js
   - Update development and production paths
   - Test IPC communication compatibility

4. **Update build scripts**
   - Configure Next.js build in package.json
   - Update Electron build to include Next.js output
   - Test end-to-end build process

5. **Testing and validation**
   - Manual testing of all features
   - Verify security measures
   - Test on target platforms

## Technical Considerations

### Static Export Limitations

Next.js static export has some limitations:
- No server-side rendering at runtime (only at build time)
- No API routes (not needed - we use IPC)
- No dynamic routes with getStaticPaths (not needed for our use case)
- No Image Optimization (must use unoptimized: true)

These limitations don't affect our use case since:
- We're building a desktop app, not a web app
- All data fetching happens via IPC, not API routes
- Our routes are static and predefined
- Image optimization can be handled at build time

### Performance Considerations

- Next.js static export provides fast initial load times
- Code splitting by route reduces bundle size
- Electron's local file access is faster than network requests
- No server overhead in production

### Security Considerations

- Static export eliminates server-side attack vectors
- Maintains existing Electron security model
- No changes to IPC security patterns
- CSP remains compatible with static files

## Dependencies

### New Dependencies

```json
{
  "next": "^14.0.0",
  "react": "^18.2.0",
  "react-dom": "^18.2.0"
}
```

### Development Dependencies

```json
{
  "@types/node": "^20.0.0",
  "@types/react": "^18.2.0",
  "@types/react-dom": "^18.2.0",
  "typescript": "^5.0.0"
}
```

All existing dependencies remain unchanged.
