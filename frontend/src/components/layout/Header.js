import React, { useState, useEffect } from 'react';
import { useNavigation } from '../../contexts/NavigationContext';
import { useSimulation } from '../../contexts/SimulationContext';
import { useAuth } from '../../contexts/AuthContext';
import {
  ChevronRight,
  RefreshCw,
  Radio,
  Bell,
  Search,
  MapPin,
  Download,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '../ui/dropdown-menu';
import { Badge } from '../ui/badge';
import axios from 'axios';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export const Header = ({ title, subtitle }) => {
  const { sidebarCollapsed, drillDown, setDrillDownLevel, getBreadcrumbs, resetDrillDown } = useNavigation();
  const { isLive, toggleLive, lastUpdate, refreshNow, realtimeData } = useSimulation();
  const { token } = useAuth();
  const [hierarchy, setHierarchy] = useState({});
  const [searchQuery, setSearchQuery] = useState('');

  const breadcrumbs = getBreadcrumbs();
  const alerts = realtimeData?.alerts || [];
  const criticalAlerts = alerts.filter((a) => a.type === 'critical');

  useEffect(() => {
    const fetchHierarchy = async () => {
      try {
        const levels = ['zone', 'block', 'nagar', 'area', 'road'];
        const currentLevel = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : null;
        const nextLevelIndex = currentLevel ? levels.indexOf(currentLevel.level) + 1 : 0;
        
        if (nextLevelIndex < levels.length) {
          const nextLevel = levels[nextLevelIndex];
          const parent = currentLevel?.value?.toLowerCase().replace(/ /g, '_') || null;
          
          const response = await axios.get(`${API_URL}/hierarchy/${nextLevel}`, {
            params: { parent },
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          });
          
          setHierarchy((prev) => ({ ...prev, [nextLevel]: response.data.data }));
        }
      } catch (error) {
        console.error('Failed to fetch hierarchy:', error);
      }
    };

    fetchHierarchy();
  }, [breadcrumbs, token]);

  const getNextLevel = () => {
    const levels = ['zone', 'block', 'nagar', 'area', 'road'];
    const currentLevel = breadcrumbs.length > 0 ? breadcrumbs[breadcrumbs.length - 1] : null;
    const nextLevelIndex = currentLevel ? levels.indexOf(currentLevel.level) + 1 : 0;
    return nextLevelIndex < levels.length ? levels[nextLevelIndex] : null;
  };

  const nextLevel = getNextLevel();
  const nextLevelData = nextLevel ? hierarchy[nextLevel] || [] : [];

  return (
    <header
      data-testid="header"
      className={`fixed top-0 right-0 h-16 bg-[#0f172a] z-40 flex items-center justify-between px-6 transition-all duration-300 ${
        sidebarCollapsed ? 'left-16' : 'left-64'
      }`}
    >
      {/* Left Section - Breadcrumbs & Title */}
      <div className="flex items-center gap-4">
        {/* Breadcrumbs */}
        <nav className="flex items-center gap-1 text-sm" data-testid="breadcrumbs">
          <span
            onClick={resetDrillDown}
            className="text-slate-400 hover:text-orange-400 transition-colors duration-200 cursor-pointer flex items-center gap-1"
          >
            <MapPin className="w-3 h-3" />
            Ahmedabad
          </span>
          {breadcrumbs.slice(1).map((crumb, index) => (
            <React.Fragment key={crumb.level}>
              <ChevronRight className="w-3 h-3 text-slate-600" />
              <span
                onClick={() => setDrillDownLevel(crumb.level, crumb.value)}
                className={
                  index === breadcrumbs.length - 2
                    ? 'text-white font-medium'
                    : 'text-slate-400 hover:text-orange-400 cursor-pointer'
                }
              >
                {crumb.value}
              </span>
            </React.Fragment>
          ))}
          
          {/* Drill-down Dropdown */}
          {nextLevel && nextLevelData.length > 0 && (
            <>
              <ChevronRight className="w-3 h-3 text-slate-600" />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-slate-400 hover:text-orange-400 hover:bg-slate-800"
                    data-testid="drilldown-trigger"
                  >
                    Select {nextLevel.charAt(0).toUpperCase() + nextLevel.slice(1)}
                    <ChevronRight className="w-3 h-3 ml-1" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="bg-white border-gray-200 max-h-64 overflow-auto shadow-lg">
                  <DropdownMenuLabel className="text-slate-500 text-xs uppercase">
                    {nextLevel}s
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-100" />
                  {nextLevelData.map((item) => (
                    <DropdownMenuItem
                      key={item.id}
                      onClick={() => setDrillDownLevel(nextLevel, item.name)}
                      className="text-slate-700 hover:bg-orange-50 hover:text-orange-600 cursor-pointer"
                      data-testid={`drilldown-${item.id}`}
                    >
                      {item.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </nav>
      </div>

      {/* Right Section - Actions */}
      <div className="flex items-center gap-3">
        {/* Last Update */}
        {lastUpdate && (
          <span className="text-xs text-slate-500">
            Last updated: {lastUpdate.toLocaleTimeString()}
          </span>
        )}

        {/* Refresh */}
        <Button
          variant="ghost"
          size="sm"
          onClick={refreshNow}
          className="h-8 gap-2 text-slate-400 hover:text-white hover:bg-slate-800"
          data-testid="refresh-btn"
        >
          <RefreshCw className="w-4 h-4" />
          <span className="text-xs">Refresh</span>
        </Button>

        {/* Export */}
        <Button
          variant="default"
          size="sm"
          className="h-8 gap-2 bg-orange-500 hover:bg-orange-600 text-white"
          data-testid="export-btn"
        >
          <Download className="w-4 h-4" />
          <span className="text-xs">Export Report</span>
        </Button>

        {/* Live Status */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${isLive ? 'bg-emerald-500/20' : 'bg-slate-700'}`}>
          <div className={`w-2 h-2 rounded-full ${isLive ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
          <span className={`text-xs font-medium ${isLive ? 'text-emerald-400' : 'text-slate-400'}`}>
            {isLive ? 'Dashboard data refreshed' : 'Paused'}
          </span>
        </div>

        {/* Alerts */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 relative text-slate-400 hover:text-white hover:bg-slate-800"
              data-testid="alerts-trigger"
            >
              <Bell className="w-4 h-4" />
              {criticalAlerts.length > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 rounded-full text-[10px] font-bold flex items-center justify-center text-white animate-pulse">
                  {criticalAlerts.length}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80 bg-white border-gray-200 shadow-lg">
            <DropdownMenuLabel className="text-slate-600 text-xs uppercase flex items-center justify-between">
              Alerts
              <Badge className="bg-red-100 text-red-600">
                {alerts.length} Active
              </Badge>
            </DropdownMenuLabel>
            <DropdownMenuSeparator className="bg-gray-100" />
            {alerts.slice(0, 5).map((alert) => (
              <DropdownMenuItem
                key={alert.id}
                className="flex flex-col items-start gap-1 p-3 hover:bg-slate-50 cursor-pointer"
              >
                <div className="flex items-center gap-2 w-full">
                  <Badge
                    className={`text-[10px] ${
                      alert.type === 'critical'
                        ? 'bg-red-100 text-red-600'
                        : alert.type === 'warning'
                        ? 'bg-amber-100 text-amber-600'
                        : 'bg-blue-100 text-blue-600'
                    }`}
                  >
                    {alert.type}
                  </Badge>
                  <span className="text-xs text-slate-500">{alert.department}</span>
                </div>
                <p className="text-sm text-slate-700 font-medium">{alert.title}</p>
                <p className="text-xs text-slate-400">{alert.location}</p>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
};
