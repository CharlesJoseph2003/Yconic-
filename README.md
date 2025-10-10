# Yconic - AI Assistant Desktop Application

A powerful desktop AI assistant built with **Electron**, **Next.js**, and **TypeScript**. Features a modern UI, secure API key management, and multi-service AI integration.

## 🚀 Features

- **Multi-Service AI Integration** - Connect to OpenAI, Anthropic, Google, and custom APIs
- **Desktop Application** - Native desktop experience with Electron
- **Modern UI** - Built with Next.js 14 and Tailwind CSS
- **Secure Storage** - API keys encrypted using OS-level security
- **Task Management** - Track and manage AI assistant tasks
- **Service Connectors** - Easy integration with external services
- **TypeScript** - Full type safety across the application

## 📋 Prerequisites

- Node.js 18+ and npm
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
│   │   ├── components/   # React components
│   │   ├── contexts/     # React contexts
│   │   ├── lib/          # Utilities and services
│   │   └── styles/       # Global styles
│   ├── electron/         # Electron main process
│   │   ├── main.js       # Main process entry
│   │   └── preload.js    # Preload script (IPC bridge)
│   └── backend/          # Backend Node.js process
│       └── src/          # Backend source code
├── .kiro/                # Kiro IDE configuration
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

## 📞 Support

For issues and questions:
- Open an issue on GitHub
- Check [TESTING.md](TESTING.md) for common problems
- Review [SECURITY.md](SECURITY.md) for security concerns

---

**Made with ❤️ using Next.js and Electron**