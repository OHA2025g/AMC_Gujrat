import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { DataTable, ProgressBar, MetricChange } from '../../components/common/DataTable';
import { ChartCard, TrendChart, ComparisonBarChart, HorizontalBarChart, TimelineChart, DistributionPieChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { Users, MapPin, UserCheck } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Fallback when API does not return chart data (e.g. backend not updated)
const PERSONNEL_CHART_DEMO = {
  workforceComposition: [{ category: 'On-roll', value: 3200 }, { category: 'Contractual', value: 980 }, { category: 'Govt', value: 620 }],
  deploymentCoverageByZone: [
    { zone: 'North', value: 92, target: 90 }, { zone: 'South', value: 88, target: 90 }, { zone: 'East', value: 94, target: 90 },
    { zone: 'West', value: 91, target: 90 }, { zone: 'Central', value: 86, target: 90 },
  ],
  salaryDisbursedTrend: [
    { time: 'Jul', value: 22.4 }, { time: 'Aug', value: 23.1 }, { time: 'Sep', value: 24.0 }, { time: 'Oct', value: 24.8 }, { time: 'Nov', value: 25.2 }, { time: 'Dec', value: 26.1 },
  ],
  salaryForecastAccuracyTrend: [
    { time: 'Jul', value: 3.2 }, { time: 'Aug', value: 2.8 }, { time: 'Sep', value: 4.1 }, { time: 'Oct', value: 3.5 }, { time: 'Nov', value: 2.9 }, { time: 'Dec', value: 3.0 },
  ],
  deptKpiPerformance: [
    { zone: 'Engineering', value: 84, target: 80 }, { zone: 'Health', value: 82, target: 80 }, { zone: 'Revenue', value: 88, target: 80 }, { zone: 'Admin', value: 79, target: 80 }, { zone: 'Technical', value: 86, target: 80 },
  ],
  employeeDeficitByDept: [
    { name: 'Engineering', value: 8.2 }, { name: 'Health', value: 12.1 }, { name: 'Revenue', value: 5.4 }, { name: 'Admin', value: 9.8 }, { name: 'Technical', value: 6.5 },
  ],
};

function hasChartData(arr) {
  return Array.isArray(arr) && arr.length > 0;
}

export default function PersonnelDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/personnel`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch personnel dashboard:', error);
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

  const deploymentColumns = [
    { key: 'zone', label: 'Zone', render: (val) => <span className="text-slate-300 font-medium">{val}</span> },
    { key: 'required', label: 'Required', render: (val) => <span className="font-mono text-slate-400">{val}</span> },
    { key: 'deployed', label: 'Deployed', render: (val) => <span className="font-mono text-blue-400">{val}</span> },
    { key: 'deficit', label: 'Deficit', render: (val) => <span className={`font-mono ${val > 10 ? 'text-red-400' : 'text-emerald-400'}`}>{val}</span> },
    { key: 'overtime_hours', label: 'OT Hours', render: (val) => <span className="font-mono text-amber-400">{val}</span> },
  ];

  const deptStrength = data.charts?.department_strength?.map(d => ({
    name: d.dept,
    value: d.filled,
    target: d.sanctioned
  })) || [];

  return (
    <div className="space-y-6" data-testid="personnel-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-violet-500/10 rounded-lg border border-violet-500/20">
            <Users className="w-6 h-6 text-violet-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Personnel & Workforce</h2>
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
        <ChartCard title="Attendance Trend" subtitle="Last 7 days – supports Attendance Rate KPI">
          <TrendChart data={data.charts?.attendance_trend || []} height={220} />
        </ChartCard>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Workforce Composition" subtitle="On-roll, Contractual, Govt – Total Workforce">
              <DistributionPieChart
                data={
                  hasChartData(data.charts?.workforce_composition)
                    ? data.charts.workforce_composition.map(d => ({ category: d.name, value: d.value }))
                    : PERSONNEL_CHART_DEMO.workforceComposition
                }
                height={220}
              />
            </ChartCard>
            <ChartCard title="Deployment Coverage by Zone" subtitle="Deployed vs target 90%">
              <ComparisonBarChart
                data={hasChartData(data.charts?.deployment_coverage_by_zone) ? data.charts.deployment_coverage_by_zone : PERSONNEL_CHART_DEMO.deploymentCoverageByZone}
                height={220}
              />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Salary Disbursed Trend" subtitle="Monthly – Cr ₹">
              <TimelineChart
                data={
                  hasChartData(data.charts?.salary_disbursed_trend)
                    ? data.charts.salary_disbursed_trend.map(d => ({ time: d.month, value: d.value }))
                    : PERSONNEL_CHART_DEMO.salaryDisbursedTrend
                }
                height={220}
                color="#14b8a6"
              />
            </ChartCard>
            <ChartCard title="Salary Forecast Accuracy" subtitle="Variance % by month – target &lt;5%">
              <TimelineChart
                data={
                  hasChartData(data.charts?.salary_forecast_accuracy_trend)
                    ? data.charts.salary_forecast_accuracy_trend.map(d => ({ time: d.month, value: d.variance }))
                    : PERSONNEL_CHART_DEMO.salaryForecastAccuracyTrend
                }
                height={220}
                dataKey="value"
                color="#8b5cf6"
              />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Dept KPI Performance" subtitle="Score vs target 80">
              <ComparisonBarChart
                data={
                  hasChartData(data.charts?.dept_kpi_performance)
                    ? data.charts.dept_kpi_performance.map(d => ({ zone: d.dept, value: d.value, target: d.target }))
                    : PERSONNEL_CHART_DEMO.deptKpiPerformance
                }
                height={220}
              />
            </ChartCard>
            <ChartCard title="Employee Deficit by Department" subtitle="% shortage – target &lt;10%">
              <HorizontalBarChart
                data={
                  hasChartData(data.charts?.employee_deficit_by_dept)
                    ? data.charts.employee_deficit_by_dept.map(d => ({ name: d.dept, value: d.deficit }))
                    : PERSONNEL_CHART_DEMO.employeeDeficitByDept
                }
                height={220}
              />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Department Strength" subtitle="Filled vs Sanctioned">
              <HorizontalBarChart data={deptStrength} height={250} />
            </ChartCard>
            <ChartCard title="Productivity by Zone" subtitle="Index score">
              <ComparisonBarChart data={data.charts?.productivity_by_zone || []} height={250} />
            </ChartCard>
          </div>

          {/* Deployment Status */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <UserCheck className="w-5 h-5 text-violet-400" />
                  Deployment Status
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={deploymentColumns} data={data.deployment_status || []} maxHeight={280} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
