# AI Assistant Desktop Application

## Overview

This project is a standalone desktop application built using Electron and React, designed to function as an all-in-one AI agent. It allows users to interact via typing or talking, connecting to various microservices like Google and Stripe, and enabling users to bring their own API keys for other services. The application is designed for cross-platform compatibility, with downloadable versions for macOS and Windows, leveraging Electron's capabilities.

## Features

- **Conversational AI Interface**: Interact with the AI agent through a chat-like interface.
- **Task Management**: Create, track, and manage AI-driven tasks.
- **Microservices Integration**: Connect to external services (e.g., Google, Stripe) via configurable connectors.
- **Bring Your Own API Keys**: Securely store and manage API keys for various AI and third-party services.
- **Cross-Platform Compatibility**: Built with Electron for deployment on macOS and Windows.
- **Modular Architecture**: A monorepo structure separating frontend, backend, shared logic, and Electron-specific code for maintainability and scalability.
- **Secure by Design**: Implements best practices for Electron security, including context isolation, process sandboxing, and secure storage for sensitive data.

## Architecture

The application follows a modular monorepo architecture, comprising four main packages:

- **`frontend`**: The user interface, built with React, TypeScript, Tailwind CSS, and Vite.
- **`backend`**: A Node.js service (TypeScript) running in a separate process, handling business logic, agent capabilities, and microservice interactions.
- **`shared`**: A TypeScript module containing common types, utilities, and IPC message schemas used across the frontend and backend.
- **`electron`**: The main Electron process, responsible for the desktop application wrapper, secure storage, and IPC communication between the frontend and backend.

For a detailed architectural overview, please refer to the [System Design Document](system_design_document.md) and the [System Architecture Diagram](system_architecture.png).

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm (v8 or higher)

### Installation

1.  **Clone the repository:**
    ```bash
    git clone [repository-url]
    cd ai-assistant
    ```

2.  **Install dependencies:**
    The project uses a monorepo structure. Run the setup script to install all dependencies and build initial modules:
    ```bash
    ./setup.sh
    ```
    *Note: If `setup.sh` is not executable, run `chmod +x setup.sh` first.*

## Development

To run the application in development mode, use the provided development script:

```bash
./dev.sh
```

This script will:
- Build the `shared` module.
- Start the React frontend development server (typically on `http://localhost:5173`).
- Launch the Electron application in development mode, with developer tools open.

Press `Ctrl+C` in the terminal running `dev.sh` to stop all development servers.

## Building for Production

To create production-ready builds for various platforms, use the `build.sh` script:

```bash
./build.sh
```

This script will:
- Clean previous build artifacts.
- Install all dependencies.
- Build the `shared`, `backend`, and `frontend` modules for production.
- Use `electron-builder` to package the application for your current operating system (macOS, Windows, or Linux).

Production builds will be generated in the `dist/` directory at the project root.

### Specific Platform Builds

You can also build for specific platforms using the `electron` package scripts directly after running `./build.sh` once (or manually building `shared`, `backend`, `frontend`):

- **macOS**: `cd packages/electron && npm run dist:mac`
- **Windows**: `cd packages/electron && npm run dist:win`
- **Linux**: `cd packages/electron && npm run dist:linux`

## Security Considerations

- **Context Isolation**: Enabled for renderer processes to prevent direct access to Node.js APIs.
- **Process Sandboxing**: Renderer processes run in a sandboxed environment for enhanced security.
- **Secure Storage**: API keys and sensitive user data are stored using `electron-safe-storage`, leveraging the operating system's credential management system for encryption.
- **IPC Validation**: All inter-process communication between the renderer, main, and backend processes is designed with validation and sanitization to prevent injection attacks.
- **Content Security Policy (CSP)**: A strict CSP is implemented to mitigate cross-site scripting (XSS) and other content injection vulnerabilities.
- **Dependency Management**: Regular updates of all project dependencies are crucial to patch known security vulnerabilities.

## Future Enhancements

- **Persistent Secure Storage**: Implement actual persistent storage for encrypted API keys and user configurations.
- **Advanced Agent Capabilities**: Integrate more sophisticated AI models and agent orchestration logic.
- **Comprehensive Service Connectors**: Expand the range of supported microservices and provide more detailed configuration options.
- **User Authentication**: Implement a robust user authentication system.
- **Automated Testing**: Set up unit, integration, and end-to-end tests across all modules.
- **CI/CD Pipeline**: Establish a continuous integration and deployment pipeline for automated builds and releases.

## Contributing

Contributions are welcome! Please refer to the `CONTRIBUTING.md` (to be created) for guidelines.

## License

This project is licensed under the MIT License.

## Contact

For any questions or feedback, please contact the AI Assistant Team.
