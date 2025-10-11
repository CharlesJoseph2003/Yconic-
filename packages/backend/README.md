# Yconic AI Assistant - Python Backend

FastAPI backend for the Yconic AI Assistant with Google Workspace integration.

## Features

- 🔐 User authentication and management
- 🔗 OAuth integration with Google Workspace services
- 💬 Chat with conversation memory
- 🤖 AI-powered task orchestration
- 📊 Multi-service coordination

## Quick Start

### 1. Install Dependencies

```bash
cd packages/backend/python
pip install -r requirements.txt
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your configuration
```

### 3. Run the Server

```bash
python run.py
```

The API will be available at `http://127.0.0.1:8000`

## Project Structure

```
packages/backend/python/
├── app/
│   ├── api/              # API route handlers
│   ├── models/           # Database models
│   ├── schemas/          # Pydantic schemas
│   ├── services/         # Business logic
│   ├── database/         # Database connection
│   ├── utils/            # Utility functions
│   ├── config.py         # Configuration
│   └── main.py           # FastAPI app
├── data/                 # Database files
├── tests/                # Tests
├── requirements.txt      # Python dependencies
├── .env.example          # Environment template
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

```bash
pytest
```

## Environment Variables

See `.env.example` for all available configuration options.

## License

MIT
