import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, StatusBadge } from '../../components/common/DataTable';
import { ChartCard, TimelineChart, TrendChart, ComparisonBarChart, HorizontalBarChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Droplets, MapPin, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function WaterDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/water`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch water dashboard:', error);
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
        <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!data) return null;

  const location = getCurrentLocation();

  const leakColumns = [
    { key: 'id', label: 'ID', render: (val) => <span className="font-mono text-blue-400">#{val}</span> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-300">{val}</span> },
    { key: 'severity', label: 'Severity', render: (val) => <StatusBadge status={val} /> },
    { key: 'estimated_loss', label: 'Est. Loss', render: (val) => <span className="text-amber-400 font-mono">{val}</span> },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
  ];

  const qualityData = data.charts?.quality_metrics?.map(q => ({
    name: q.metric,
    value: q.value
  })) || [];

  return (
    <div className="space-y-6" data-testid="water-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <Droplets className="w-6 h-6 text-blue-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Water Management (IWMS)</h2>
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
        <ChartCard title="Supply Timeline" subtitle="Today (hourly)">
          <TimelineChart data={data.charts?.supply_trend || []} color="#3b82f6" height={220} />
        </ChartCard>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Zone Supply Hours" subtitle="Average hours/day">
              <ComparisonBarChart data={data.charts?.zone_supply_hours || []} height={220} />
            </ChartCard>
            <ChartCard title="NRW Trend" subtitle="Non-revenue water %">
              <TrendChart data={data.charts?.nrw_trend || []} height={220} />
            </ChartCard>
          </div>

          <ChartCard title="Quality Metrics" subtitle="Latest readings">
            <HorizontalBarChart data={qualityData} height={180} />
          </ChartCard>

          {/* Leak Alerts */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                  Leak Alerts
                </CardTitle>
                <Badge className="badge-danger">{data.leak_alerts?.length} Active</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={leakColumns} data={data.leak_alerts || []} maxHeight={250} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
