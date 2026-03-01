#!/bin/bash

echo "🚀 Starting UrbanAI Command Center..."

# Check if MongoDB is running
if ! command -v mongosh &> /dev/null && ! docker ps | grep -q mongodb; then
    echo "⚠️  MongoDB not detected. Starting with Docker..."
    docker run -d -p 27017:27017 --name mongodb mongo:latest 2>/dev/null || docker start mongodb
    sleep 3
fi

# Start Backend
echo "Starting Backend on port 8001..."
cd backend
source venv/bin/activate 2>/dev/null || { echo "Run setup.sh first"; exit 1; }
uvicorn server:app --host 0.0.0.0 --port 8001 --reload &
BACKEND_PID=$!

# Wait for backend to start
sleep 3

# Start Frontend
echo "Starting Frontend on port 9000..."
cd ../frontend
PORT=9000 yarn start &
FRONTEND_PID=$!

echo ""
echo "==========================================="
echo "✅ UrbanAI Command Center is running!"
echo ""
echo "   Frontend: http://localhost:9000"
echo "   Backend:  http://localhost:8001"
echo ""
echo "   Demo login: commissioner / admin123"
echo "==========================================="
echo ""
echo "Press Ctrl+C to stop all services"

# Wait for interrupt
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT
wait
