#!/bin/bash
# Setup Whisper.cpp for Voice AI
# This script downloads and installs Whisper.cpp

set -e

echo "🎤 Setting up Whisper.cpp for Voice AI..."
echo "=========================================="
echo ""

# Check if already installed
if [ -f "/opt/whisper/main" ]; then
    echo "✅ Whisper.cpp already installed"
    echo ""
    echo "To reinstall, run:"
    echo "  sudo rm -rf /opt/whisper"
    echo "  ./scripts/setup-whisper.sh"
    exit 0
fi

# Install dependencies
echo "📦 Installing dependencies..."
sudo apt-get update
sudo apt-get install -y build-essential git

# Clone whisper.cpp
echo "📥 Downloading Whisper.cpp..."
cd /tmp
rm -rf whisper.cpp
git clone https://github.com/ggerganov/whisper.cpp
cd whisper.cpp

# Build
echo "🔨 Building Whisper.cpp..."
make

# Download model
echo "📥 Downloading base.en model (~150MB)..."
bash ./models/download-ggml-model.sh base.en

# Install to /opt
echo "📦 Installing to /opt/whisper..."
sudo mkdir -p /opt/whisper
sudo cp -r * /opt/whisper/
sudo chown -R $USER:$USER /opt/whisper

# Test
echo ""
echo "🧪 Testing Whisper.cpp..."
/opt/whisper/main -m /opt/whisper/models/ggml-base.en.bin -f /opt/whisper/samples/jfk.wav

echo ""
echo "✅ Whisper.cpp installed successfully!"
echo ""
echo "📝 Add to .env:"
echo "  WHISPER_BINARY_PATH=/opt/whisper/main"
echo "  WHISPER_MODEL_PATH=/opt/whisper/models/ggml-base.en.bin"
echo ""
echo "🚀 Ready to use voice AI!"
