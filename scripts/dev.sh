#!/bin/bash

# Yconic AI Assistant - Development Script

echo "🔧 Starting Yconic in development mode..."

# Start Python backend in development mode
echo "📦 Starting Python backend (with auto-reload)..."
cd packages/backend/python
python3 run.py &
BACKEND_PID=$!
cd ../../..

# Wait for backend to start
sleep 3

# Start frontend in development mode
echo "🎨 Starting frontend (with hot reload)..."
cd packages/frontend
npm run dev &
FRONTEND_PID=$!
cd ../..

echo "✅ Development environment ready!"
echo "   Backend API: http://127.0.0.1:8000"
echo "   Backend Docs: http://127.0.0.1:8000/docs"
echo "   Frontend: http://localhost:3000"
echo ""
echo "📝 Changes will auto-reload"
echo "Press Ctrl+C to stop all services"

# Wait for Ctrl+C
trap "echo '🛑 Stopping services...'; kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
