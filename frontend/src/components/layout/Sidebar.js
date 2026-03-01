import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import {
  LayoutDashboard,
  MessageSquare,
  Car,
  Trash2,
  Droplets,
  CloudRain,
  Wind,
  Building2,
  ParkingCircle,
  Wallet,
  Users,
  Hammer,
  HeartPulse,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Shield,
  Settings,
  HelpCircle,
} from 'lucide-react';
import { Button } from '../ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '../ui/tooltip';

const menuItems = [
  { id: 'commissioner', name: 'Executive Dashboard', icon: LayoutDashboard, path: '/dashboard/commissioner', role: 'all' },
  { id: 'grievance', name: 'Grievance Management', icon: MessageSquare, path: '/dashboard/grievance', role: 'all' },
  { id: 'traffic', name: 'Traffic Management', icon: Car, path: '/dashboard/traffic', role: 'all' },
  { id: 'waste', name: 'Waste Management', icon: Trash2, path: '/dashboard/waste', role: 'all' },
  { id: 'water', name: 'Water Management', icon: Droplets, path: '/dashboard/water', role: 'all' },
  { id: 'flood', name: 'Flood Warning', icon: CloudRain, path: '/dashboard/flood', role: 'all' },
  { id: 'air_quality', name: 'Air Quality', icon: Wind, path: '/dashboard/air-quality', role: 'all' },
  { id: 'building', name: 'Building Plans', icon: Building2, path: '/dashboard/building', role: 'all' },
  { id: 'parking', name: 'Smart Parking', icon: ParkingCircle, path: '/dashboard/parking', role: 'all' },
  { id: 'revenue', name: 'Revenue & Finance', icon: Wallet, path: '/dashboard/revenue', role: 'all' },
  { id: 'personnel', name: 'Personnel', icon: Users, path: '/dashboard/personnel', role: 'all' },
  { id: 'works', name: 'Projects & Works', icon: Hammer, path: '/dashboard/works', role: 'all' },
  { id: 'sentiment', name: 'Citizen Sentiment', icon: HeartPulse, path: '/dashboard/sentiment', role: 'all' },
];

export const Sidebar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isCommissioner, canAccessDashboard } = useAuth();
  const { sidebarCollapsed, toggleSidebar } = useNavigation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredMenuItems = menuItems.filter((item) => {
    if (isCommissioner) return true;
    return canAccessDashboard(item.id);
  });

  return (
    <TooltipProvider>
      <aside
        data-testid="sidebar"
        className={`fixed left-0 top-0 h-full bg-white border-r border-gray-200 z-50 flex flex-col transition-all duration-300 ${
          sidebarCollapsed ? 'w-16' : 'w-64'
        }`}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-gray-100">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">U</span>
              </div>
              <div>
                <h1 className="font-heading font-bold text-base text-slate-800 tracking-tight">
                  UrbanAI
                </h1>
                <p className="text-[10px] text-slate-400 uppercase tracking-wider">
                  Ahmedabad City
                </p>
              </div>
            </div>
          )}
          {sidebarCollapsed && (
            <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center mx-auto">
              <span className="text-white font-bold text-sm">U</span>
            </div>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleSidebar}
            className="h-8 w-8 text-slate-400 hover:text-slate-600 hover:bg-slate-100"
            data-testid="toggle-sidebar-btn"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-4 scrollbar-thin">
          <div className="px-2 space-y-1">
            {filteredMenuItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              const navItem = (
                <div
                  key={item.id}
                  onClick={() => navigate(item.path)}
                  data-testid={`nav-${item.id}`}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200 ${
                    isActive
                      ? 'bg-orange-50 text-orange-600 font-medium'
                      : 'text-slate-600 hover:text-orange-600 hover:bg-orange-50/50'
                  }`}
                >
                  <Icon className={`w-5 h-5 flex-shrink-0 ${isActive ? 'text-orange-500' : ''}`} />
                  {!sidebarCollapsed && (
                    <span className="text-sm truncate">{item.name}</span>
                  )}
                </div>
              );

              if (sidebarCollapsed) {
                return (
                  <Tooltip key={item.id} delayDuration={0}>
                    <TooltipTrigger asChild>{navItem}</TooltipTrigger>
                    <TooltipContent side="right" className="bg-slate-800 text-white border-slate-700">
                      <p>{item.name}</p>
                    </TooltipContent>
                  </Tooltip>
                );
              }

              return navItem;
            })}
          </div>

          {/* Bottom menu items */}
          {!sidebarCollapsed && (
            <div className="px-2 mt-6 pt-6 border-t border-gray-100 space-y-1">
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors">
                <Settings className="w-5 h-5" />
                <span className="text-sm">Settings</span>
              </div>
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-50 cursor-pointer transition-colors">
                <HelpCircle className="w-5 h-5" />
                <span className="text-sm">Help & Support</span>
              </div>
            </div>
          )}
        </nav>

        {/* User Info & Logout */}
        <div className="border-t border-gray-100 p-4">
          {!sidebarCollapsed && user && (
            <div className="mb-3 px-2">
              <p className="text-sm font-medium text-slate-800 truncate">{user.username}</p>
              <p className="text-xs text-slate-400">
                {user.role === 'commissioner' ? 'Commissioner' : `${user.department || 'Dept'} Head`}
              </p>
            </div>
          )}
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                onClick={handleLogout}
                className={`w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 ${
                  sidebarCollapsed ? 'px-3' : ''
                }`}
                data-testid="logout-btn"
              >
                <LogOut className="w-5 h-5" />
                {!sidebarCollapsed && <span className="ml-3">Sign Out</span>}
              </Button>
            </TooltipTrigger>
            {sidebarCollapsed && (
              <TooltipContent side="right" className="bg-slate-800 text-white border-slate-700">
                <p>Sign Out</p>
              </TooltipContent>
            )}
          </Tooltip>
        </div>
      </aside>
    </TooltipProvider>
  );
};
