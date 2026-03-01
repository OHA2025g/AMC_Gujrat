import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, StatusBadge, ProgressBar } from '../../components/common/DataTable';
import { ChartCard, TrendChart, HorizontalBarChart, StatusBarChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Building2, MapPin, FileCheck } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function BuildingDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/building`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch building dashboard:', error);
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

  const applicationColumns = [
    { key: 'id', label: 'Application', render: (val) => <span className="font-mono text-blue-400">{val}</span> },
    { key: 'applicant', label: 'Applicant', render: (val) => <span className="text-slate-300">{val}</span> },
    { key: 'type', label: 'Type', render: (val) => <Badge className="badge-neutral">{val}</Badge> },
    { key: 'zone', label: 'Zone', render: (val) => <span className="text-slate-400">{val}</span> },
    { key: 'stage', label: 'Stage', render: (val) => <StatusBadge status={val} /> },
    { key: 'ai_score', label: 'AI Score', render: (val) => <ProgressBar value={val} showLabel size="small" /> },
  ];

  const pipelineData = data.charts?.approval_pipeline?.map(p => ({
    status: p.stage,
    count: p.count
  })) || [];

  const violationData = data.charts?.violation_types?.map(v => ({
    name: v.type,
    value: v.count
  })) || [];

  return (
    <div className="space-y-6" data-testid="building-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-500/10 rounded-lg border border-indigo-500/20">
            <Building2 className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Building Plan Approval</h2>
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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ChartCard title="Approval Pipeline" subtitle="Applications by stage">
              <StatusBarChart data={pipelineData} height={220} />
            </ChartCard>
            <ChartCard title="Cycle Time Trend" subtitle="Avg days to approval">
              <TrendChart data={data.charts?.cycle_time_trend || []} height={220} />
            </ChartCard>
          </div>

          <ChartCard title="Common Violations" subtitle="By type">
            <HorizontalBarChart data={violationData} height={200} />
          </ChartCard>

          {/* Pending Applications */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <FileCheck className="w-5 h-5 text-indigo-400" />
                  Pending Applications
                </CardTitle>
                <Badge className="badge-info">{data.pending_applications?.length} shown</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={applicationColumns} data={data.pending_applications || []} maxHeight={320} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
