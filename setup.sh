#!/bin/bash

echo "🚀 UrbanAI Command Center - Setup Script"
echo "========================================="

# Check prerequisites
command -v python3 >/dev/null 2>&1 || { echo "❌ Python 3 is required but not installed."; exit 1; }
command -v node >/dev/null 2>&1 || { echo "❌ Node.js is required but not installed."; exit 1; }
command -v yarn >/dev/null 2>&1 || { echo "❌ Yarn is required. Install with: npm install -g yarn"; exit 1; }

echo "✅ Prerequisites check passed"

# Setup Backend
echo ""
echo "📦 Setting up Backend..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt --quiet
echo "✅ Backend setup complete"

# Setup Frontend
echo ""
echo "📦 Setting up Frontend..."
cd ../frontend
yarn install --silent
echo "✅ Frontend setup complete"

echo ""
echo "========================================="
echo "✅ Setup Complete!"
echo ""
echo "To run the application:"
echo ""
echo "1. Start MongoDB:"
echo "   docker run -d -p 27017:27017 --name mongodb mongo:latest"
echo ""
echo "2. Start Backend (Terminal 1):"
echo "   cd backend && source venv/bin/activate && uvicorn server:app --port 8001 --reload"
echo ""
echo "3. Start Frontend (Terminal 2):"
echo "   cd frontend && PORT=9000 yarn start"
echo ""
echo "4. Open http://localhost:9000"
echo ""
echo "Demo login: commissioner / admin123"
echo "========================================="
