import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NavigationProvider } from './contexts/NavigationContext';
import { SimulationProvider } from './contexts/SimulationContext';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { Toaster } from './components/ui/sonner';

// Pages
import LoginPage from './pages/LoginPage';
import CommissionerDashboard from './pages/dashboards/CommissionerDashboard';
import GrievanceDashboard from './pages/dashboards/GrievanceDashboard';
import TrafficDashboard from './pages/dashboards/TrafficDashboard';
import WasteDashboard from './pages/dashboards/WasteDashboard';
import WaterDashboard from './pages/dashboards/WaterDashboard';
import FloodDashboard from './pages/dashboards/FloodDashboard';
import AirQualityDashboard from './pages/dashboards/AirQualityDashboard';
import BuildingDashboard from './pages/dashboards/BuildingDashboard';
import ParkingDashboard from './pages/dashboards/ParkingDashboard';
import RevenueDashboard from './pages/dashboards/RevenueDashboard';
import PersonnelDashboard from './pages/dashboards/PersonnelDashboard';
import WorksDashboard from './pages/dashboards/WorksDashboard';
import SentimentDashboard from './pages/dashboards/SentimentDashboard';

import './App.css';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-400 text-sm">Loading UrbanAI...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard/commissioner" replace />} />
        <Route path="commissioner" element={<CommissionerDashboard />} />
        <Route path="grievance" element={<GrievanceDashboard />} />
        <Route path="traffic" element={<TrafficDashboard />} />
        <Route path="waste" element={<WasteDashboard />} />
        <Route path="water" element={<WaterDashboard />} />
        <Route path="flood" element={<FloodDashboard />} />
        <Route path="air-quality" element={<AirQualityDashboard />} />
        <Route path="building" element={<BuildingDashboard />} />
        <Route path="parking" element={<ParkingDashboard />} />
        <Route path="revenue" element={<RevenueDashboard />} />
        <Route path="personnel" element={<PersonnelDashboard />} />
        <Route path="works" element={<WorksDashboard />} />
        <Route path="sentiment" element={<SentimentDashboard />} />
      </Route>

      <Route path="/" element={<Navigate to="/dashboard/commissioner" replace />} />
      <Route path="*" element={<Navigate to="/dashboard/commissioner" replace />} />
    </Routes>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NavigationProvider>
          <SimulationProvider>
            <div className="App min-h-screen bg-[#020617]">
              <AppRoutes />
              <Toaster position="top-right" theme="dark" richColors />
            </div>
          </SimulationProvider>
        </NavigationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
