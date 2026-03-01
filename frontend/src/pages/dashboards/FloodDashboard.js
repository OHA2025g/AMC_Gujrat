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
import { CloudRain, MapPin, AlertTriangle, Gauge } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function FloodDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/flood`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch flood dashboard:', error);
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

  const riskZoneColumns = [
    { key: 'zone', label: 'Zone', render: (val) => <span className="text-white font-medium">{val}</span> },
    { key: 'risk_level', label: 'Risk Level', render: (val) => <StatusBadge status={val} /> },
    { key: 'water_level', label: 'Water Level', render: (val) => <span className="font-mono text-blue-400">{val}m</span> },
    { key: 'pump_status', label: 'Pumps', render: (val) => <StatusBadge status={val} /> },
  ];

  const drainColumns = [
    { key: 'id', label: 'Drain ID', render: (val) => <span className="font-mono text-blue-400">{val}</span> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-300">{val}</span> },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    { key: 'last_cleaned', label: 'Last Cleaned', render: (val) => <span className="text-xs text-slate-500">{val}</span> },
  ];

  const rainfallData = data.charts?.rainfall_forecast?.map(r => ({
    name: r.hour,
    value: r.rainfall,
    target: r.threshold
  })) || [];

  return (
    <div className="space-y-6" data-testid="flood-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-sky-500/10 rounded-lg border border-sky-500/20">
            <CloudRain className="w-6 h-6 text-sky-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Flood Early Warning System</h2>
            <p className="text-sm text-slate-400 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {location.value}
            </p>
          </div>
        </div>
        <Badge className="badge-success">Monitoring Active</Badge>
      </div>

      <DashboardTabs insights={data.insights || []}>
        <>
      <PriorityActionsStrip insights={data.insights} maxItems={6} />
      <KPIGrid kpis={data.kpis} columns={6} />
      <div className="w-full space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ChartCard title="Rainfall Forecast" subtitle="Next 12 hours">
              <HorizontalBarChart data={rainfallData} height={250} />
            </ChartCard>
            <ChartCard title="Water Level Trend" subtitle="Today">
              <TimelineChart data={data.charts?.water_level_trend || []} color="#0ea5e9" height={250} />
            </ChartCard>
          </div>

          <ChartCard title="Risk by Zone" subtitle="Current assessment">
            <ComparisonBarChart data={data.charts?.risk_by_zone || []} height={200} />
          </ChartCard>

          {/* Risk Zones */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  Zone Risk Status
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={riskZoneColumns} data={data.risk_zones || []} maxHeight={250} />
            </CardContent>
          </Card>

          {/* Drain Status */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <Gauge className="w-5 h-5 text-blue-400" />
                  Drain Monitoring
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={drainColumns} data={data.drain_status || []} maxHeight={200} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
