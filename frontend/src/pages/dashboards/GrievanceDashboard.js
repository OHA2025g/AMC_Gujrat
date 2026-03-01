import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, StatusBadge, PriorityBadge } from '../../components/common/DataTable';
import { ChartCard, TimelineChart, TrendChart, DistributionPieChart, ComparisonBarChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import {
  MessageSquare,
  MapPin,
  Clock,
  Filter,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function GrievanceDashboard() {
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
        if (drillDown.nagar) params.nagar = drillDown.nagar;

        const response = await axios.get(`${API_URL}/dashboard/grievance`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch grievance dashboard:', error);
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

  const complaintColumns = [
    { key: 'id', label: 'ID', render: (val) => <span className="font-mono text-blue-400">#{val}</span> },
    { key: 'category', label: 'Category', render: (val) => <Badge className="badge-neutral">{val}</Badge> },
    { key: 'priority', label: 'Priority', render: (val) => <PriorityBadge priority={val} /> },
    { key: 'status', label: 'Status', render: (val) => <StatusBadge status={val} /> },
    { key: 'location', label: 'Location', render: (val) => <span className="text-slate-400">{val}</span> },
    {
      key: 'created',
      label: 'Created',
      render: (val) => <span className="text-xs text-slate-500">{new Date(val).toLocaleString()}</span>,
    },
  ];

  return (
    <div className="space-y-6" data-testid="grievance-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-500/10 rounded-lg border border-orange-500/20">
            <MessageSquare className="w-6 h-6 text-orange-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Grievance Management</h2>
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
        <ChartCard title="Complaint Inflow Timeline" subtitle="Today (hourly)">
          <TimelineChart data={data.charts?.complaint_inflow || []} height={220} />
        </ChartCard>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <ChartCard title="Category Distribution" subtitle="All complaints">
            <DistributionPieChart data={data.charts?.category_distribution || []} height={260} />
          </ChartCard>
          <ChartCard title="Resolution Trend" subtitle="Last 7 days">
            <TrendChart data={data.charts?.resolution_trend || []} height={260} />
          </ChartCard>
        </div>
        <ChartCard title="Zone-wise Compliance" subtitle="SLA compliance %">
          <ComparisonBarChart data={data.charts?.zone_comparison || []} height={220} />
        </ChartCard>
        <Card className="glass-card">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-heading">Recent Complaints</CardTitle>
              <Badge className="badge-info">{data.recent_complaints?.length} shown</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <DataTable columns={complaintColumns} data={data.recent_complaints || []} maxHeight={300} />
          </CardContent>
        </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
