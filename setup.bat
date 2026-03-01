@echo off
echo 🚀 UrbanAI Command Center - Setup Script
echo =========================================

REM Check prerequisites
where python >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Python is required but not installed.
    exit /b 1
)

where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Node.js is required but not installed.
    exit /b 1
)

where yarn >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo ❌ Yarn is required. Install with: npm install -g yarn
    exit /b 1
)

echo ✅ Prerequisites check passed

REM Setup Backend
echo.
echo 📦 Setting up Backend...
cd backend
python -m venv venv
call venv\Scripts\activate
pip install -r requirements.txt --quiet
echo ✅ Backend setup complete

REM Setup Frontend
echo.
echo 📦 Setting up Frontend...
cd ..\frontend
yarn install --silent
echo ✅ Frontend setup complete

echo.
echo =========================================
echo ✅ Setup Complete!
echo.
echo To run the application:
echo.
echo 1. Start MongoDB:
echo    docker run -d -p 27017:27017 --name mongodb mongo:latest
echo.
echo 2. Start Backend (Terminal 1):
echo    cd backend ^&^& venv\Scripts\activate ^&^& uvicorn server:app --port 8001 --reload
echo.
echo 3. Start Frontend (Terminal 2):
echo    cd frontend ^&^& set PORT=9000 ^&^& yarn start
echo.
echo 4. Open http://localhost:9000
echo.
echo Demo login: commissioner / admin123
echo =========================================
