import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { useSimulation } from '../../contexts/SimulationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, StatusBadge, ProgressBar, MetricChange } from '../../components/common/DataTable';
import { ChartCard, TimelineChart, TrendChart, ComparisonBarChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import {
  Building2,
  TrendingUp,
  Activity,
  MapPin,
  Clock,
  BarChart3,
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CommissionerDashboard() {
  const { token } = useAuth();
  const { drillDown, getCurrentLocation } = useNavigation();
  const { realtimeData } = useSimulation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const params = {};
        if (drillDown.zone) params.zone = drillDown.zone;
        if (drillDown.block) params.block = drillDown.block;

        const response = await axios.get(`${API_URL}/dashboard/commissioner`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch commissioner dashboard:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 60000);
    return () => clearInterval(interval);
  }, [token, drillDown]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const location = getCurrentLocation();
  
  const alertColumns = [
    { key: 'type', label: 'Type', render: (val) => <StatusBadge status={val} /> },
    { key: 'department', label: 'Dept', render: (val) => <span className="text-slate-600 font-medium">{val}</span> },
    { key: 'title', label: 'Alert', render: (val) => <span className="text-slate-800 font-medium">{val}</span> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-500">{val}</span> },
    {
      key: 'timestamp',
      label: 'Time',
      render: (val) => <span className="text-xs text-slate-400">{new Date(val).toLocaleTimeString()}</span>,
    },
  ];

  const rankingColumns = [
    { key: 'rank', label: '#', width: '40px', render: (val) => <span className="font-mono text-orange-500 font-bold">{val}</span> },
    { key: 'name', label: 'Ward', render: (val) => <span className="text-slate-800 font-medium">{val}</span> },
    { key: 'zone', label: 'Zone', render: (val) => <span className="text-slate-500">{val}</span> },
    { key: 'score', label: 'Score', render: (val) => <span className="font-mono text-teal-600 font-semibold">{val}</span> },
    { key: 'change', label: 'Change', render: (val) => <MetricChange value={val} suffix="" /> },
  ];

  return (
    <div className="space-y-6" data-testid="commissioner-dashboard">
      {/* Header Info */}
      <div className="flex items-center justify-between animate-fade-in-up">
        <div>
          <h2 className="font-heading text-2xl font-bold text-slate-800">Executive Dashboard</h2>
          <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
            <MapPin className="w-3 h-3" />
            {location.value} • Last updated: {data.timestamp ? new Date(data.timestamp).toLocaleString() : 'Live'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-teal-100 text-teal-700 px-3 py-1 border border-teal-200/60 shadow-sm">System Operational</Badge>
        </div>
      </div>

      <DashboardTabs insights={data.insights || []}>
        <>
          <PriorityActionsStrip insights={data.insights} maxItems={6} className="animate-fade-in-up" />
          <KPIGrid kpis={data.kpis} columns={6} size="default" />
          <div className="w-full space-y-8">
          {/* Department Status - full width */}
          <div className="animate-stagger-2 bg-white rounded-xl shadow-sm border border-slate-100/80 p-4 card-wow">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-5 h-5 text-orange-500" />
              <h3 className="font-heading font-semibold text-slate-800">Department Health Status</h3>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              {data.department_status?.map((dept) => (
                <div
                  key={dept.name}
                  className="p-3 rounded-lg bg-slate-50 border border-slate-100"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm text-slate-700 font-medium">{dept.name}</span>
                    <StatusBadge status={dept.status} />
                  </div>
                  <ProgressBar value={dept.health} />
                </div>
              ))}
            </div>
          </div>

          {/* Charts Row - larger */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Service Efficiency Trend" subtitle="Last 7 days">
              <TrendChart data={data.charts?.service_efficiency_trend || []} height={260} />
            </ChartCard>
            <ChartCard title="Zone Performance" subtitle="Current scores">
              <ComparisonBarChart data={data.charts?.zone_performance || []} height={260} />
            </ChartCard>
          </div>

          {/* Complaint Timeline - full width, taller */}
          <ChartCard title="Complaint Inflow Timeline" subtitle="Today (hourly)">
            <TimelineChart data={data.charts?.complaint_timeline || []} height={240} />
          </ChartCard>

          {/* Alerts + Top Wards side by side to fill width */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="animate-stagger-4 bg-white rounded-xl shadow-sm border border-slate-100/80 overflow-hidden card-wow">
              <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-amber-500" />
                  <h3 className="font-heading font-semibold text-slate-800">Active Alerts</h3>
                </div>
                <Badge className="bg-amber-100 text-amber-700">
                  {data.alerts?.filter((a) => a.type === 'critical').length} Critical
                </Badge>
              </div>
              <DataTable columns={alertColumns} data={data.alerts || []} maxHeight={280} />
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-100/80 overflow-hidden">
              <div className="p-4 border-b border-gray-100 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-teal-500" />
                <h3 className="font-heading font-semibold text-slate-800">Top Performing Wards</h3>
              </div>
              <DataTable columns={rankingColumns} data={data.ward_rankings || []} maxHeight={280} />
            </div>
          </div>
      </div>

      {/* Quick Stats from Realtime */}
      {realtimeData && (
        <div className="animate-stagger-5 bg-white rounded-xl shadow-sm border border-slate-100/80 p-4 card-wow">
          <div className="flex items-center gap-2 mb-4">
            <Clock className="w-5 h-5 text-blue-500" />
            <h3 className="font-heading font-semibold text-slate-800">Real-time Metrics</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {realtimeData.live_metrics?.map((metric) => (
              <div key={metric.metric} className="text-center p-3 bg-slate-50 rounded-lg">
                <p className="text-2xl font-heading font-bold text-slate-800">{metric.value}</p>
                <p className="text-xs text-slate-500">{metric.metric}</p>
              </div>
            ))}
            <div className="text-center p-3 bg-teal-50 rounded-lg">
              <p className="text-2xl font-heading font-bold text-teal-600">
                {realtimeData.kpi_updates?.resolved_today}
              </p>
              <p className="text-xs text-slate-500">Resolved Today</p>
            </div>
            <div className="text-center p-3 bg-amber-50 rounded-lg">
              <p className="text-2xl font-heading font-bold text-amber-600">
                {realtimeData.kpi_updates?.active_alerts}
              </p>
              <p className="text-xs text-slate-500">Active Alerts</p>
            </div>
          </div>
        </div>
      )}
        </>
      </DashboardTabs>
    </div>
  );
}
