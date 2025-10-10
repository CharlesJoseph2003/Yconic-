# AI Assistant Project Structure

This document outlines the complete project structure that has been set up for the desktop AI assistant application.

## Project Overview

The project follows a modular monorepo architecture with separate packages for different concerns:

```
ai-assistant/
├── packages/
│   ├── frontend/          # React frontend (UI)
│   ├── backend/           # Node.js backend (business logic)
│   ├── shared/            # Shared types and utilities
│   └── electron/          # Electron main process
├── package.json           # Root workspace configuration
├── setup.sh              # Setup script
└── PROJECT_STRUCTURE.md   # This file
```

## Package Details

### Frontend Package (`packages/frontend/`)
- **Technology**: React with Vite, TypeScript, Tailwind CSS
- **UI Components**: shadcn/ui, Lucide icons, Framer Motion
- **Purpose**: User interface and presentation layer
- **Key Features**:
  - Modern React setup with hooks and context
  - Responsive design with Tailwind CSS
  - Component library integration
  - Type-safe communication with backend

### Backend Package (`packages/backend/`)
- **Technology**: Node.js with TypeScript
- **Purpose**: Business logic, agent capabilities, task processing
- **Key Features**:
  - Runs as a separate forked process for performance
  - Handles AI agent logic and task execution
  - Manages service connector integrations
  - Type-safe IPC communication

### Shared Package (`packages/shared/`)
- **Technology**: TypeScript with Zod for validation
- **Purpose**: Common types, utilities, and constants
- **Key Features**:
  - Shared TypeScript interfaces and types
  - IPC message schemas and validation
  - Common utility functions
  - Constants and configuration

### Electron Package (`packages/electron/`)
- **Technology**: Electron with security best practices
- **Purpose**: Desktop application wrapper and system integration
- **Key Features**:
  - Secure main process with context isolation
  - Safe storage for API keys using `electron-safe-storage`
  - IPC bridge between frontend and backend
  - Cross-platform build configuration

## Security Architecture

The application implements several security measures:

1. **Context Isolation**: Renderer processes are isolated from Node.js APIs
2. **Process Sandboxing**: Renderer processes run in a sandboxed environment
3. **Secure Storage**: API keys stored using OS-provided encryption
4. **IPC Validation**: All inter-process communication is validated and sanitized
5. **Content Security Policy**: Strict CSP to prevent XSS attacks

## Development Workflow

### Scripts Available

From the root directory:
- `npm run dev`: Start development servers for frontend and Electron
- `npm run build`: Build all packages for production
- `npm run test`: Run tests across all packages
- `npm run lint`: Lint all packages

### Package-specific Scripts

Each package has its own development and build scripts:
- Frontend: `npm run dev` (Vite dev server)
- Backend: `npm run dev` (TypeScript watch mode)
- Electron: `npm run dev` (Electron development mode)
- Shared: `npm run build` (TypeScript compilation)

## Key Files

### Configuration Files
- `packages/frontend/vite.config.js` - Vite bundler configuration
- `packages/shared/tsconfig.json` - TypeScript configuration for shared module
- `packages/backend/tsconfig.json` - TypeScript configuration for backend
- `packages/electron/main.js` - Electron main process entry point

### Core Implementation Files
- `packages/shared/src/types.ts` - Shared TypeScript types and schemas
- `packages/shared/src/ipc.ts` - IPC message types and utilities
- `packages/backend/src/services/BackendService.ts` - Main backend service
- `packages/backend/src/ipc/IPCManager.ts` - Backend IPC handler
- `packages/electron/preload.js` - Secure IPC bridge for renderer

## Next Steps

The project structure is now ready for:

1. **Core UI Implementation**: Building the main application interface
2. **API Key Management**: Implementing secure storage and management
3. **Service Connectors**: Adding integrations for Google, Stripe, and custom APIs
4. **Agent Capabilities**: Implementing AI agent logic and task processing
5. **Cross-platform Building**: Setting up build pipelines for Mac and Windows

## Architecture Benefits

This structure provides:

- **Modularity**: Clear separation of concerns
- **Security**: Multiple layers of security protection
- **Scalability**: Easy to add new features and services
- **Maintainability**: Well-organized codebase with shared utilities
- **Type Safety**: End-to-end TypeScript coverage
- **Performance**: Separate processes prevent UI blocking

The foundation is solid and ready for the next phase of development.
