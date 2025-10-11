# Julie AI Assistant - Backend

FastAPI backend for the Julie AI Assistant with Google Workspace integration and Composio.

## Features

- 🔐 User authentication and management
- 🔗 OAuth integration with Google Workspace services
- 💬 Chat with conversation memory
- 🤖 AI-powered task orchestration
- 📊 Multi-service coordination

## Quick Start

### 1. Install Dependencies

```bash
cd packages/backend
pip3 install -r requirements.txt
```

### 2. Configure Environment

Create a `.env` file in the backend directory with the following variables:

```env
# API Configuration
OPENAI_API_KEY=your_openai_api_key_here
COMPOSIO_API_KEY=your_composio_api_key_here

# Server Settings
HOST=127.0.0.1
PORT=8000

# Database
DATABASE_URL=sqlite:///./data/users.db
```

### 3. Run the Server

Development mode:
```bash
python3 run.py
```

Or from the root directory:
```bash
npm run backend:start
```

The API will be available at `http://127.0.0.1:8000`

## Project Structure

```
packages/backend/
├── app/
│   ├── api/              # API route handlers
│   │   ├── auth.py       # Authentication endpoints
│   │   ├── chat.py       # Chat endpoints
│   │   ├── services.py   # Service connection endpoints
│   │   └── api_keys.py   # API key management
│   ├── models/           # Database models
│   ├── schemas/          # Pydantic schemas
│   ├── services/         # Business logic
│   ├── database/         # Database connection
│   ├── utils/            # Utility functions
│   ├── config.py         # Configuration
│   └── main.py           # FastAPI app
├── data/                 # Database files (gitignored)
│   └── users.db
├── logs/                 # Application logs (gitignored)
│   └── backend.log
├── tests/                # Test suite
│   ├── composio/         # Composio integration tests
│   └── README.md         # Testing documentation
├── .env                  # Environment variables (gitignored)
├── .gitignore            # Git ignore patterns
├── requirements.txt      # Python dependencies
├── README.md             # This file
└── run.py                # Entry point
```

## API Documentation

Once the server is running, visit:
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## Development

### Running in Development Mode

```bash
python run.py
```

Auto-reload is enabled by default in development.

### Running Tests

Run all tests:
```bash
pytest
```

Run with coverage:
```bash
pytest --cov=app tests/
```

See `tests/README.md` for more details.

## Key Technologies

- **FastAPI**: Modern, fast web framework for building APIs
- **SQLAlchemy**: SQL toolkit and ORM
- **Composio**: Multi-service integration platform
- **OpenAI**: AI model integration
- **python-socketio**: Real-time WebSocket communication
- **Pydantic**: Data validation using Python type annotations

## License

MIT
