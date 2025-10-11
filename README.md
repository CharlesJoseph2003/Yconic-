# Julie - Your Personal AI Assistant

A powerful AI assistant with **Electron** desktop app, **Next.js** frontend, and **Python FastAPI** backend. Features Google Workspace integration, secure API key management, and conversational AI with memory.

## 🚀 Features

### 🔑 Bring Your Own API Keys (BYOK)
- **Secure Key Management** - Store your own API keys with OS-level encryption
- **Multi-Provider Support** - OpenAI (GPT-4), Anthropic (Claude), Google AI (Gemini)
- **Real-time Validation** - Test connections before saving
- **Onboarding Wizard** - Guided setup for first-time users
- **Key Sanitization** - Automatic masking in logs and UI

### 🎯 Core Features
- **Desktop Application** - Native desktop experience with Electron
- **Modern UI** - Built with Next.js 14 and Tailwind CSS
- **Secure Storage** - API keys encrypted using OS-level security (Keychain/DPAPI/libsecret)
- **Task Management** - Track and manage your tasks
- **Service Connectors** - Easy integration with external services
- **TypeScript** - Full type safety across the application

## 📚 Documentation

- **[Quick Start Guide](./docs/guides/quick-start.md)** - Get started in minutes
- **[Integration Guide](./docs/guides/integration-guide.md)** - Detailed setup instructions
- **[Testing Guide](./docs/guides/testing-guide.md)** - How to test the application
- **[Architecture](./docs/architecture/)** - System architecture and design
- **[Full Documentation](./docs/README.md)** - Complete documentation index

## 📋 Prerequisites

- Node.js 18+ and npm
- Python 3.8+ and pip
- macOS, Windows, or Linux

## 🛠️ Installation

### Quick Start

```bash
# Install all dependencies
npm install

# Start development environment
npm run dev
```

This will start:
- Next.js dev server on http://localhost:3000
- Electron application window

### Manual Setup

```bash
# Install root dependencies
npm install

# Install workspace dependencies
npm run install:all

# Build backend
npm run build:backend

# Build frontend
npm run build:frontend
```

## 💻 Development

### Available Scripts

```bash
# Development
npm run dev                 # Start Next.js + Electron in development mode
npm run dev:frontend        # Start Next.js dev server only
npm run dev:electron        # Start Electron only
npm run dev:backend         # Build backend in watch mode

# Building
npm run build               # Build all packages
npm run build:frontend      # Build Next.js static export
npm run build:backend       # Build backend TypeScript
npm run build:electron      # Package Electron application

# Testing
npm test                    # Run tests (if configured)
npm run lint                # Run linters
```

## 📁 Project Structure

```
├── packages/
│   ├── frontend/          # Next.js application
│   │   ├── app/          # Next.js App Router pages
│   │   │   └── api-keys/ # API key management page
│   │   ├── components/   # React components
│   │   │   ├── ApiKeyManager.tsx      # Main API key UI
│   │   │   ├── OnboardingWizard.tsx   # First-run wizard
│   │   │   └── DataCleanup.tsx        # Key cleanup utility
│   │   ├── contexts/     # React contexts
│   │   ├── lib/          # Utilities and services
│   │   └── styles/       # Global styles
│   ├── electron/         # Electron main process
│   │   ├── main.js       # Main process entry
│   │   ├── preload.js    # Preload script (IPC bridge)
│   │   └── secureStorage.js  # Secure key storage
│   └── backend/          # Backend Node.js process
│       └── src/
│           ├── config/   # Provider configurations
│           ├── providers/    # AI provider implementations
│           ├── services/     # API key service
│           ├── utils/        # Validation & logging
│           └── errors/       # Error handling
├── .kiro/                # Kiro IDE configuration
│   └── specs/
│       └── byok-api-keys/   # BYOK feature spec
└── docs/                 # Documentation
```

## 🎨 Tech Stack

### Frontend
- **Next.js 14** - React framework with App Router
- **React 18** - UI library
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Lucide React** - Icons

### Desktop
- **Electron** - Desktop application framework
- **IPC Communication** - Secure process communication
- **Safe Storage** - OS-level encryption for sensitive data

### Backend
- **Node.js** - Runtime
- **TypeScript** - Type safety
- **Forked Process** - Isolated backend logic

## 🔒 Security

The application implements multiple security layers:

- ✅ **Context Isolation** - Electron renderer is isolated
- ✅ **No Node Integration** - Renderer has no direct Node.js access
- ✅ **Process Sandboxing** - Renderer runs in sandbox
- ✅ **Secure Storage** - API keys encrypted with OS keychain
- ✅ **IPC Validation** - All messages validated
- ✅ **CSP Headers** - Content Security Policy enforced

See [SECURITY.md](SECURITY.md) for detailed security information.

## 🧪 Testing

See [TESTING.md](TESTING.md) for the comprehensive testing checklist.

```bash
# Run manual tests
npm run dev

# Follow the testing checklist in TESTING.md
```

## 📦 Building for Production

### Build Static Export

```bash
npm run build:frontend
```

This creates a static export in `packages/frontend/out/`

### Package Electron App

```bash
npm run build:electron
```

This creates platform-specific installers in `packages/electron/dist/`

## 🚢 Deployment

### macOS
- DMG installer
- Signed and notarized (configure in `electron-builder`)

### Windows
- NSIS installer
- Portable executable

### Linux
- AppImage
- Debian package

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

MIT License - see [LICENSE](LICENSE) file for details

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- Desktop powered by [Electron](https://www.electronjs.org/)
- Icons from [Lucide](https://lucide.dev/)

## 🔑 API Key Management

The application supports Bring Your Own API Keys (BYOK) for:

- **OpenAI** - GPT-4, GPT-3.5 Turbo
- **Anthropic** - Claude 3 (Opus, Sonnet, Haiku)
- **Google AI** - Gemini Pro, Gemini Pro Vision

### Getting Started with BYOK

1. Navigate to Settings → API Keys
2. Follow the onboarding wizard (first time)
3. Click "Add API Key"
4. Select your provider
5. Paste your API key
6. Test the connection
7. Save and start using AI features!

See [BYOK_FEATURE_SUMMARY.md](BYOK_FEATURE_SUMMARY.md) for detailed documentation.

## � SDocumentation

Comprehensive documentation is available in the `/docs` folder:

- **[Documentation Index](./docs/README.md)** - Complete documentation overview
- **[MCP Integration](./docs/mcp-phases/)** - Model Context Protocol integration docs
- **[Feature Summaries](./docs/summaries/)** - Implementation summaries
- **[System Architecture](./docs/system_architecture.png)** - Visual architecture diagram
- **[Cleanup Summary](./docs/CLEANUP_SUMMARY.md)** - Project organization notes

## 📞 Support

For issues and questions:
- Open an issue on GitHub
- Check the [documentation](./docs/README.md) for detailed guides
- Review security best practices in the docs
- See MCP integration docs for connector help

---

**Made with ❤️ using Next.js and Electron**