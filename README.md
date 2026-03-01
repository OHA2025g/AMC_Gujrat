# UrbanAI Command Center - Local Setup

## Prerequisites
- Node.js 18+ and Yarn
- Python 3.10+
- MongoDB (local or Docker)

## Quick Start

### 1. Start MongoDB (if not running)
```bash
# Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest

# Or install MongoDB locally
```

### 2. Setup Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Setup Frontend
```bash
cd frontend
yarn install
```

### 4. Run the Application
```bash
# Terminal 1 - Backend (runs on port 8001)
cd backend
source venv/bin/activate
uvicorn server:app --host 0.0.0.0 --port 8001 --reload

# Terminal 2 - Frontend (runs on port 9000)
cd frontend
PORT=9000 yarn start
```

### 5. Access the Application
Open http://localhost:9000

### Demo Credentials
- **Commissioner**: username: `commissioner`, password: `admin123`
- **Department Head**: username: `grievance_head`, password: `dept123`

## Project Structure
```
urbanai-dashboard/
├── backend/
│   ├── server.py          # FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── .env              # Environment variables
├── frontend/
│   ├── src/              # React source code
│   ├── package.json      # Node dependencies
│   └── .env              # Frontend environment
└── README.md
```

## Features
- 13 Department Dashboards
- Role-based Authentication
- Real-time Data Simulation
- Drill-down Navigation (City → Zone → Block → Nagar → Area → Road)
- AI Insights & Recommendations
- Dark Tactical Command Center Theme
