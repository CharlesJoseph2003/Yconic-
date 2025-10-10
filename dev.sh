#!/bin/bash

# AI Assistant Development Script
# This script starts the development environment

set -e

echo "🔧 Starting AI Assistant Development Environment..."

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

print_status() {
    echo -e "${BLUE}[DEV]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Function to cleanup background processes
cleanup() {
    print_status "Cleaning up processes..."
    jobs -p | xargs -r kill
    exit 0
}

# Set up signal handlers
trap cleanup SIGINT SIGTERM

# Check if dependencies are installed
if [ ! -d "node_modules" ]; then
    print_status "Installing dependencies..."
    npm install --legacy-peer-deps
fi

# Build shared module for development
print_status "Building shared module..."
cd packages/shared
npm run build
cd ../..

# Start development servers in parallel
print_status "Starting development servers..."

# Start frontend development server
print_status "Starting frontend server on http://localhost:5173..."
cd packages/frontend
npm run dev &
FRONTEND_PID=$!
cd ../..

# Wait a moment for frontend to start
sleep 3

# Start Electron in development mode
print_status "Starting Electron application..."
cd packages/electron
NODE_ENV=development npm run dev &
ELECTRON_PID=$!
cd ../..

print_success "Development environment started!"
print_status "Frontend: http://localhost:5173"
print_status "Electron app should open automatically"
print_status "Press Ctrl+C to stop all servers"

# Wait for processes
wait $FRONTEND_PID $ELECTRON_PID
