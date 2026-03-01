import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, StatusBadge, ProgressBar } from '../../components/common/DataTable';
import { ChartCard, TrendChart, ComparisonBarChart, DistributionPieChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Trash2, MapPin, Truck, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function WasteDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/waste`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch waste dashboard:', error);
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

  const fleetColumns = [
    { key: 'id', label: 'Vehicle', render: (val) => <span className="font-mono text-blue-400">{val}</span> },
    { key: 'type', label: 'Type', render: (val) => <Badge className="badge-neutral">{val}</Badge> },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-400">{val}</span> },
    { key: 'fill_level', label: 'Fill Level', render: (val) => <ProgressBar value={val} showLabel size="small" /> },
  ];

  const overflowColumns = [
    { key: 'bin_id', label: 'Bin ID', render: (val) => <span className="font-mono text-amber-400">{val}</span> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-300">{val}</span> },
    { key: 'current_fill', label: 'Fill %', render: (val) => <ProgressBar value={val} showLabel size="small" /> },
    { key: 'predicted_overflow', label: 'Overflow In', render: (val) => <Badge className="badge-warning">{val}</Badge> },
  ];

  const wasteComposition = data.charts?.waste_composition?.map(w => ({
    category: w.type,
    value: w.value
  })) || [];

  return (
    <div className="space-y-6" data-testid="waste-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/20">
            <Trash2 className="w-6 h-6 text-green-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Waste Management (ISWMS)</h2>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ChartCard title="Collection Trend" subtitle="Last 7 days">
              <TrendChart data={data.charts?.collection_trend || []} height={220} />
            </ChartCard>
            <ChartCard title="Waste Composition" subtitle="By type">
              <DistributionPieChart data={wasteComposition} height={220} />
            </ChartCard>
          </div>

          <ChartCard title="Zone Coverage" subtitle="Door-to-door %">
            <ComparisonBarChart data={data.charts?.zone_coverage || []} height={200} />
          </ChartCard>

          {/* Fleet Status */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <Truck className="w-5 h-5 text-blue-400" />
                  Fleet Status
                </CardTitle>
                <Badge className="badge-info">{data.fleet_status?.length} Vehicles</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={fleetColumns} data={data.fleet_status || []} maxHeight={250} />
            </CardContent>
          </Card>

          {/* Overflow Predictions */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  Overflow Predictions (AI)
                </CardTitle>
                <Badge className="badge-warning">{data.overflow_predictions?.length} At Risk</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={overflowColumns} data={data.overflow_predictions || []} maxHeight={200} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
