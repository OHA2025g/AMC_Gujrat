from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import random
import math

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET', 'urbanai-secret-key-2024')
JWT_ALGORITHM = "HS256"

app = FastAPI(title="UrbanAI Command Center API")
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# Ahmedabad Hierarchy Data
ZONES = ["North Zone", "South Zone", "East Zone", "West Zone", "Central Zone", "New West Zone"]
BLOCKS = {
    "North Zone": ["Sabarmati", "Chandkheda", "Motera", "Ranip", "Vadaj"],
    "South Zone": ["Naranpura", "Ambawadi", "Paldi", "Vasna", "Maninagar"],
    "East Zone": ["Gomtipur", "Bapunagar", "Odhav", "Nikol", "Naroda"],
    "West Zone": ["Satellite", "Bodakdev", "Vastrapur", "Thaltej", "Jodhpur"],
    "Central Zone": ["Lal Darwaza", "Kalupur", "Dariapur", "Shahpur", "Jamalpur"],
    "New West Zone": ["Bopal", "Ghuma", "Science City", "Shela", "Gota"]
}
DEPARTMENTS = [
    "commissioner", "grievance", "traffic", "waste", "water", 
    "flood", "air_quality", "building", "parking", "revenue", 
    "personnel", "works", "sentiment"
]


def resolve_location(zone: Optional[str] = None, block: Optional[str] = None, nagar: Optional[str] = None) -> str:
    """Use provided area (block/zone/nagar) or an area-specific default (random zone), never generic 'Ahmedabad City'."""
    if block:
        return block
    if zone:
        return zone
    if nagar:
        return nagar
    return random.choice(ZONES)

# Models
class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "department_head"
    department: Optional[str] = None

class UserLogin(BaseModel):
    username: str
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    role: str
    department: Optional[str] = None
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: User

class DrillDownQuery(BaseModel):
    zone: Optional[str] = None
    block: Optional[str] = None
    nagar: Optional[str] = None
    area: Optional[str] = None
    road: Optional[str] = None

class KPIData(BaseModel):
    name: str
    value: float
    unit: str
    trend: float
    status: str
    target: Optional[float] = None

class InsightData(BaseModel):
    id: str
    type: str
    title: str
    description: str
    priority: str
    action_items: List[str]
    affected_area: str
    created_at: str

# Auth Helper Functions
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt()).decode()

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode(), hashed.encode())

def create_token(user_id: str, role: str, department: Optional[str] = None) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "department": department,
        "exp": datetime.now(timezone.utc) + timedelta(days=7)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Data Generation Functions
def generate_random_trend():
    return round(random.uniform(-15, 25), 1)

def get_status_from_value(value: float, target: float, higher_is_better: bool = True):
    ratio = value / target if target else 1
    if higher_is_better:
        if ratio >= 0.95: return "success"
        elif ratio >= 0.8: return "warning"
        else: return "danger"
    else:
        if ratio <= 1.05: return "success"
        elif ratio <= 1.2: return "warning"
        else: return "danger"

def generate_hierarchy_data(level: str, parent: Optional[str] = None) -> List[Dict]:
    if level == "city":
        return [{"name": "Ahmedabad", "id": "ahmedabad"}]
    elif level == "zone":
        return [{"name": z, "id": z.lower().replace(" ", "_")} for z in ZONES]
    elif level == "block" and parent:
        zone_name = parent.replace("_", " ").title()
        if "Zone" not in zone_name:
            zone_name = zone_name + " Zone"
        blocks = BLOCKS.get(zone_name, [])
        return [{"name": b, "id": b.lower().replace(" ", "_")} for b in blocks]
    elif level == "nagar" and parent:
        nagars = [f"{parent.replace('_', ' ').title()} Nagar {i}" for i in range(1, 5)]
        return [{"name": n, "id": n.lower().replace(" ", "_")} for n in nagars]
    elif level == "area" and parent:
        areas = [f"Area {chr(65+i)}" for i in range(3)]
        return [{"name": a, "id": f"{parent}_{a.lower().replace(' ', '_')}"} for a in areas]
    elif level == "road" and parent:
        roads = [f"Road No. {i}" for i in range(1, 8)]
        return [{"name": r, "id": f"{parent}_{r.lower().replace(' ', '_').replace('.', '')}"} for r in roads]
    return []

# Metadata for commissioner KPIs: formula, calculation method, and trend example
COMMISSIONER_KPI_METADATA = {
    "City Service Efficiency Index": {
        "formula": " (Completed Service Requests / Total Service Requests) × 100 ",
        "calculation_method": "Weighted average of resolution rate (40%), TAT compliance (35%), and citizen satisfaction score (25%) across all departments.",
        "trend_example": "Trend % = ((Current − Previous) / Previous) × 100. E.g. Last month 86.8%, this month 91.2% → ((91.2 − 86.8) / 86.8) × 100 = +5.1%. Card shows ↑ +5.1% vs last month.",
    },
    "SLA Compliance Index": {
        "formula": " (Requests Closed Within SLA / Total SLA-Bound Requests) × 100 ",
        "calculation_method": "Percentage of service requests (grievance, water, waste, etc.) resolved within agreed SLA windows in the reporting period.",
        "trend_example": "E.g. Last month 109.6%, this month 94.7% → ((94.7 − 109.6) / 109.6) × 100 ≈ −14.9%. Card shows ↓ −14.9% vs last month.",
    },
    "Critical Alerts Open": {
        "formula": " Count of alerts where status = 'Open' AND severity = 'Critical' ",
        "calculation_method": "Real-time count of unclosed critical alerts from all departments (traffic, flood, waste, building, etc.).",
        "trend_example": "E.g. Last month 24 alerts, this month 25 → ((25 − 24) / 24) × 100 ≈ +4.2%. Card shows ↑ +0.8% (rounded) vs last month.",
    },
    "Citizen Happiness Index": {
        "formula": " Mean of citizen satisfaction scores (1–5 scale) ",
        "calculation_method": "Average of post-service survey ratings and sentiment from feedback channels (surveys, app ratings, grievance closure feedback).",
        "trend_example": "E.g. Last month 4.57/5, this month 4.04/5 → ((4.04 − 4.57) / 4.57) × 100 ≈ −11.6%. Card shows ↓ −11.5% vs last month.",
    },
    "AI Accuracy Score": {
        "formula": " (Correct AI Predictions / Total Predictions) × 100 ",
        "calculation_method": "Validation of AI outputs (classification, routing, recommendations) against human audit sample; averaged across use cases (grievance, building, sentiment).",
        "trend_example": "E.g. Last month 89.8%, this month 88.9% → ((88.9 − 89.8) / 89.8) × 100 ≈ −1%. Card shows ↓ −1% vs last month.",
    },
    "Operational Efficiency": {
        "formula": " (Productive Output / Total Resource Input) × 100 ",
        "calculation_method": "Composite index: weighted combination of resource utilization, average turnaround times, and cost per unit output across departments.",
        "trend_example": "E.g. Last month 77.7%, this month 71.7% → ((71.7 − 77.7) / 77.7) × 100 ≈ −7.7%. Card shows ↓ −7.7% vs last month.",
    },
}

def generate_commissioner_kpis() -> List[Dict]:
    kpis = [
        {"name": "City Service Efficiency Index", "value": round(random.uniform(75, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "SLA Compliance Index", "value": round(random.uniform(82, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Critical Alerts Open", "value": random.randint(5, 25), "unit": "alerts", "trend": generate_random_trend(), "status": "warning", "target": 10},
        {"name": "Citizen Happiness Index", "value": round(random.uniform(3.5, 4.8), 2), "unit": "/5", "trend": generate_random_trend(), "status": "success", "target": 4.0},
        {"name": "AI Accuracy Score", "value": round(random.uniform(85, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 85},
        {"name": "Operational Efficiency", "value": round(random.uniform(70, 92), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 85},
    ]
    for kpi in kpis:
        meta = COMMISSIONER_KPI_METADATA.get(kpi["name"])
        if meta:
            kpi["formula"] = meta["formula"]
            kpi["calculation_method"] = meta["calculation_method"]
            kpi["trend_example"] = meta["trend_example"]
    return kpis

def generate_grievance_kpis() -> List[Dict]:
    return [
        {"name": "Total Complaints Today", "value": random.randint(150, 400), "unit": "complaints", "trend": generate_random_trend(), "status": "info", "target": None},
        {"name": "Resolution Rate", "value": round(random.uniform(75, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 85},
        {"name": "Avg Resolution Time", "value": round(random.uniform(18, 72), 1), "unit": "hours", "trend": generate_random_trend(), "status": "warning", "target": 48},
        {"name": "SLA Compliance", "value": round(random.uniform(80, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Repeat Complaint Rate", "value": round(random.uniform(2, 12), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 5},
        {"name": "CSAT Score", "value": round(random.uniform(3.2, 4.8), 2), "unit": "/5", "trend": generate_random_trend(), "status": "success", "target": 4.0},
        {"name": "AI Classification Accuracy", "value": round(random.uniform(88, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 92},
        {"name": "Backlog Ratio", "value": round(random.uniform(5, 20), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 15},
    ]

def generate_traffic_kpis() -> List[Dict]:
    return [
        {"name": "Congestion Index", "value": round(random.uniform(0.5, 0.9), 2), "unit": "V/C", "trend": generate_random_trend(), "status": "warning", "target": 0.8},
        {"name": "Average Speed", "value": round(random.uniform(18, 35), 1), "unit": "km/h", "trend": generate_random_trend(), "status": "warning", "target": 25},
        {"name": "Travel Time Variability", "value": round(random.uniform(0.1, 0.4), 2), "unit": "index", "trend": generate_random_trend(), "status": "success", "target": 0.3},
        {"name": "Junction Efficiency", "value": round(random.uniform(70, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 85},
        {"name": "Incident Detection Time", "value": round(random.uniform(2, 8), 1), "unit": "min", "trend": generate_random_trend(), "status": "success", "target": 5},
        {"name": "Signal Uptime", "value": round(random.uniform(96, 99.9), 2), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 99},
        {"name": "CCTV Uptime", "value": round(random.uniform(95, 99.9), 2), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 99},
        {"name": "Green Corridor Activations", "value": random.randint(2, 15), "unit": "today", "trend": generate_random_trend(), "status": "info", "target": None},
    ]

def generate_waste_kpis() -> List[Dict]:
    return [
        {"name": "Door-to-Door Coverage", "value": round(random.uniform(88, 99), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 95},
        {"name": "Missed Pickups", "value": round(random.uniform(1, 8), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 3},
        {"name": "Route Adherence", "value": round(random.uniform(82, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Overflow Incidents", "value": random.randint(5, 35), "unit": "bins", "trend": generate_random_trend(), "status": "warning", "target": 20},
        {"name": "Fill-Level Compliance", "value": round(random.uniform(85, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Fleet Utilization", "value": round(random.uniform(75, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 85},
        {"name": "Segregation Rate", "value": round(random.uniform(55, 85), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 70},
        {"name": "Landfill Diversion", "value": round(random.uniform(45, 75), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 60},
    ]

def generate_water_kpis() -> List[Dict]:
    return [
        {"name": "Supply Coverage", "value": round(random.uniform(90, 99), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 95},
        {"name": "Per Capita Supply", "value": round(random.uniform(100, 150), 0), "unit": "LPCD", "trend": generate_random_trend(), "status": "success", "target": 135},
        {"name": "Supply Hours/Zone", "value": round(random.uniform(6, 12), 1), "unit": "hours", "trend": generate_random_trend(), "status": "warning", "target": 8},
        {"name": "NRW Percentage", "value": round(random.uniform(15, 35), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 20},
        {"name": "Leak Repair TAT", "value": round(random.uniform(12, 48), 0), "unit": "hours", "trend": generate_random_trend(), "status": "warning", "target": 24},
        {"name": "Quality Compliance", "value": round(random.uniform(94, 99.5), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 98},
        {"name": "Online Payment Ratio", "value": round(random.uniform(55, 85), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 70},
        {"name": "Illegal Connections", "value": random.randint(10, 50), "unit": "detected", "trend": generate_random_trend(), "status": "info", "target": None},
    ]

def generate_flood_kpis() -> List[Dict]:
    return [
        {"name": "Warning Lead Time", "value": round(random.uniform(4, 10), 1), "unit": "hours", "trend": generate_random_trend(), "status": "success", "target": 6},
        {"name": "High Risk Wards", "value": random.randint(2, 12), "unit": "wards", "trend": generate_random_trend(), "status": "warning", "target": 5},
        {"name": "Prediction Accuracy", "value": round(random.uniform(75, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 80},
        {"name": "Drain Bottlenecks", "value": random.randint(8, 35), "unit": "points", "trend": generate_random_trend(), "status": "warning", "target": 15},
        {"name": "Alert Delivery Success", "value": round(random.uniform(90, 99), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 95},
        {"name": "Pump Stations Active", "value": random.randint(40, 55), "unit": "/60", "trend": generate_random_trend(), "status": "success", "target": 55},
    ]

def generate_airquality_kpis() -> List[Dict]:
    return [
        {"name": "AQI Average", "value": random.randint(60, 180), "unit": "AQI", "trend": generate_random_trend(), "status": "warning", "target": 100},
        {"name": "PM2.5 Level", "value": round(random.uniform(25, 120), 1), "unit": "µg/m³", "trend": generate_random_trend(), "status": "warning", "target": 60},
        {"name": "PM10 Level", "value": round(random.uniform(50, 200), 1), "unit": "µg/m³", "trend": generate_random_trend(), "status": "warning", "target": 100},
        {"name": "Hotspot Zones", "value": random.randint(3, 15), "unit": "zones", "trend": generate_random_trend(), "status": "warning", "target": 5},
        {"name": "Spike Forecast Accuracy", "value": round(random.uniform(75, 92), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 85},
        {"name": "Sensor Uptime", "value": round(random.uniform(95, 99.5), 2), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 98},
        {"name": "Advisories Issued", "value": random.randint(1, 8), "unit": "today", "trend": generate_random_trend(), "status": "info", "target": None},
    ]

def generate_building_kpis() -> List[Dict]:
    return [
        {"name": "Approval Cycle Time", "value": round(random.uniform(15, 45), 0), "unit": "days", "trend": generate_random_trend(), "status": "warning", "target": 21},
        {"name": "First Pass Yield", "value": round(random.uniform(55, 85), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 70},
        {"name": "Violation Rate", "value": round(random.uniform(1.5, 5), 2), "unit": "/plan", "trend": generate_random_trend(), "status": "warning", "target": 2},
        {"name": "AI Rule-Check Accuracy", "value": round(random.uniform(85, 96), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Pending Applications", "value": random.randint(150, 450), "unit": "plans", "trend": generate_random_trend(), "status": "info", "target": None},
        {"name": "Weekly Throughput", "value": random.randint(80, 200), "unit": "plans", "trend": generate_random_trend(), "status": "success", "target": 120},
    ]

def generate_parking_kpis() -> List[Dict]:
    return [
        {"name": "Occupancy Rate", "value": round(random.uniform(55, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "info", "target": None},
        {"name": "Avg Time-to-Park", "value": round(random.uniform(3, 12), 1), "unit": "min", "trend": generate_random_trend(), "status": "success", "target": 8},
        {"name": "Revenue per Slot", "value": round(random.uniform(80, 250), 0), "unit": "₹/day", "trend": generate_random_trend(), "status": "success", "target": 150},
        {"name": "Booking Conversion", "value": round(random.uniform(45, 80), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 60},
        {"name": "Violations Detected", "value": random.randint(20, 100), "unit": "today", "trend": generate_random_trend(), "status": "warning", "target": 50},
        {"name": "Available Slots", "value": random.randint(500, 2000), "unit": "slots", "trend": generate_random_trend(), "status": "info", "target": None},
    ]

# Revenue dashboard KPI metadata (formula, definition, data source, frequency, owner, target, AI)
REVENUE_KPI_METADATA = {
    "Total Collection": {
        "formula": "Sum(Property Tax + Water Tax + License + User Charges)",
        "calculation_method": "Total revenue collected across all heads.",
        "data_source": "Revenue DB",
        "frequency": "Daily/Weekly",
        "owner": "Finance Dept",
        "target_threshold": "≥ 95% of target",
        "ai": "No",
    },
    "Collection Efficiency (%)": {
        "formula": "(Collected / Demand) × 100",
        "calculation_method": "% of revenue collected vs demand.",
        "data_source": "Tax System",
        "frequency": "Weekly",
        "owner": "Revenue Dept",
        "target_threshold": "≥ 90%",
        "ai": "No",
    },
    "Department-wise Revenue Share": {
        "formula": "Dept Collection / Total Collection",
        "calculation_method": "Contribution by each department to total collection.",
        "data_source": "ERP",
        "frequency": "Monthly",
        "owner": "Finance",
        "target_threshold": "Top 3 Depts > 60% share",
        "ai": "No",
    },
    "Tax Deficit": {
        "formula": "Demand − Collection",
        "calculation_method": "Gap between demand and collection.",
        "data_source": "Tax DB",
        "frequency": "Monthly",
        "owner": "Revenue",
        "target_threshold": "< 10% of demand",
        "ai": "No",
    },
    "Budget Utilization": {
        "formula": "(Expenditure / Budget) × 100",
        "calculation_method": "Budget used vs allocated.",
        "data_source": "Finance ERP",
        "frequency": "Monthly",
        "owner": "Finance",
        "target_threshold": "80–95%",
        "ai": "No",
    },
    "Grant Utilization": {
        "formula": "(Funds Used / Funds Allocated) × 100",
        "calculation_method": "Utilization of scheme funds.",
        "data_source": "Scheme Portal",
        "frequency": "Monthly",
        "owner": "Scheme Dept",
        "target_threshold": "≥ 85%",
        "ai": "No",
    },
    "Arrears Recovery Rate": {
        "formula": "(Recovered Arrears / Total Arrears) × 100",
        "calculation_method": "% of arrears recovered.",
        "data_source": "Tax DB",
        "frequency": "Monthly",
        "owner": "Revenue",
        "target_threshold": "≥ 30% quarterly",
        "ai": "No",
    },
    "Online Payment Ratio": {
        "formula": "(Online Payments / Total Payments) × 100",
        "calculation_method": "Digital payment penetration.",
        "data_source": "Payment Gateway",
        "frequency": "Weekly",
        "owner": "IT + Finance",
        "target_threshold": "≥ 70%",
        "ai": "No",
    },
    "Revenue Forecast Accuracy": {
        "formula": "(1 − |Actual − Forecast| / Actual) × 100",
        "calculation_method": "Accuracy of AI forecast vs actual collection.",
        "data_source": "AI Model",
        "frequency": "Monthly",
        "owner": "Finance + IT",
        "target_threshold": "≥ 85%",
        "ai": "Yes",
    },
    "Property Tax Gap": {
        "formula": "Potential − Actual Collection",
        "calculation_method": "Gap between potential and actual property tax collection.",
        "data_source": "GIS + Tax DB",
        "frequency": "Quarterly",
        "owner": "Revenue",
        "target_threshold": "Reduce YoY",
        "ai": "Yes",
    },
    "Under-assessed Property Detection Rate": {
        "formula": "Identified Cases / Total Properties",
        "calculation_method": "AI-detected undervalued or under-assessed properties.",
        "data_source": "AI Engine",
        "frequency": "Quarterly",
        "owner": "Revenue",
        "target_threshold": "Increasing detection",
        "ai": "Yes",
    },
}

def generate_revenue_kpis() -> List[Dict]:
    kpis = [
        {"name": "Total Collection", "value": round(random.uniform(15, 45), 2), "unit": "Cr ₹", "trend": generate_random_trend(), "status": "success", "target": 25},
        {"name": "Collection Efficiency (%)", "value": round(random.uniform(75, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Department-wise Revenue Share", "value": round(random.uniform(58, 72), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 60},
        {"name": "Tax Deficit", "value": round(random.uniform(2, 12), 2), "unit": "Cr ₹", "trend": generate_random_trend(), "status": "warning", "target": 10},
        {"name": "Budget Utilization", "value": round(random.uniform(78, 94), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Grant Utilization", "value": round(random.uniform(80, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 85},
        {"name": "Arrears Recovery Rate", "value": round(random.uniform(20, 45), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 30},
        {"name": "Online Payment Ratio", "value": round(random.uniform(55, 85), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 70},
        {"name": "Revenue Forecast Accuracy", "value": round(random.uniform(82, 95), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 85},
        {"name": "Property Tax Gap", "value": round(random.uniform(5, 25), 2), "unit": "Cr ₹", "trend": generate_random_trend(), "status": "warning", "target": None},
        {"name": "Under-assessed Property Detection Rate", "value": round(random.uniform(2, 8), 2), "unit": "%", "trend": generate_random_trend(), "status": "info", "target": None},
    ]
    for kpi in kpis:
        meta = REVENUE_KPI_METADATA.get(kpi["name"])
        if meta:
            kpi.update(meta)
    return kpis

# Personnel & Workforce KPI metadata (Table 1)
PERSONNEL_KPI_METADATA = {
    "Total Workforce": {"formula": "On-roll + Contractual + Govt", "calculation_method": "Total active employees.", "data_source": "HRMS", "frequency": "Weekly", "owner": "HR", "target_threshold": "100% visibility", "ai": "No"},
    "Attendance Rate": {"formula": "(Present / Total Staff) × 100", "calculation_method": "% attendance across workforce.", "data_source": "Biometric", "frequency": "Daily", "owner": "HR", "target_threshold": "≥ 95%", "ai": "No"},
    "Deployment Coverage": {"formula": "(Deployed / Required) × 100", "calculation_method": "% of required staff deployed.", "data_source": "HRMS", "frequency": "Weekly", "owner": "Dept Head", "target_threshold": "≥ 90%", "ai": "No"},
    "Salary Disbursed": {"formula": "Sum(Salary Paid)", "calculation_method": "Total salaries paid.", "data_source": "Payroll", "frequency": "Monthly", "owner": "Finance", "target_threshold": "100% on time", "ai": "No"},
    "Salary Forecast Accuracy": {"formula": "(Forecast − Actual variance)", "calculation_method": "Accuracy of payroll forecast.", "data_source": "Payroll + AI", "frequency": "Monthly", "owner": "Finance", "target_threshold": "<5% variance", "ai": "Yes"},
    "Employee Deficit Ratio": {"formula": "(Required − Available) / Required × 100", "calculation_method": "% staff shortage.", "data_source": "HRMS", "frequency": "Monthly", "owner": "Admin", "target_threshold": "<10%", "ai": "No"},
    "Dept KPI Performance": {"formula": "Weighted Score Model", "calculation_method": "Department output index.", "data_source": "HRMS + Dept Data", "frequency": "Monthly", "owner": "Commissioner", "target_threshold": ">80 Score", "ai": "Yes"},
}

def generate_personnel_kpis() -> List[Dict]:
    kpis = [
        {"name": "Total Workforce", "value": random.randint(4200, 5800), "unit": "employees", "trend": generate_random_trend(), "status": "success", "target": None},
        {"name": "Attendance Rate", "value": round(random.uniform(92, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 95},
        {"name": "Deployment Coverage", "value": round(random.uniform(85, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Salary Disbursed", "value": round(random.uniform(18, 32), 1), "unit": "Cr ₹", "trend": generate_random_trend(), "status": "success", "target": None},
        {"name": "Salary Forecast Accuracy", "value": round(random.uniform(2, 6), 1), "unit": "% variance", "trend": generate_random_trend(), "status": "success" if random.random() > 0.4 else "warning", "target": 5},
        {"name": "Employee Deficit Ratio", "value": round(random.uniform(4, 14), 1), "unit": "%", "trend": generate_random_trend(), "status": "success" if random.uniform(4, 14) < 10 else "warning", "target": 10},
        {"name": "Dept KPI Performance", "value": round(random.uniform(76, 92), 0), "unit": "score", "trend": generate_random_trend(), "status": "success" if random.random() > 0.3 else "warning", "target": 80},
    ]
    for kpi in kpis:
        meta = PERSONNEL_KPI_METADATA.get(kpi["name"])
        if meta:
            kpi.update(meta)
    return kpis

# Projects & Works KPI metadata (Table 2)
WORKS_KPI_METADATA = {
    "Total Projects": {"formula": "Count", "calculation_method": "Total active projects.", "data_source": "Project MIS", "frequency": "Weekly", "owner": "Engineering", "target_threshold": "-", "ai": "No"},
    "Project Completion Rate": {"formula": "(Completed / Total) × 100", "calculation_method": "% completed projects.", "data_source": "MIS", "frequency": "Monthly", "owner": "Dept", "target_threshold": "≥ 80%", "ai": "No"},
    "Payment Status Ratio": {"formula": "Disbursed / Total", "calculation_method": "% disbursed payments.", "data_source": "Finance", "frequency": "Weekly", "owner": "Finance", "target_threshold": "≥ 90%", "ai": "No"},
    "Contractor Payment Delay": {"formula": "Avg(Days Delayed)", "calculation_method": "Avg delay in payment.", "data_source": "Finance", "frequency": "Monthly", "owner": "Finance", "target_threshold": "<15 Days", "ai": "No"},
    "Project Risk Score": {"formula": "Risk Index Model", "calculation_method": "AI project risk prediction.", "data_source": "AI Engine", "frequency": "Weekly", "owner": "Commissioner", "target_threshold": "Early Detection", "ai": "Yes"},
    "Morning Briefing Index": {"formula": "Composite Index", "calculation_method": "AI summarised city health score.", "data_source": "AI Engine", "frequency": "Daily", "owner": "Commissioner", "target_threshold": "Auto-generated", "ai": "Yes"},
}

def generate_works_kpis() -> List[Dict]:
    kpis = [
        {"name": "Total Projects", "value": random.randint(65, 145), "unit": "projects", "trend": generate_random_trend(), "status": "info", "target": None},
        {"name": "Project Completion Rate", "value": round(random.uniform(72, 88), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 80},
        {"name": "Payment Status Ratio", "value": round(random.uniform(85, 98), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 90},
        {"name": "Contractor Payment Delay", "value": round(random.uniform(6, 18), 0), "unit": "days", "trend": generate_random_trend(), "status": "success" if random.uniform(6, 18) < 15 else "warning", "target": 15},
        {"name": "Project Risk Score", "value": round(random.uniform(18, 55), 1), "unit": "index", "trend": generate_random_trend(), "status": "warning" if random.random() > 0.5 else "success", "target": None},
        {"name": "Morning Briefing Index", "value": round(random.uniform(68, 92), 0), "unit": "score", "trend": generate_random_trend(), "status": "success", "target": None},
    ]
    for kpi in kpis:
        meta = WORKS_KPI_METADATA.get(kpi["name"])
        if meta:
            kpi.update(meta)
    return kpis

def generate_sentiment_kpis() -> List[Dict]:
    return [
        {"name": "Sentiment Score", "value": round(random.uniform(-0.2, 0.6), 2), "unit": "polarity", "trend": generate_random_trend(), "status": "success", "target": 0.3},
        {"name": "Positive Mentions", "value": round(random.uniform(45, 75), 1), "unit": "%", "trend": generate_random_trend(), "status": "success", "target": 60},
        {"name": "Negative Mentions", "value": round(random.uniform(10, 35), 1), "unit": "%", "trend": generate_random_trend(), "status": "warning", "target": 20},
        {"name": "Dissatisfaction Hotspots", "value": random.randint(3, 12), "unit": "wards", "trend": generate_random_trend(), "status": "warning", "target": 5},
        {"name": "CSAT Index", "value": round(random.uniform(3.2, 4.5), 2), "unit": "/5", "trend": generate_random_trend(), "status": "success", "target": 4.0},
        {"name": "Trending Topics", "value": random.randint(5, 15), "unit": "topics", "trend": generate_random_trend(), "status": "info", "target": None},
    ]

def generate_insights(dashboard: str, location: str) -> List[Dict]:
    """Generate insights, recommendations and action items – content-heavy and driving force."""
    insights_templates = {
        "commissioner": [
            {"type": "recommendation", "title": "Predictive Maintenance – Street Lights", "description": "System suggests predictive maintenance of lights in the zone to avoid failures.", "priority": "medium", "action_items": ["Schedule lamp replacement in identified poles", "Update asset register", "Set next inspection date"]},
            {"type": "alert", "title": "Road Condition – IIM Ahmedabad", "description": "Road condition near IIM Ahmedabad requires maintenance.", "priority": "high", "action_items": ["Inspect stretch and prepare estimate", "Assign contractor", "Complete within 2 weeks"]},
            {"type": "alert", "title": "Potholes Emerging", "description": "Road in {location} requires repair; potholes are emerging.", "priority": "high", "action_items": ["Mark potholes and cordon if needed", "Arrange hot-mix or cold patch", "Complete repair and document"]},
            {"type": "recommendation", "title": "Water Sewerage Maintenance", "description": "Water sewerage requires maintenance, else clogging would happen.", "priority": "medium", "action_items": ["Schedule desilting and jetting", "Check manholes and clear blockages", "Update sewer map post-work"]},
            {"type": "alert", "title": "Visible Encroachment", "description": "Visible encroachment is happening in {location}.", "priority": "high", "action_items": ["Site visit and document encroachment", "Issue notice and follow legal process", "Remove if no compliance"]},
            {"type": "recommendation", "title": "Street Lights – Preventive Maintenance", "description": "Street lights require preventive maintenance in the area.", "priority": "medium", "action_items": ["List poles due for service", "Replace faulty ballasts and wiring", "Clean fixtures and record readings"]},
            {"type": "alert", "title": "SLA Breach Risk in {location}", "description": "3 departments showing declining SLA compliance. Immediate attention required.", "priority": "high", "action_items": ["Review grievance backlog", "Deploy additional resources", "Schedule department review meeting", "Send escalation to zone heads", "Publish weekly SLA dashboard"]},
            {"type": "recommendation", "title": "Resource Optimization Opportunity", "description": "AI analysis suggests 15% cost savings possible through route optimization in waste management.", "priority": "medium", "action_items": ["Review waste route analysis", "Pilot new routes in 2 zones", "Track fuel consumption metrics", "Share best practices with other zones", "Set quarterly savings target"]},
            {"type": "insight", "title": "Citizen Satisfaction Improving", "description": "CSAT scores up 8% MoM in {location}. Water supply improvements driving positive sentiment.", "priority": "low", "action_items": ["Continue water infrastructure investment", "Replicate success in other zones", "Capture case studies for reporting", "Align budget for next phase"]},
            {"type": "recommendation", "title": "Cross-Department Coordination", "description": "Traffic and waste teams can share fleet data to reduce empty runs and congestion.", "priority": "medium", "action_items": ["Convene joint meeting with Traffic and Waste", "Define shared data format", "Pilot in one zone", "Measure trip reduction"]},
            {"type": "insight", "title": "Revenue Compliance Gap", "description": "Property tax gap in {location} is 12% above city average. Under-assessment in 3 wards.", "priority": "medium", "action_items": ["Order ward-wise assessment review", "Deploy AI under-assessment run", "Set 90-day closure target", "Report to Commissioner weekly"]},
        ],
        "grievance": [
            {"type": "alert", "title": "High Backlog in {location}", "description": "Pending complaints exceeding 48-hour SLA threshold. Current backlog: 127 cases.", "priority": "high", "action_items": ["Assign additional field staff", "Enable overtime for weekend clearance", "Escalate to zone supervisor", "Notify citizens of expected delay", "Daily backlog review until normal"]},
            {"type": "recommendation", "title": "Improve First Response Time", "description": "AI suggests categorizing road complaints for faster routing. Expected 20% TAT improvement.", "priority": "medium", "action_items": ["Enable auto-routing for road categories", "Train AI model with recent data", "Pilot in North zone", "Measure TAT before/after", "Roll out city-wide"]},
            {"type": "insight", "title": "Road Complaints Peak on Mondays", "description": "Monday inflow is 40% higher; weekend pothole reporting drives spike.", "priority": "low", "action_items": ["Pre-position crews Monday AM", "Add Monday-specific SLA target", "Consider weekend patrol for critical roads"]},
            {"type": "recommendation", "title": "Citizen Self-Service for Status", "description": "SMS/App status updates could cut 'status inquiry' calls by 30%.", "priority": "medium", "action_items": ["Enable SMS on registration and closure", "Add status link in citizen app", "Track call volume post-launch"]},
        ],
        "traffic": [
            {"type": "alert", "title": "Peak Congestion Predicted", "description": "AI forecasts severe congestion at SG Highway junction in next 2 hours.", "priority": "high", "action_items": ["Adjust signal timing", "Deploy traffic personnel", "Issue public advisory", "Coordinate with event venue if any", "Log post-event review"]},
            {"type": "insight", "title": "Signal Optimization Working", "description": "Junction efficiency improved 12% after last week's timing adjustments in {location}.", "priority": "low", "action_items": ["Document best practices", "Apply to similar junctions", "Share with regional traffic cell"]},
            {"type": "recommendation", "title": "Dynamic Lane Use", "description": "Peak-hour reversible lanes on 2 corridors could reduce average delay by 8 minutes.", "priority": "medium", "action_items": ["Feasibility study for SG Highway and Sarkhej", "Stakeholder meeting with RTO", "Pilot one corridor", "Measure delay and safety"]},
        ],
        "waste": [
            {"type": "alert", "title": "Overflow Risk in {location}", "description": "15 bins predicted to overflow within 4 hours based on fill rate patterns.", "priority": "high", "action_items": ["Dispatch emergency collection vehicle", "Notify zone supervisor", "Update route priority", "Reschedule next run", "Log cause for pattern analysis"]},
            {"type": "recommendation", "title": "Increase Segregation Drive", "description": "Segregation rate below target in residential areas. Community awareness needed.", "priority": "medium", "action_items": ["Plan awareness camps", "Deploy segregation monitors", "Issue ward-wise report cards", "Incentivize RWAs with best segregation", "Quarterly targets per zone"]},
            {"type": "insight", "title": "Commercial Zone Fill Rates", "description": "Commercial bins fill 2x faster Mon–Fri. Current schedule under-serving.", "priority": "medium", "action_items": ["Increase commercial zone frequency", "Add midday sweep for hotspots", "Review contract capacity"]},
        ],
        "water": [
            {"type": "alert", "title": "Leak Detected in {location}", "description": "Anomaly detection identified potential major leak. Estimated water loss: 50,000 liters/day.", "priority": "high", "action_items": ["Dispatch inspection team", "Prepare repair equipment", "Notify affected consumers", "Isolate segment if needed", "Post-repair pressure check"]},
            {"type": "insight", "title": "NRW Reduction Success", "description": "Non-revenue water reduced by 3% this month through proactive leak detection.", "priority": "low", "action_items": ["Continue sensor deployment", "Document methodology", "Present in next review"]},
            {"type": "recommendation", "title": "Meter Replacement in Old Zones", "description": "Faulty meter rate in 4 wards is above 15%; billing and NRW impacted.", "priority": "medium", "action_items": ["Audit meters in identified wards", "Replace in phases", "Track billing recovery post-replacement"]},
        ],
        "flood": [
            {"type": "alert", "title": "Flood Risk Alert for {location}", "description": "Heavy rainfall predicted in next 6 hours. Low-lying areas at risk.", "priority": "high", "action_items": ["Activate pumping stations", "Issue public warnings", "Pre-position emergency teams", "Check drain grilles", "Keep control room manned"]},
            {"type": "recommendation", "title": "Clear Drain Chokepoints", "description": "4 critical drain chokepoints identified that could cause waterlogging.", "priority": "medium", "action_items": ["Deploy cleaning crews", "Install temporary barriers", "Monitor water levels", "Update chokepoint register", "Schedule post-monsoon clean-up"]},
        ],
        "air_quality": [
            {"type": "alert", "title": "AQI Spike Expected", "description": "Air quality likely to deteriorate to 'Poor' category in {location} tomorrow.", "priority": "high", "action_items": ["Issue health advisory", "Alert schools", "Increase road watering", "Restrict construction sprinkling", "Monitor and update every 4 hours"]},
            {"type": "insight", "title": "Pollution Source Identified", "description": "Construction sites contributing 40% of PM10 in affected zones.", "priority": "medium", "action_items": ["Enforce dust control measures", "Increase site inspections", "Issue notices to defaulters", "Track AQI post-action"]},
        ],
        "building": [
            {"type": "alert", "title": "Approval Backlog in {location}", "description": "Building approval queue above 30 days in 2 zones. Risk of delay complaints.", "priority": "high", "action_items": ["Assign additional technical staff", "Fast-track completed checklists", "Notify applicants of revised timeline", "Weekly backlog review"]},
            {"type": "recommendation", "title": "AI-Assisted Plan Check", "description": "Pilot AI plan check for residential plans could cut first-cycle time by 25%.", "priority": "medium", "action_items": ["Select vendor and scope pilot", "Run parallel with manual check", "Measure time and error rate", "Scale if successful"]},
            {"type": "insight", "title": "Violation Closures Up", "description": "Violation closure rate improved 18% after stricter follow-up and site visits.", "priority": "low", "action_items": ["Document process", "Replicate in other zones", "Set quarterly closure target"]},
        ],
        "parking": [
            {"type": "recommendation", "title": "Peak-Hour Pricing", "description": "Dynamic pricing in 3 busy lots could improve turnover and revenue by 12%.", "priority": "medium", "action_items": ["Model pricing bands", "Stakeholder consultation", "Pilot in one lot", "Measure occupancy and revenue"]},
            {"type": "insight", "title": "EV Charging Demand", "description": "EV charging usage up 35% in 6 months. Capacity in 2 zones insufficient.", "priority": "medium", "action_items": ["Add charging points in identified lots", "Include in next capex", "Track utilization"]},
        ],
        "revenue": [
            {"type": "alert", "title": "Arrears Above Target in {location}", "description": "Property tax arrears 8% above city target. Recovery rate declining in 3 wards.", "priority": "high", "action_items": ["Drive special recovery campaign", "Issue notices for top defaulters", "Coordinate with legal for attachment", "Weekly recovery review"]},
            {"type": "recommendation", "title": "Online Payment Push", "description": "Wards with low online share have higher default rates. Incentives could shift 20% more to digital.", "priority": "medium", "action_items": ["Design small incentive for online pay", "Pilot in 2 wards", "Measure conversion and cost", "Roll out if ROI positive"]},
            {"type": "insight", "title": "Forecast Accuracy Improving", "description": "AI revenue forecast error down to 3.2% this quarter. Use for budget planning.", "priority": "low", "action_items": ["Adopt forecast in next budget cycle", "Share with Finance", "Review assumptions quarterly"]},
        ],
        "personnel": [
            {"type": "alert", "title": "Staff Deficit in Key Depts", "description": "Engineering and Health show deficit above 12%. Recruitment and contractual gap.", "priority": "high", "action_items": ["Expedite ongoing recruitment", "Approve contractual positions for critical roles", "Redeploy from surplus zones", "Review with Admin weekly"]},
            {"type": "recommendation", "title": "Attendance–Productivity Link", "description": "Zones with attendance above 96% show 10% better closure rate. Focus on biometric and leave policy.", "priority": "medium", "action_items": ["Ensure biometric coverage", "Address leave backlog", "Pilot attendance incentives in one zone"]},
            {"type": "insight", "title": "Dept KPI Scores Aligned", "description": "4 of 5 departments above 80 score. Admin needs targeted plan.", "priority": "low", "action_items": ["Share Admin improvement plan", "Monthly review with Commissioner", "Resource support if needed"]},
        ],
        "works": [
            {"type": "alert", "title": "Project Delay Risk in {location}", "description": "3 projects with risk score above 70. Contractor and material issues.", "priority": "high", "action_items": ["Convene contractor meeting", "Assess material supply", "Revise milestones if needed", "Escalate to Engineering head"]},
            {"type": "recommendation", "title": "Payment Linked to Milestones", "description": "Linking disbursement to verified milestones could reduce delay and disputes.", "priority": "medium", "action_items": ["Define milestone checklist", "Pilot in 2 projects", "Track delay and payment cycle", "Roll out in new contracts"]},
            {"type": "insight", "title": "Completion Rate on Track", "description": "Project completion rate at 82% vs target 80%. Maintain quality checks.", "priority": "low", "action_items": ["Continue current process", "Document lessons learned", "Share with other zones"]},
        ],
        "sentiment": [
            {"type": "alert", "title": "Sentiment Drop in 2 Wards", "description": "Negative mentions up 25% in North and Central. Water and roads top issues.", "priority": "high", "action_items": ["Drill down by topic in both wards", "Coordinate with Water and Works", "Prepare response for citizens", "Track sentiment weekly"]},
            {"type": "recommendation", "title": "Proactive Outreach", "description": "Wards where staff did door-to-door feedback saw 15% better sentiment. Replicate.", "priority": "medium", "action_items": ["Plan outreach in low-sentiment wards", "Train staff on feedback collection", "Measure sentiment before/after"]},
            {"type": "insight", "title": "Positive Feedback on Cleanliness", "description": "Waste and sanitation mentions mostly positive in last 30 days.", "priority": "low", "action_items": ["Share with Waste department", "Sustain current service levels", "Use in citizen communication"]},
        ],
    }
    base_insights = insights_templates.get(dashboard, insights_templates["commissioner"])
    result = []
    for i, template in enumerate(base_insights):
        title = template["title"].format(location=location) if "{location}" in template["title"] else template["title"]
        desc = template["description"].format(location=location) if "{location}" in template["description"] else template["description"]
        insight = {
            "id": str(uuid.uuid4()),
            "type": template["type"],
            "title": title,
            "description": desc,
            "priority": template["priority"],
            "action_items": template["action_items"],
            "affected_area": location,
            "created_at": (datetime.now(timezone.utc) - timedelta(hours=random.randint(0, 24))).isoformat()
        }
        result.append(insight)
    return result

def generate_chart_data(chart_type: str, periods: int = 24) -> List[Dict]:
    if chart_type == "timeline":
        return [{"time": f"{i:02d}:00", "value": random.randint(50, 150), "trend": random.randint(40, 140)} for i in range(periods)]
    elif chart_type == "zone_comparison":
        return [{"zone": z, "value": random.randint(60, 95), "target": 85} for z in ZONES]
    elif chart_type == "category_distribution":
        categories = ["Roads", "Water", "Electricity", "Sanitation", "Others"]
        return [{"category": c, "value": random.randint(50, 200)} for c in categories]
    elif chart_type == "trend":
        return [{"day": f"Day {i+1}", "current": random.randint(70, 95), "previous": random.randint(65, 90)} for i in range(7)]
    return []

def generate_heatmap_data() -> List[Dict]:
    heatmap = []
    for zone in ZONES:
        for block in BLOCKS.get(zone, [])[:3]:
            heatmap.append({
                "zone": zone,
                "block": block,
                "intensity": round(random.uniform(0, 1), 2),
                "value": random.randint(10, 100),
                "lat": 23.0225 + random.uniform(-0.1, 0.1),
                "lng": 72.5714 + random.uniform(-0.1, 0.1)
            })
    return heatmap

def generate_alerts() -> List[Dict]:
    alert_types = ["critical", "warning", "info"]
    departments = ["Grievance", "Traffic", "Waste", "Water", "Flood", "Air Quality"]
    return [{
        "id": str(uuid.uuid4()),
        "type": random.choice(alert_types),
        "department": random.choice(departments),
        "title": f"Alert #{random.randint(1000, 9999)}",
        "description": f"System generated alert requiring attention",
        "location": random.choice(ZONES),
        "timestamp": (datetime.now(timezone.utc) - timedelta(minutes=random.randint(0, 180))).isoformat(),
        "acknowledged": random.choice([True, False])
    } for _ in range(10)]

def generate_ward_rankings() -> List[Dict]:
    wards = []
    for zone in ZONES:
        for block in BLOCKS.get(zone, []):
            wards.append({
                "id": str(uuid.uuid4()),
                "name": block,
                "zone": zone,
                "score": round(random.uniform(60, 98), 1),
                "rank": 0,
                "change": random.randint(-5, 5),
                "metrics": {
                    "grievance": round(random.uniform(70, 98), 1),
                    "waste": round(random.uniform(70, 98), 1),
                    "water": round(random.uniform(70, 98), 1),
                    "traffic": round(random.uniform(70, 98), 1)
                }
            })
    wards.sort(key=lambda x: x["score"], reverse=True)
    for i, ward in enumerate(wards):
        ward["rank"] = i + 1
    return wards

# Auth Routes
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"username": user_data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username already exists")
    
    user = User(
        username=user_data.username,
        role=user_data.role,
        department=user_data.department
    )
    
    user_dict = user.model_dump()
    user_dict["password_hash"] = hash_password(user_data.password)
    
    await db.users.insert_one(user_dict)
    
    token = create_token(user.id, user.role, user.department)
    return TokenResponse(access_token=token, user=user)

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"username": credentials.username}, {"_id": 0})
    if not user or not verify_password(credentials.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"], user["role"], user.get("department"))
    user_response = User(**{k: v for k, v in user.items() if k != "password_hash"})
    return TokenResponse(access_token=token, user=user_response)

@api_router.get("/auth/me", response_model=User)
async def get_me(current_user: dict = Depends(get_current_user)):
    return User(**current_user)

# Hierarchy Routes
@api_router.get("/hierarchy/{level}")
async def get_hierarchy(level: str, parent: Optional[str] = None):
    return {"level": level, "parent": parent, "data": generate_hierarchy_data(level, parent)}

# Dashboard Routes
@api_router.get("/dashboard/commissioner")
async def get_commissioner_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "commissioner",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_commissioner_kpis(),
        "alerts": generate_alerts(),
        "ward_rankings": generate_ward_rankings()[:10],
        "insights": generate_insights("commissioner", location),
        "department_status": [
            {"name": "Grievance", "status": "operational", "health": random.randint(85, 99)},
            {"name": "Traffic", "status": "operational", "health": random.randint(85, 99)},
            {"name": "Waste Management", "status": "warning", "health": random.randint(70, 85)},
            {"name": "Water Supply", "status": "operational", "health": random.randint(85, 99)},
            {"name": "Flood Warning", "status": "operational", "health": random.randint(90, 99)},
            {"name": "Air Quality", "status": "warning", "health": random.randint(75, 88)},
        ],
        "charts": {
            "service_efficiency_trend": generate_chart_data("trend"),
            "zone_performance": generate_chart_data("zone_comparison"),
            "complaint_timeline": generate_chart_data("timeline", 24)
        }
    }

@api_router.get("/dashboard/grievance")
async def get_grievance_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    nagar: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block, nagar=nagar)
    return {
        "dashboard": "grievance",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_grievance_kpis(),
        "insights": generate_insights("grievance", location),
        "charts": {
            "complaint_inflow": generate_chart_data("timeline", 24),
            "category_distribution": generate_chart_data("category_distribution"),
            "zone_comparison": generate_chart_data("zone_comparison"),
            "resolution_trend": generate_chart_data("trend")
        },
        "heatmap": generate_heatmap_data(),
        "recent_complaints": [
            {"id": str(uuid.uuid4())[:8], "category": random.choice(["Roads", "Water", "Sanitation", "Electricity"]), "status": random.choice(["Open", "In Progress", "Resolved"]), "priority": random.choice(["High", "Medium", "Low"]), "location": random.choice(ZONES), "created": (datetime.now(timezone.utc) - timedelta(hours=random.randint(1, 48))).isoformat()}
            for _ in range(10)
        ]
    }

@api_router.get("/dashboard/traffic")
async def get_traffic_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "traffic",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_traffic_kpis(),
        "insights": generate_insights("traffic", location),
        "charts": {
            "congestion_timeline": generate_chart_data("timeline", 24),
            "speed_by_corridor": [{"corridor": f"Corridor {i}", "speed": random.randint(15, 40), "target": 30} for i in range(1, 8)],
            "junction_efficiency": generate_chart_data("zone_comparison"),
        },
        "heatmap": generate_heatmap_data(),
        "active_incidents": [
            {"id": str(uuid.uuid4())[:8], "type": random.choice(["Accident", "Breakdown", "Construction", "Event"]), "location": f"{random.choice(ZONES)} - Junction {random.randint(1, 20)}", "status": random.choice(["Active", "Responding", "Clearing"]), "reported": (datetime.now(timezone.utc) - timedelta(minutes=random.randint(5, 120))).isoformat()}
            for _ in range(5)
        ]
    }

@api_router.get("/dashboard/waste")
async def get_waste_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "waste",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_waste_kpis(),
        "insights": generate_insights("waste", location),
        "charts": {
            "collection_trend": generate_chart_data("trend"),
            "zone_coverage": generate_chart_data("zone_comparison"),
            "waste_composition": [{"type": t, "value": random.randint(10, 40)} for t in ["Wet", "Dry", "Hazardous", "E-waste", "Construction"]],
        },
        "heatmap": generate_heatmap_data(),
        "fleet_status": [
            {"id": f"VH-{random.randint(100, 999)}", "type": random.choice(["Compactor", "Tipper", "Loader"]), "status": random.choice(["Active", "Idle", "Maintenance"]), "location": random.choice(ZONES), "fill_level": random.randint(20, 95)}
            for _ in range(8)
        ],
        "overflow_predictions": [
            {"bin_id": f"BIN-{random.randint(1000, 9999)}", "location": f"{random.choice(ZONES)}", "current_fill": random.randint(70, 95), "predicted_overflow": f"{random.randint(1, 6)} hours"}
            for _ in range(5)
        ]
    }

@api_router.get("/dashboard/water")
async def get_water_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "water",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_water_kpis(),
        "insights": generate_insights("water", location),
        "charts": {
            "supply_trend": generate_chart_data("timeline", 24),
            "zone_supply_hours": generate_chart_data("zone_comparison"),
            "nrw_trend": generate_chart_data("trend"),
            "quality_metrics": [{"metric": m, "value": round(random.uniform(6, 8), 1) if m == "pH" else random.randint(80, 120)} for m in ["pH", "Chlorine", "TDS", "Turbidity"]],
        },
        "heatmap": generate_heatmap_data(),
        "leak_alerts": [
            {"id": str(uuid.uuid4())[:8], "location": f"{random.choice(ZONES)}, {random.choice(list(BLOCKS.values())[0])}", "severity": random.choice(["High", "Medium", "Low"]), "estimated_loss": f"{random.randint(1000, 50000)} L/day", "status": random.choice(["Detected", "Inspecting", "Repairing"])}
            for _ in range(4)
        ]
    }

@api_router.get("/dashboard/flood")
async def get_flood_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "flood",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_flood_kpis(),
        "insights": generate_insights("flood", location),
        "charts": {
            "rainfall_forecast": [{"hour": f"+{i}h", "rainfall": random.randint(0, 50), "threshold": 30} for i in range(12)],
            "water_level_trend": generate_chart_data("timeline", 12),
            "risk_by_zone": generate_chart_data("zone_comparison"),
        },
        "heatmap": generate_heatmap_data(),
        "risk_zones": [
            {"zone": z, "risk_level": random.choice(["High", "Medium", "Low"]), "water_level": round(random.uniform(0.5, 3.5), 1), "pump_status": random.choice(["Active", "Standby", "Alert"])}
            for z in ZONES
        ],
        "drain_status": [
            {"id": f"DR-{random.randint(100, 999)}", "location": random.choice(ZONES), "status": random.choice(["Clear", "Partial Block", "Blocked"]), "last_cleaned": f"{random.randint(1, 30)} days ago"}
            for _ in range(6)
        ]
    }

@api_router.get("/dashboard/air_quality")
async def get_airquality_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "air_quality",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_airquality_kpis(),
        "insights": generate_insights("air_quality", location),
        "charts": {
            "aqi_trend": generate_chart_data("timeline", 24),
            "pollutant_levels": [{"pollutant": p, "value": random.randint(20, 150), "safe_limit": l} for p, l in [("PM2.5", 60), ("PM10", 100), ("NO2", 80), ("CO", 2), ("O3", 100)]],
            "zone_aqi": generate_chart_data("zone_comparison"),
        },
        "heatmap": generate_heatmap_data(),
        "sensor_status": [
            {"id": f"AQ-{random.randint(100, 999)}", "location": z, "aqi": random.randint(50, 200), "status": random.choice(["Online", "Calibrating", "Offline"]), "last_reading": f"{random.randint(1, 30)} min ago"}
            for z in ZONES
        ]
    }

@api_router.get("/dashboard/building")
async def get_building_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "building",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_building_kpis(),
        "insights": generate_insights("building", location),
        "charts": {
            "approval_pipeline": [{"stage": s, "count": random.randint(20, 100)} for s in ["Submitted", "Under Review", "Corrections", "Approved", "Rejected"]],
            "cycle_time_trend": generate_chart_data("trend"),
            "violation_types": [{"type": t, "count": random.randint(10, 80)} for t in ["FSI", "Setback", "Height", "Parking", "Fire Safety"]],
        },
        "pending_applications": [
            {"id": f"BP-{random.randint(10000, 99999)}", "applicant": f"Applicant {i}", "type": random.choice(["Residential", "Commercial", "Industrial"]), "zone": random.choice(ZONES), "submitted": f"{random.randint(5, 60)} days ago", "stage": random.choice(["Review", "Verification", "Site Inspection"]), "ai_score": random.randint(60, 100)}
            for i in range(1, 9)
        ]
    }

@api_router.get("/dashboard/parking")
async def get_parking_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "parking",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_parking_kpis(),
        "insights": generate_insights("parking", location),
        "charts": {
            "occupancy_trend": generate_chart_data("timeline", 24),
            "revenue_by_zone": generate_chart_data("zone_comparison"),
            "peak_hours": [{"hour": f"{h:02d}:00", "occupancy": random.randint(30, 95)} for h in range(6, 23)],
        },
        "parking_lots": [
            {"id": f"PL-{random.randint(100, 999)}", "name": f"{random.choice(ZONES)} Parking {i}", "capacity": random.randint(50, 500), "occupied": random.randint(20, 480), "revenue_today": f"₹{random.randint(5000, 50000)}", "violations": random.randint(0, 15)}
            for i in range(1, 9)
        ]
    }

@api_router.get("/dashboard/revenue")
async def get_revenue_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    return {
        "dashboard": "revenue",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_revenue_kpis(),
        "insights": generate_insights("revenue", location),
        "charts": {
            "collection_trend": generate_chart_data("trend"),
            "revenue_by_head": [{"head": h, "collected": random.randint(5, 50), "target": random.randint(40, 60)} for h in ["Property Tax", "Water Charges", "Trade License", "Building Permit", "Others"]],
            "zone_efficiency": generate_chart_data("zone_comparison"),
            "payment_mode": [{"mode": m, "value": random.randint(10, 50)} for m in ["Online", "Cash", "Cheque", "UPI", "Card"]],
        },
        "arrears_aging": [
            {"bucket": b, "count": random.randint(1000, 50000), "amount": f"₹{random.randint(10, 500)}L"} for b in ["0-30 days", "30-90 days", "90-180 days", "180-365 days", ">365 days"]
        ]
    }

@api_router.get("/dashboard/personnel")
async def get_personnel_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    depts = ["Engineering", "Health", "Revenue", "Admin", "Technical"]
    return {
        "dashboard": "personnel",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_personnel_kpis(),
        "insights": generate_insights("personnel", location),
        "charts": {
            "attendance_trend": generate_chart_data("trend"),
            "workforce_composition": [{"name": "On-roll", "value": random.randint(2800, 3500)}, {"name": "Contractual", "value": random.randint(800, 1200)}, {"name": "Govt", "value": random.randint(400, 800)}],
            "department_strength": [{"dept": d, "sanctioned": random.randint(100, 500), "filled": random.randint(80, 480)} for d in depts],
            "deployment_coverage_by_zone": [{"zone": z, "value": random.randint(82, 98), "target": 90} for z in ZONES],
            "salary_disbursed_trend": [{"month": m, "value": round(random.uniform(18, 32), 1)} for m in ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]],
            "salary_forecast_accuracy_trend": [{"month": m, "variance": round(random.uniform(1.5, 6), 1)} for m in ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]],
            "dept_kpi_performance": [{"dept": d, "value": random.randint(72, 94), "target": 80} for d in depts],
            "employee_deficit_by_dept": [{"dept": d, "deficit": round(random.uniform(3, 16), 1)} for d in depts],
            "productivity_by_zone": generate_chart_data("zone_comparison"),
        },
        "deployment_status": [
            {"zone": z, "required": random.randint(100, 300), "deployed": random.randint(80, 290), "deficit": random.randint(0, 30), "overtime_hours": random.randint(0, 200)}
            for z in ZONES
        ]
    }

@api_router.get("/dashboard/works")
async def get_works_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    months = ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    return {
        "dashboard": "works",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_works_kpis(),
        "insights": generate_insights("works", location),
        "charts": {
            "project_status": [{"status": s, "count": random.randint(10, 60)} for s in ["Not Started", "In Progress", "Delayed", "Completed", "On Hold"]],
            "total_projects_trend": [{"month": m, "total": random.randint(70, 140)} for m in months],
            "completion_trend": generate_chart_data("trend"),
            "project_completion_rate_trend": [{"month": m, "rate": round(random.uniform(68, 88), 1)} for m in months],
            "payment_status_ratio_by_month": [{"month": m, "value": round(random.uniform(82, 98), 1), "target": 90} for m in months],
            "contractor_payment_delay_trend": [{"month": m, "days": random.randint(5, 22)} for m in months],
            "project_risk_score_trend": [{"month": m, "score": round(random.uniform(18, 55), 1)} for m in months],
            "morning_briefing_index_trend": [{"day": f"Day {i+1}", "score": random.randint(68, 92)} for i in range(7)],
            "budget_utilization": generate_chart_data("zone_comparison"),
        },
        "active_projects": [
            {"id": f"PRJ-{random.randint(1000, 9999)}", "name": f"Project {i}", "type": random.choice(["Road", "Drainage", "Building", "Water", "Bridge"]), "contractor": f"Contractor {chr(65+i)}", "progress": random.randint(10, 95), "budget": f"₹{random.randint(10, 500)}L", "status": random.choice(["On Track", "Delayed", "At Risk"]), "risk_score": random.randint(10, 80)}
            for i in range(8)
        ]
    }

# Word cloud themes for sentiment CSAT feedback (must match frontend)
SENTIMENT_WORD_CLOUD_WORDS = [
    "CWG 2030", "Heritage", "Olympics 2036", "Tourism", "Great Work", "Need Improvement",
    "Infrastructure", "Cleanliness", "Water Supply", "Parks", "Roads", "Safety", "Public Transport",
    "Street Lights", "Drainage", "Smart City", "Green Spaces", "Civic Services", "Digital Services",
    "Response Time", "Transparency", "Grievance Redressal", "Parking", "Traffic", "Health",
    "Waste Management", "Education", "Air Quality", "Housing",
]

# Feedback samples per word. Each item has "text" and "csat_type" (Positive/Constructive) from description sentiment.
CSAT_FEEDBACK_BY_WORD = {
    "CWG 2030": [
        {"text": "Preparations for CWG 2030 are visible; roads and signage improving.", "csat_type": "Positive"},
        {"text": "CWG 2030 infrastructure projects are boosting local employment.", "csat_type": "Positive"},
        {"text": "Excited about CWG 2030; stadium and transport upgrades are on track.", "csat_type": "Positive"},
        {"text": "CWG 2030 has brought more green spaces and pedestrian zones.", "csat_type": "Positive"},
    ],
    "Heritage": [
        {"text": "Heritage walks in the old city are well organized and informative.", "csat_type": "Positive"},
        {"text": "Heritage conservation efforts are appreciated by the community.", "csat_type": "Positive"},
        {"text": "Heritage buildings in the precinct need better maintenance and signage.", "csat_type": "Constructive"},
        {"text": "Thank you for preserving our heritage; the restoration work is commendable.", "csat_type": "Positive"},
    ],
    "Olympics 2036": [
        {"text": "Looking forward to Olympics 2036; hope facilities are ready on time.", "csat_type": "Constructive"},
        {"text": "Olympics 2036 will put the city on the global map.", "csat_type": "Positive"},
        {"text": "Olympics 2036 preparations should include better public transport links.", "csat_type": "Constructive"},
        {"text": "Support for Olympics 2036; hope local athletes get training facilities.", "csat_type": "Positive"},
    ],
    "Tourism": [
        {"text": "Tourism potential is high; need better last-mile connectivity.", "csat_type": "Constructive"},
        {"text": "Tourism department initiatives have improved visitor experience.", "csat_type": "Positive"},
        {"text": "Tourism signage and information kiosks are helpful for outsiders.", "csat_type": "Positive"},
        {"text": "More tourism-friendly amenities like clean toilets and resting areas needed.", "csat_type": "Constructive"},
    ],
    "Great Work": [
        {"text": "Great work by sanitation staff in our area this month.", "csat_type": "Positive"},
        {"text": "Great work on the new park; children love it.", "csat_type": "Positive"},
        {"text": "Great work on the footpath repair; walking is much safer now.", "csat_type": "Positive"},
        {"text": "Great work by the ward office during the recent drive.", "csat_type": "Positive"},
    ],
    "Need Improvement": [
        {"text": "Need improvement in street lighting on the main road.", "csat_type": "Constructive"},
        {"text": "Need improvement in garbage collection frequency.", "csat_type": "Constructive"},
        {"text": "Need improvement in complaint resolution time and follow-up.", "csat_type": "Constructive"},
        {"text": "Need improvement in water pressure during morning hours.", "csat_type": "Constructive"},
    ],
    "Infrastructure": [
        {"text": "Infrastructure upgrades in our ward have reduced waterlogging.", "csat_type": "Positive"},
        {"text": "New footpaths and bridges have made commuting safer.", "csat_type": "Positive"},
        {"text": "Infrastructure for cyclists and pedestrians has improved.", "csat_type": "Positive"},
        {"text": "Drainage and road widening have reduced flooding during rains.", "csat_type": "Positive"},
    ],
    "Cleanliness": [
        {"text": "Cleanliness drive has made the market area much better.", "csat_type": "Positive"},
        {"text": "Sweeping and bin clearance are more regular now.", "csat_type": "Positive"},
        {"text": "Cleanliness in the bus stand and surrounding area has improved.", "csat_type": "Positive"},
        {"text": "Request for more bins and cleaning in the park area.", "csat_type": "Constructive"},
    ],
    "Water Supply": [
        {"text": "Water supply timing has improved; fewer complaints of low pressure.", "csat_type": "Positive"},
        {"text": "Request to extend water supply hours in summer.", "csat_type": "Constructive"},
        {"text": "Water supply was restored quickly after the pipeline repair.", "csat_type": "Positive"},
        {"text": "Regular water supply in our colony; thank you to the department.", "csat_type": "Positive"},
    ],
    "Roads": [
        {"text": "Road resurfacing on the main stretch was done well.", "csat_type": "Positive"},
        {"text": "Potholes on the inner lanes need urgent repair.", "csat_type": "Constructive"},
        {"text": "Road marking and signage have improved traffic flow.", "csat_type": "Positive"},
        {"text": "Request for speed breakers and better road surface on the link road.", "csat_type": "Constructive"},
    ],
    "Safety": [
        {"text": "Street patrols have increased; we feel safer in the evening.", "csat_type": "Positive"},
        {"text": "Request for more CCTV and better lighting near the school.", "csat_type": "Constructive"},
        {"text": "Safety at the bus stop has improved with new lights.", "csat_type": "Positive"},
        {"text": "Women feel safer with the new patrol and helpline.", "csat_type": "Positive"},
    ],
    "Street Lights": [
        {"text": "Street lights on the highway are now working properly.", "csat_type": "Positive"},
        {"text": "Several poles are still non-functional in the colony.", "csat_type": "Constructive"},
        {"text": "New LED street lights have brightened the main road.", "csat_type": "Positive"},
        {"text": "Request to fix flickering lights and replace broken poles.", "csat_type": "Constructive"},
    ],
    "Smart City": [
        {"text": "Smart city app has made it easy to report issues.", "csat_type": "Positive"},
        {"text": "Hope more services get integrated into the digital platform.", "csat_type": "Constructive"},
        {"text": "Smart parking and traffic info on the app are useful.", "csat_type": "Positive"},
        {"text": "Digital payment for civic services is convenient.", "csat_type": "Positive"},
    ],
    "Civic Services": [
        {"text": "Birth certificate and NOC process was smooth and quick.", "csat_type": "Positive"},
        {"text": "Civic centre staff were helpful with document submission.", "csat_type": "Positive"},
        {"text": "Property tax payment and assessment process was clear.", "csat_type": "Positive"},
        {"text": "Encounter certificate and other documents were issued without delay.", "csat_type": "Positive"},
    ],
    "Response Time": [
        {"text": "Complaint was attended within 24 hours; satisfied with response.", "csat_type": "Positive"},
        {"text": "Response time for grievance could be better; had to follow up twice.", "csat_type": "Constructive"},
        {"text": "Quick response to the water leak complaint; thank you.", "csat_type": "Positive"},
        {"text": "Response time for street light repair was acceptable.", "csat_type": "Positive"},
    ],
    "Grievance Redressal": [
        {"text": "Grievance portal is user-friendly; status updates are clear.", "csat_type": "Positive"},
        {"text": "Redressal in our case was delayed; need faster resolution.", "csat_type": "Constructive"},
        {"text": "Grievance was resolved and we received a closure call.", "csat_type": "Positive"},
        {"text": "Appeal process for rejected grievances could be simpler.", "csat_type": "Constructive"},
    ],
    "Traffic": [
        {"text": "Traffic signal timing at the junction has reduced congestion.", "csat_type": "Positive"},
        {"text": "Peak-hour traffic management needs improvement.", "csat_type": "Constructive"},
        {"text": "New U-turn and lane markings have helped traffic flow.", "csat_type": "Positive"},
        {"text": "Request for pedestrian crossing and signal near the school.", "csat_type": "Constructive"},
    ],
    "Waste Management": [
        {"text": "Door-to-door waste collection is consistent in our area.", "csat_type": "Positive"},
        {"text": "Segregation bins are not being used properly; awareness needed.", "csat_type": "Constructive"},
        {"text": "Waste collection timing is convenient; workers are courteous.", "csat_type": "Positive"},
        {"text": "Bulk waste pickup service was helpful during renovation.", "csat_type": "Positive"},
    ],
    "Air Quality": [
        {"text": "Air quality alerts on the app are helpful for planning outdoor activities.", "csat_type": "Positive"},
        {"text": "Construction dust control in the zone needs stricter enforcement.", "csat_type": "Constructive"},
        {"text": "Green cover and tree planting have improved the local environment.", "csat_type": "Positive"},
        {"text": "Industrial emissions in the vicinity need better monitoring.", "csat_type": "Constructive"},
    ],
    "Parks": [
        {"text": "Parks in our ward are well maintained; good for morning walks.", "csat_type": "Positive"},
        {"text": "Request for more benches and shade in the community park.", "csat_type": "Constructive"},
        {"text": "New children's play area in the park is very popular.", "csat_type": "Positive"},
        {"text": "Park lighting and security have improved recently.", "csat_type": "Positive"},
    ],
    "Public Transport": [
        {"text": "BRTS and city bus connectivity has improved our commute.", "csat_type": "Positive"},
        {"text": "Last-mile connectivity from bus stop to colony needs improvement.", "csat_type": "Constructive"},
        {"text": "Bus frequency during peak hours is satisfactory.", "csat_type": "Positive"},
        {"text": "Request for more bus stops and real-time tracking on the app.", "csat_type": "Constructive"},
    ],
    "Drainage": [
        {"text": "Drainage work in the lane has reduced waterlogging during rains.", "csat_type": "Positive"},
        {"text": "Blocked drains near the market need urgent cleaning.", "csat_type": "Constructive"},
        {"text": "Stormwater drains are functioning better after the recent drive.", "csat_type": "Positive"},
        {"text": "Request for covered drains to prevent debris and mosquito breeding.", "csat_type": "Constructive"},
    ],
    "Green Spaces": [
        {"text": "Tree plantation drive has added more green cover in the area.", "csat_type": "Positive"},
        {"text": "Maintenance of green belts along the road could be better.", "csat_type": "Constructive"},
        {"text": "Community garden initiative is appreciated.", "csat_type": "Positive"},
        {"text": "Request for more green spaces and parks in the ward.", "csat_type": "Constructive"},
    ],
    "Digital Services": [
        {"text": "Online application for certificates and permits is convenient.", "csat_type": "Positive"},
        {"text": "App could have more regional language support.", "csat_type": "Constructive"},
        {"text": "Digital payment options for property tax are user-friendly.", "csat_type": "Positive"},
        {"text": "Request for SMS alerts for application status.", "csat_type": "Constructive"},
    ],
    "Transparency": [
        {"text": "Tender and project information on the portal is helpful.", "csat_type": "Positive"},
        {"text": "Would like more clarity on ward-level fund allocation.", "csat_type": "Constructive"},
        {"text": "Transparency in grievance resolution has improved.", "csat_type": "Positive"},
        {"text": "Request for regular updates on ongoing projects.", "csat_type": "Constructive"},
    ],
    "Parking": [
        {"text": "Designated parking zones have reduced roadside chaos.", "csat_type": "Positive"},
        {"text": "Parking availability near the market is still a problem.", "csat_type": "Constructive"},
        {"text": "E-challan for wrong parking is fair; awareness helped.", "csat_type": "Positive"},
        {"text": "Request for more two-wheeler parking in commercial areas.", "csat_type": "Constructive"},
    ],
    "Health": [
        {"text": "Municipal health centre hours are convenient for working people.", "csat_type": "Positive"},
        {"text": "Vaccination and health camps in the ward were well organized.", "csat_type": "Positive"},
        {"text": "Cleanliness at the health centre could be improved.", "csat_type": "Constructive"},
        {"text": "Request for more health camps and awareness drives.", "csat_type": "Constructive"},
    ],
    "Education": [
        {"text": "Municipal school building and facilities have improved.", "csat_type": "Positive"},
        {"text": "Mid-day meal and attendance at corporation schools are good.", "csat_type": "Positive"},
        {"text": "Request for more digital learning tools in corporation schools.", "csat_type": "Constructive"},
        {"text": "Library and reading room in the ward are useful.", "csat_type": "Positive"},
    ],
    "Housing": [
        {"text": "Affordable housing scheme information was clear and process smooth.", "csat_type": "Positive"},
        {"text": "Slum rehabilitation in the area has improved living conditions.", "csat_type": "Positive"},
        {"text": "Request for more transparency in housing lottery and allotment.", "csat_type": "Constructive"},
        {"text": "Basic amenities in the new EWS quarters are adequate.", "csat_type": "Positive"},
    ],
}

def generate_csat_feedback(location: str, count: int = 55) -> List[Dict]:
    """Generate CSAT feedback rows linked to word cloud themes. CSAT type is derived from feedback text sentiment."""
    topics = ["Infrastructure", "Events", "Culture", "Sports", "Services", "Governance", "Tourism", "Development", "Environment", "Safety"]
    providers = ["Citizen App", "Survey", "Ward Office", "Helpline", "Email", "Social Media", "NGO Partner"]
    result = []
    for i in range(count):
        word = random.choice(SENTIMENT_WORD_CLOUD_WORDS)
        samples = CSAT_FEEDBACK_BY_WORD.get(word, [{"text": f"Citizen feedback regarding {word}.", "csat_type": "Positive"}])
        sample = random.choice(samples)
        if isinstance(sample, dict):
            detailed = sample["text"]
            csat_type = sample["csat_type"]
        else:
            detailed = sample
            csat_type = "Positive"
        result.append({
            "id": f"CSAT-{1000 + i}",
            "csat_id": f"CSAT-{1000 + i}",
            "topic": random.choice(topics),
            "mention": random.randint(1, 50),
            "csat_type": csat_type,
            "word_from_cloud": word,
            "feedback_provider": random.choice(providers),
            "detailed_feedback": detailed,
        })
    return result


def generate_feedback_monthly_trend(months: int = 6) -> List[Dict]:
    """Generate monthly trend for positive and constructive feedback counts."""
    now = datetime.now(timezone.utc)
    result = []
    month_names = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
    base_pos, base_const = random.randint(800, 1200), random.randint(500, 900)
    for i in range(months - 1, -1, -1):
        d = now - timedelta(days=30 * i)
        result.append({
            "month": month_names[d.month - 1],
            "positive": max(0, base_pos + random.randint(-150, 200) + (months - i) * 20),
            "constructive": max(0, base_const + random.randint(-100, 150) + (months - i) * 15),
        })
    return result


@api_router.get("/dashboard/sentiment")
async def get_sentiment_dashboard(
    zone: Optional[str] = None,
    block: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    location = resolve_location(zone=zone, block=block)
    feedback_trend = generate_feedback_monthly_trend(6)
    total_positive = sum(t["positive"] for t in feedback_trend)
    total_constructive = sum(t["constructive"] for t in feedback_trend)
    return {
        "dashboard": "sentiment",
        "location": location,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "kpis": generate_sentiment_kpis(),
        "insights": generate_insights("sentiment", location),
        "charts": {
            "sentiment_trend": generate_chart_data("trend"),
            "topic_distribution": [{"topic": t, "mentions": random.randint(50, 500), "sentiment": round(random.uniform(-0.5, 0.8), 2)} for t in ["Roads", "Water", "Sanitation", "Traffic", "Safety", "Corruption", "Development"]],
            "zone_sentiment": generate_chart_data("zone_comparison"),
            "feedback_overview": {"positive": total_positive, "constructive": total_constructive},
            "feedback_monthly_trend": feedback_trend,
        },
        "trending_topics": [
            {"topic": t, "mentions": random.randint(100, 1000), "change": f"{random.choice(['+', '-'])}{random.randint(5, 50)}%", "sentiment": random.choice(["Positive", "Negative", "Neutral"])}
            for t in ["Road Repairs", "Water Supply", "Garbage Collection", "Traffic Signals", "Street Lights"]
        ],
        "hotspot_wards": [
            {"ward": random.choice(list(BLOCKS.values())[0]), "zone": random.choice(ZONES), "risk_score": random.randint(60, 95), "primary_issue": random.choice(["Water", "Roads", "Sanitation"]), "trend": random.choice(["Rising", "Stable", "Declining"])}
            for _ in range(5)
        ],
        "csat_feedback": generate_csat_feedback(location, 80),
    }

# Real-time simulation endpoint
@api_router.get("/realtime/updates")
async def get_realtime_updates():
    return {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "alerts": generate_alerts()[:3],
        "kpi_updates": {
            "complaints_today": random.randint(200, 400),
            "resolved_today": random.randint(150, 350),
            "active_alerts": random.randint(5, 20),
            "avg_aqi": random.randint(60, 150),
            "traffic_index": round(random.uniform(0.5, 0.9), 2)
        },
        "live_metrics": [
            {"metric": "Grievances/min", "value": random.randint(1, 5)},
            {"metric": "Vehicles/junction", "value": random.randint(100, 500)},
            {"metric": "Water pressure", "value": f"{random.randint(2, 5)} bar"},
        ]
    }

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def startup():
    # Create default users if not exist
    admin = await db.users.find_one({"username": "commissioner"})
    if not admin:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "username": "commissioner",
            "password_hash": hash_password("admin123"),
            "role": "commissioner",
            "department": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        # Create department heads
        for dept in ["grievance", "traffic", "waste", "water"]:
            await db.users.insert_one({
                "id": str(uuid.uuid4()),
                "username": f"{dept}_head",
                "password_hash": hash_password("dept123"),
                "role": "department_head",
                "department": dept,
                "created_at": datetime.now(timezone.utc).isoformat()
            })
    logger.info("UrbanAI Command Center API started successfully")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
