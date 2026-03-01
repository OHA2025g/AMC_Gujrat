import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, ProgressBar } from '../../components/common/DataTable';
import { ChartCard, TimelineChart, ComparisonBarChart, HorizontalBarChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { ParkingCircle, MapPin, Car } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function ParkingDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/parking`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch parking dashboard:', error);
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

  const lotColumns = [
    { key: 'id', label: 'Lot ID', render: (val) => <span className="font-mono text-blue-400">{val}</span> },
    { key: 'name', label: 'Name', render: (val) => <span className="text-slate-300">{val}</span> },
    { key: 'capacity', label: 'Capacity', render: (val) => <span className="text-slate-400">{val}</span> },
    { key: 'occupied', label: 'Occupied', render: (val, row) => <ProgressBar value={val} max={row.capacity} showLabel size="small" /> },
    { key: 'revenue_today', label: 'Revenue', render: (val) => <span className="text-emerald-400 font-mono">{val}</span> },
    { key: 'violations', label: 'Violations', render: (val) => <span className={val > 5 ? 'text-amber-400' : 'text-slate-400'}>{val}</span> },
  ];

  const peakHoursData = data.charts?.peak_hours?.map(p => ({
    name: p.hour,
    value: p.occupancy
  })) || [];

  return (
    <div className="space-y-6" data-testid="parking-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-teal-500/10 rounded-lg border border-teal-500/20">
            <ParkingCircle className="w-6 h-6 text-teal-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Smart Parking</h2>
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
      <KPIGrid kpis={data.kpis} columns={6} />
      <div className="w-full space-y-8">
        <ChartCard title="Occupancy Timeline" subtitle="Today">
          <TimelineChart data={data.charts?.occupancy_trend || []} color="#14b8a6" height={220} />
        </ChartCard>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Revenue by Zone" subtitle="Today">
              <ComparisonBarChart data={data.charts?.revenue_by_zone || []} height={220} />
            </ChartCard>
            <ChartCard title="Peak Hours Analysis" subtitle="Occupancy %">
              <HorizontalBarChart data={peakHoursData} height={220} />
            </ChartCard>
          </div>

          {/* Parking Lots */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <Car className="w-5 h-5 text-teal-400" />
                  Parking Lots Status
                </CardTitle>
                <Badge className="badge-info">{data.parking_lots?.length} Lots</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={lotColumns} data={data.parking_lots || []} maxHeight={320} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
