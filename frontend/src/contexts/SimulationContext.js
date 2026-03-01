import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const SimulationContext = createContext(null);

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const SimulationProvider = ({ children }) => {
  const [realtimeData, setRealtimeData] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [isLive, setIsLive] = useState(true);
  const [updateInterval, setUpdateInterval] = useState(30000); // 30 seconds default

  const fetchRealtimeUpdates = useCallback(async () => {
    if (!isLive) return;
    
    try {
      const token = localStorage.getItem('urbanai_token');
      const response = await axios.get(`${API_URL}/realtime/updates`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      setRealtimeData(response.data);
      setLastUpdate(new Date());
    } catch (error) {
      console.error('Failed to fetch realtime updates:', error);
    }
  }, [isLive]);

  useEffect(() => {
    fetchRealtimeUpdates();
    const interval = setInterval(fetchRealtimeUpdates, updateInterval);
    return () => clearInterval(interval);
  }, [fetchRealtimeUpdates, updateInterval]);

  const toggleLive = () => setIsLive(!isLive);

  const refreshNow = () => fetchRealtimeUpdates();

  return (
    <SimulationContext.Provider
      value={{
        realtimeData,
        lastUpdate,
        isLive,
        toggleLive,
        refreshNow,
        setUpdateInterval,
      }}
    >
      {children}
    </SimulationContext.Provider>
  );
};

export const useSimulation = () => {
  const context = useContext(SimulationContext);
  if (!context) {
    throw new Error('useSimulation must be used within a SimulationProvider');
  }
  return context;
};
