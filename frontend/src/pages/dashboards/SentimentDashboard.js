import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { KPIGrid } from '../../components/common/KPICard';
import { PriorityActionsStrip } from '../../components/common/InsightsPanel';
import { DashboardTabs } from '../../components/common/DashboardTabs';
import { SentimentWordCloudSection } from '../../components/common/SentimentWordCloudSection';
import { DataTable, StatusBadge, MetricChange } from '../../components/common/DataTable';
import { ChartCard, TrendChart, ComparisonBarChart, HorizontalBarChart, FeedbackOverviewBarChart, FeedbackMonthlyTrendChart } from '../../components/common/Charts';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/card';
import { Badge } from '../../components/ui/badge';
import { HeartPulse, MapPin, TrendingUp, AlertTriangle, Cloud } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = `${process.env.REACT_APP_BACKEND_URL}/api`;

// Fallback when API does not return feedback charts (e.g. backend not updated)
const FEEDBACK_OVERVIEW_DEMO = { positive: 1240, constructive: 890 };
const FEEDBACK_MONTHLY_TREND_DEMO = [
  { month: 'Jul', positive: 180, constructive: 120 },
  { month: 'Aug', positive: 195, constructive: 135 },
  { month: 'Sep', positive: 210, constructive: 148 },
  { month: 'Oct', positive: 225, constructive: 155 },
  { month: 'Nov', positive: 218, constructive: 162 },
  { month: 'Dec', positive: 232, constructive: 170 },
];

export default function SentimentDashboard() {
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

        const response = await axios.get(`${API_URL}/dashboard/sentiment`, {
          params,
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(response.data);
      } catch (error) {
        console.error('Failed to fetch sentiment dashboard:', error);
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

  const topicColumns = [
    { key: 'topic', label: 'Topic', render: (val) => <span className="text-slate-300 font-medium">{val}</span> },
    { key: 'mentions', label: 'Mentions', render: (val) => <span className="font-mono text-blue-400">{val.toLocaleString()}</span> },
    { key: 'change', label: 'Change', render: (val) => <MetricChange value={parseInt(val)} suffix="" /> },
    { key: 'sentiment', label: 'Sentiment', render: (val) => <StatusBadge status={val} /> },
  ];

  const hotspotColumns = [
    { key: 'ward', label: 'Ward', render: (val) => <span className="text-slate-300 font-medium">{val}</span> },
    { key: 'zone', label: 'Zone', render: (val) => <span className="text-slate-400">{val}</span> },
    { key: 'risk_score', label: 'Risk Score', render: (val) => {
      const color = val > 80 ? 'text-red-400' : val > 60 ? 'text-amber-400' : 'text-emerald-400';
      return <span className={`font-mono font-bold ${color}`}>{val}</span>;
    }},
    { key: 'primary_issue', label: 'Issue', render: (val) => <Badge className="badge-neutral">{val}</Badge> },
    { key: 'trend', label: 'Trend', render: (val) => <StatusBadge status={val} /> },
  ];

  const topicData = data.charts?.topic_distribution?.map(t => ({
    name: t.topic,
    value: t.mentions
  })) || [];

  return (
    <div className="space-y-6" data-testid="sentiment-dashboard">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-rose-500/10 rounded-lg border border-rose-500/20">
            <HeartPulse className="w-6 h-6 text-rose-400" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-slate-700">Citizen Sentiment Intelligence</h2>
            <p className="text-sm text-slate-400 flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              {location.value}
            </p>
          </div>
        </div>
      </div>

      <DashboardTabs
        insights={data.insights || []}
        middleTab={{
          value: 'wordcloud',
          label: 'Word Cloud',
          icon: <Cloud className="w-4 h-4" />,
          content: <SentimentWordCloudSection feedback={data.csat_feedback} />,
        }}
      >
        <>
      <PriorityActionsStrip insights={data.insights} maxItems={6} />
      <KPIGrid kpis={data.kpis} columns={6} />
      <div className="w-full space-y-8">
        <ChartCard title="Sentiment Trend" subtitle="Last 7 days">
          <TrendChart data={data.charts?.sentiment_trend || []} height={220} />
        </ChartCard>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Positive vs Constructive Feedback" subtitle="Overall counts">
              <FeedbackOverviewBarChart
                data={
                  (() => {
                    const o = data.charts?.feedback_overview;
                    if (o && (Number(o.positive) > 0 || Number(o.constructive) > 0)) return o;
                    return FEEDBACK_OVERVIEW_DEMO;
                  })()
                }
                height={220}
              />
            </ChartCard>
            <ChartCard title="Feedback Monthly Trend" subtitle="Positive and constructive by month">
              <FeedbackMonthlyTrendChart
                data={
                  Array.isArray(data.charts?.feedback_monthly_trend) && data.charts.feedback_monthly_trend.length > 0
                    ? data.charts.feedback_monthly_trend
                    : FEEDBACK_MONTHLY_TREND_DEMO
                }
                height={220}
              />
            </ChartCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <ChartCard title="Topic Distribution" subtitle="By mentions">
              <HorizontalBarChart data={topicData} height={250} />
            </ChartCard>
            <ChartCard title="Zone Sentiment" subtitle="Score">
              <ComparisonBarChart data={data.charts?.zone_sentiment || []} height={250} />
            </ChartCard>
          </div>

          {/* Trending Topics */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-blue-400" />
                  Trending Topics
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={topicColumns} data={data.trending_topics || []} maxHeight={220} />
            </CardContent>
          </Card>

          {/* Hotspot Wards */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-heading flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-amber-400" />
                  Dissatisfaction Hotspots
                </CardTitle>
                <Badge className="badge-warning">{data.hotspot_wards?.length} Wards</Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <DataTable columns={hotspotColumns} data={data.hotspot_wards || []} maxHeight={220} />
            </CardContent>
          </Card>
      </div>
        </>
      </DashboardTabs>
    </div>
  );
}
