#!/bin/bash

echo "Setting up AI Assistant project..."

# Install dependencies for each package individually
echo "Installing shared module dependencies..."
cd packages/shared
npm install --no-package-lock
npm run build

echo "Installing backend dependencies..."
cd ../backend
npm install --no-package-lock

echo "Installing electron dependencies..."
cd ../electron
npm install --no-package-lock

echo "Installing frontend dependencies..."
cd ../frontend
npm install --no-package-lock

echo "Setup complete!"
