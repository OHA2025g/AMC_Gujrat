import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, StatusBadge, ProgressBar } from '../../components/common/DataTable';
import { ChartCard, TrendChart, ComparisonBarChart, StatusBarChart, TimelineChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Hammer, MapPin, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function WorksDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/works`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch works dashboard:', error);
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

  const projectColumns = [
    { key: 'id', label: 'Project', render: (val) => <span className="font-mono text-blue-400">{val}</span> },
    { key: 'name', label: 'Name', render: (val) => <span className="text-slate-300 font-medium">{val}</span> },
    { key: 'type', label: 'Type', render: (val) => <Badge className="badge-neutral">{val}</Badge> },
    { key: 'contractor', label: 'Contractor', render: (val) => <span className="text-slate-400">{val}</span> },
    { key: 'progress', label: 'Progress', render: (val) => <ProgressBar value={val} showLabel size="small" /> },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    { key: 'risk_score', label: 'Risk', render: (val) => {
      const color = val > 50 ? 'text-red-400' : val > 30 ? 'text-amber-400' : 'text-emerald-400';
      return <span className={`font-mono ${color}`}>{val}</span>;
    }},
  ];

  const projectStatus = data.charts?.project_status?.map(p => ({
    status: p.status,
    count: p.count
  })) || [];

  return (
    <div className="space-y-6" data-testid="works-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-500/10 rounded-lg border border-orange-500/20">
            <Hammer className="w-6 h-6 text-orange-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Projects & Works</h2>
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
            <ChartCard title="Total Projects Trend" subtitle="Monthly active projects">
              <TimelineChart data={(data.charts?.total_projects_trend || []).map(d => ({ time: d.month, value: d.total }))} height={220} />
            </ChartCard>
            <ChartCard title="Project Completion Rate" subtitle="% by month – target ≥80%">
              <TimelineChart data={(data.charts?.project_completion_rate_trend || []).map(d => ({ time: d.month, value: d.rate }))} height={220} color="#22c55e" />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Payment Status Ratio" subtitle="% disbursed by month – target ≥90%">
              <ComparisonBarChart data={(data.charts?.payment_status_ratio_by_month || []).map(d => ({ zone: d.month, value: d.value, target: d.target }))} height={220} />
            </ChartCard>
            <ChartCard title="Contractor Payment Delay" subtitle="Avg days delayed – target &lt;15">
              <TimelineChart data={(data.charts?.contractor_payment_delay_trend || []).map(d => ({ time: d.month, value: d.days }))} height={220} dataKey="value" color="#eab308" />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Project Risk Score Trend" subtitle="AI risk index by month">
              <TimelineChart data={(data.charts?.project_risk_score_trend || []).map(d => ({ time: d.month, value: d.score }))} height={220} dataKey="value" color="#8b5cf6" />
            </ChartCard>
            <ChartCard title="Morning Briefing Index" subtitle="AI city health score – last 7 days">
              <TimelineChart data={(data.charts?.morning_briefing_index_trend || []).map(d => ({ time: d.day, value: d.score }))} height={220} dataKey="value" color="#0ea5e9" />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Project Status" subtitle="By category">
              <StatusBarChart data={projectStatus} height={220} />
            </ChartCard>
            <ChartCard title="Completion Trend" subtitle="Last 7 days">
              <TrendChart data={data.charts?.completion_trend || []} height={220} />
            </ChartCard>
          </div>

          <ChartCard title="Budget Utilization by Zone" subtitle="%">
            <ComparisonBarChart data={data.charts?.budget_utilization || []} height={200} />
          </ChartCard>

          {/* Active Projects */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-orange-400" />
                  Active Projects
                </CardTitle>
                <Badge className="badge-info">{data.active_projects?.length} Projects</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={projectColumns} data={data.active_projects || []} maxHeight={350} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
