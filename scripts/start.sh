#!/bin/bash

# Yconic AI Assistant - Start Script (Unix/macOS/Linux)

echo "🚀 Starting Yconic AI Assistant..."

# Start Python backend
echo "📦 Starting Python backend..."
cd packages/backend
python3 run.py &
BACKEND_PID=$!
cd ../..

# Wait for backend to start
sleep 3

# Start frontend
echo "🎨 Starting frontend..."
cd packages/frontend
npm run dev &
FRONTEND_PID=$!
cd ../..

echo "✅ Yconic is running!"
echo "   Backend: http://127.0.0.1:8000"
echo "   Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for Ctrl+C
trap "echo '🛑 Stopping services...'; kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
