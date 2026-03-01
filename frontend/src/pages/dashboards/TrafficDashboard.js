import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, StatusBadge } from '../../components/common/DataTable';
import { ChartCard, TimelineChart, ComparisonBarChart, HorizontalBarChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Car, MapPin, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function TrafficDashboard() {
  const { token } = useAuth();
  const { drillDown, getCurrentLocation } = useNavigation();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const params = {};
        if (drillDown.zone) params.zone = drillDown.zone;
        if (drillDown.block) params.block = drillDown.block;

        const response = await axios.get(`${API_URL}/dashboard/traffic`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch traffic dashboard:', error);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [token, drillDown]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const location = getCurrentLocation();

  const incidentColumns = [
    { key: 'id', label: 'ID', render: (val) => <span className="font-mono text-blue-400">#{val}</span> },
    { key: 'type', label: 'Type', render: (val) => <Badge className="badge-neutral">{val}</Badge> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-300">{val}</span> },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    {
      key: 'reported',
      label: 'Reported',
      render: (val) => <span className="text-xs text-slate-500">{new Date(val).toLocaleTimeString()}</span>,
    },
  ];

  const corridorData = data.charts?.speed_by_corridor?.map(c => ({
    name: c.corridor,
    value: c.speed,
    target: c.target
  })) || [];

  return (
    <div className="space-y-6" data-testid="traffic-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/20">
            <Car className="w-6 h-6 text-cyan-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Traffic Management</h2>
            <p className="text-sm text-slate-400 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {location.value}
            </p>
          </div>
        </div>
      </div>

      <DashboardTabs insights={data.insights || []}>
        <>
      <PriorityActionsStrip insights={data.insights} maxItems={6} />
      <KPIGrid kpis={data.kpis} columns={4} />
      <div className="w-full space-y-8">
        <ChartCard title="Congestion Index Timeline" subtitle="Today (hourly)">
          <TimelineChart data={data.charts?.congestion_timeline || []} color="#0ea5e9" height={220} />
        </ChartCard>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ChartCard title="Speed by Corridor" subtitle="Average km/h">
            <HorizontalBarChart data={corridorData} height={260} />
          </ChartCard>
          <ChartCard title="Junction Efficiency" subtitle="By zone">
            <ComparisonBarChart data={data.charts?.junction_efficiency || []} height={260} />
          </ChartCard>
        </div>
        <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  Active Incidents
                </CardTitle>
                <Badge className="badge-warning">{data.active_incidents?.length} Active</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={incidentColumns} data={data.active_incidents || []} maxHeight={250} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
