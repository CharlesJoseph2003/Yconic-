#!/bin/bash

# AI Assistant Build Script
# This script builds the entire application for production

set -e  # Exit on any error

echo "🚀 Building AI Assistant Desktop Application..."

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Function to print colored output
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed. Please install Node.js 18 or higher."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js version 18 or higher is required. Current version: $(node --version)"
    exit 1
fi

print_status "Node.js version: $(node --version)"

# Clean previous builds
print_status "Cleaning previous builds..."
rm -rf dist/
rm -rf packages/*/dist/
rm -rf packages/*/node_modules/.cache/

# Install dependencies
print_status "Installing dependencies..."
npm install --legacy-peer-deps

# Build shared module
print_status "Building shared module..."
cd packages/shared
npm run build
if [ $? -ne 0 ]; then
    print_error "Failed to build shared module"
    exit 1
fi
cd ../..
print_success "Shared module built successfully"

# Build backend
print_status "Building backend..."
cd packages/backend
npm run build
if [ $? -ne 0 ]; then
    print_error "Failed to build backend"
    exit 1
fi
cd ../..
print_success "Backend built successfully"

# Build frontend
print_status "Building frontend..."
cd packages/frontend
npm run build
if [ $? -ne 0 ]; then
    print_error "Failed to build frontend"
    exit 1
fi
cd ../..
print_success "Frontend built successfully"

# Build Electron app
print_status "Building Electron application..."
cd packages/electron

# Create assets directory if it doesn't exist
mkdir -p assets

# Create placeholder icons if they don't exist
if [ ! -f "assets/icon.png" ]; then
    print_warning "No icon.png found, creating placeholder..."
    # Create a simple placeholder icon (you should replace this with actual icons)
    echo "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==" | base64 -d > assets/icon.png
fi

# Build for current platform
PLATFORM=$(uname -s)
case $PLATFORM in
    Darwin*)
        print_status "Building for macOS..."
        npm run dist:mac
        ;;
    Linux*)
        print_status "Building for Linux..."
        npm run dist:linux
        ;;
    MINGW*|CYGWIN*|MSYS*)
        print_status "Building for Windows..."
        npm run dist:win
        ;;
    *)
        print_warning "Unknown platform: $PLATFORM. Building for all platforms..."
        npm run dist
        ;;
esac

if [ $? -ne 0 ]; then
    print_error "Failed to build Electron application"
    exit 1
fi

cd ../..
print_success "Electron application built successfully"

# Display build results
print_status "Build completed! Output files:"
if [ -d "dist" ]; then
    ls -la dist/
else
    print_warning "No dist directory found. Check packages/electron/dist/ for output files."
    if [ -d "packages/electron/dist" ]; then
        ls -la packages/electron/dist/
    fi
fi

print_success "🎉 AI Assistant build completed successfully!"
print_status "You can now distribute the application files from the dist/ directory."

# Optional: Create a simple installer script
cat > install.sh << 'EOF'
#!/bin/bash
echo "AI Assistant Installer"
echo "This would install the AI Assistant application."
echo "Implementation depends on your distribution method."
EOF

chmod +x install.sh
print_status "Created install.sh script for future use."
