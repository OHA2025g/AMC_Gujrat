import React, { createContext, useContext, useState, useCallback } from 'react';

const NavigationContext = createContext(null);

export const NavigationProvider = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    localStorage.getItem('urbanai_sidebar_collapsed') === 'true'
  );
  const [drillDown, setDrillDown] = useState({
    city: 'Ahmedabad',
    zone: null,
    block: null,
    nagar: null,
    area: null,
    road: null,
  });

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const newValue = !prev;
      localStorage.setItem('urbanai_sidebar_collapsed', String(newValue));
      return newValue;
    });
  }, []);

  const setDrillDownLevel = useCallback((level, value) => {
    setDrillDown((prev) => {
      const newDrillDown = { ...prev };
      const levels = ['city', 'zone', 'block', 'nagar', 'area', 'road'];
      const levelIndex = levels.indexOf(level);
      
      // Set the selected level
      newDrillDown[level] = value;
      
      // Clear all levels below
      for (let i = levelIndex + 1; i < levels.length; i++) {
        newDrillDown[levels[i]] = null;
      }
      
      return newDrillDown;
    });
  }, []);

  const resetDrillDown = useCallback(() => {
    setDrillDown({
      city: 'Ahmedabad',
      zone: null,
      block: null,
      nagar: null,
      area: null,
      road: null,
    });
  }, []);

  const getCurrentLocation = useCallback(() => {
    const levels = ['road', 'area', 'nagar', 'block', 'zone', 'city'];
    for (const level of levels) {
      if (drillDown[level]) {
        return { level, value: drillDown[level] };
      }
    }
    return { level: 'city', value: 'Ahmedabad' };
  }, [drillDown]);

  const getBreadcrumbs = useCallback(() => {
    const crumbs = [];
    const levels = ['city', 'zone', 'block', 'nagar', 'area', 'road'];
    
    for (const level of levels) {
      if (drillDown[level]) {
        crumbs.push({ level, value: drillDown[level] });
      } else {
        break;
      }
    }
    
    return crumbs;
  }, [drillDown]);

  return (
    <NavigationContext.Provider
      value={{
        sidebarCollapsed,
        toggleSidebar,
        drillDown,
        setDrillDownLevel,
        resetDrillDown,
        getCurrentLocation,
        getBreadcrumbs,
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return context;
};
