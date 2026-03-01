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
import { Wind, MapPin, Activity } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function AirQualityDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/air_quality`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch air quality dashboard:', error);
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

  const sensorColumns = [
    { key: 'id', label: 'Sensor', render: (val) => <span className="font-mono text-blue-400">{val}</span> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-300">{val}</span> },
    { key: 'aqi', label: 'AQI', render: (val) => {
      const color = val > 150 ? 'text-red-400' : val > 100 ? 'text-amber-400' : 'text-emerald-400';
      return <span className={`font-mono font-bold ${color}`}>{val}</span>;
    }},
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    { key: 'last_reading', label: 'Updated', render: (val) => <span className="text-xs text-slate-500">{val}</span> },
  ];

  const pollutantData = data.charts?.pollutant_levels?.map(p => ({
    name: p.pollutant,
    value: p.value,
    target: p.safe_limit
  })) || [];

  return (
    <div className="space-y-6" data-testid="airquality-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-500/10 rounded-lg border border-purple-500/20">
            <Wind className="w-6 h-6 text-purple-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Air Quality Monitoring</h2>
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
        <ChartCard title="AQI Timeline" subtitle="Today (hourly)">
          <TimelineChart data={data.charts?.aqi_trend || []} color="#a855f7" height={220} />
        </ChartCard>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Pollutant Levels" subtitle="vs Safe Limits">
              <HorizontalBarChart data={pollutantData} height={220} />
            </ChartCard>
            <ChartCard title="Zone AQI Comparison" subtitle="Current readings">
              <ComparisonBarChart data={data.charts?.zone_aqi || []} height={220} />
            </ChartCard>
          </div>

          {/* Sensor Status */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <Activity className="w-5 h-5 text-purple-400" />
                  Sensor Network
                </CardTitle>
                <Badge className="badge-info">{data.sensor_status?.length} Sensors</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={sensorColumns} data={data.sensor_status || []} maxHeight={280} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
