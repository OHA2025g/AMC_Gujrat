import React from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ComposedChart,
  RadialBarChart,
  RadialBar,
} from 'recharts';
import { cn } from '../../lib/utils';

const COLORS = {
  primary: '#f97316',
  secondary: '#14b8a6',
  accent: '#0ea5e9',
  success: '#22c55e',
  warning: '#eab308',
  danger: '#ef4444',
  chart1: '#f97316',
  chart2: '#14b8a6',
  chart3: '#0ea5e9',
  chart4: '#8b5cf6',
  chart5: '#ef4444',
};

const COLOR_ARRAY = [COLORS.chart1, COLORS.chart2, COLORS.chart3, COLORS.chart4, COLORS.chart5];

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-3 shadow-lg">
        <p className="text-slate-600 text-xs mb-2 font-medium">{label}</p>
        {payload.map((entry, index) => (
          <div key={index} className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            <span className="text-slate-700 text-sm">
              {entry.name}: <span className="font-semibold">{entry.value}</span>
            </span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

export const ChartCard = ({ title, subtitle, children, className, action }) => {
  return (
    <div
      className={cn(
        'bg-white rounded-xl shadow-sm border border-slate-100/80 p-4',
        'card-wow hover:shadow-card-lift hover:border-slate-200/80',
        'animate-fade-in-up transition-all duration-300',
        className
      )}
      data-testid={`chart-${title?.toLowerCase().replace(/\s+/g, '-')}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-heading font-semibold text-slate-800">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
};

export const TimelineChart = ({ data, dataKey = 'value', color = COLORS.primary, height = 200 }) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <defs>
          <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.2} />
            <stop offset="95%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="time"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94a3b8', fontSize: 11 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94a3b8', fontSize: 11 }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Area
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          strokeWidth={2}
          fill={`url(#gradient-${dataKey})`}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
};

export const ComparisonBarChart = ({ data, dataKey = 'value', targetKey = 'target', height = 200 }) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
        <YAxis
          dataKey="zone"
          type="category"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 11 }}
          width={100}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey={dataKey} fill={COLORS.primary} radius={[0, 4, 4, 0]} barSize={16} name="Actual" />
        {targetKey && (
          <Line
            type="monotone"
            dataKey={targetKey}
            stroke={COLORS.secondary}
            strokeWidth={2}
            dot={false}
            name="Target"
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
};

export const TrendChart = ({ data, height = 200 }) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="day"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94a3b8', fontSize: 11 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94a3b8', fontSize: 11 }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: '12px' }}
          formatter={(value) => <span className="text-slate-600">{value}</span>}
        />
        <Line
          type="monotone"
          dataKey="current"
          stroke={COLORS.primary}
          strokeWidth={2}
          dot={{ r: 3, fill: COLORS.primary }}
          name="Current"
        />
        <Line
          type="monotone"
          dataKey="previous"
          stroke={COLORS.secondary}
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={{ r: 3, fill: COLORS.secondary }}
          name="Previous"
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

/** Overall Positive vs Constructive feedback counts (single bar chart with two bars) */
export const FeedbackOverviewBarChart = ({ data, height = 200 }) => {
  const chartData = [
    { name: 'Positive', value: data?.positive ?? 0, fill: COLORS.success },
    { name: 'Constructive', value: data?.constructive ?? 0, fill: COLORS.accent },
  ];
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="name"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 11 }}
        />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={48} name="Count">
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.fill} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

/** Monthly trend of Positive and Constructive feedback (two lines) */
export const FeedbackMonthlyTrendChart = ({ data = [], height = 200 }) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="month"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94a3b8', fontSize: 11 }}
        />
        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: '12px' }}
          formatter={(value) => <span className="text-slate-600">{value}</span>}
        />
        <Line
          type="monotone"
          dataKey="positive"
          stroke={COLORS.success}
          strokeWidth={2}
          dot={{ r: 3, fill: COLORS.success }}
          name="Positive"
        />
        <Line
          type="monotone"
          dataKey="constructive"
          stroke={COLORS.accent}
          strokeWidth={2}
          dot={{ r: 3, fill: COLORS.accent }}
          name="Constructive"
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export const DistributionPieChart = ({ data, height = 200, innerRadius = 40, outerRadius = 80 }) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={innerRadius}
          outerRadius={outerRadius}
          paddingAngle={2}
          dataKey="value"
          nameKey="category"
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLOR_ARRAY[index % COLOR_ARRAY.length]} />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{ fontSize: '11px' }}
          formatter={(value) => <span className="text-slate-600">{value}</span>}
        />
      </PieChart>
    </ResponsiveContainer>
  );
};

export const HorizontalBarChart = ({ data, dataKey = 'value', height = 200 }) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
        <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
        <YAxis
          dataKey="name"
          type="category"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 11 }}
          width={80}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey={dataKey} radius={[0, 4, 4, 0]} barSize={14}>
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLOR_ARRAY[index % COLOR_ARRAY.length]} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};

export const GaugeChart = ({ value, max = 100, color = COLORS.primary, height = 150 }) => {
  const percentage = (value / max) * 100;
  const data = [
    { name: 'value', value: percentage, fill: color },
    { name: 'remaining', value: 100 - percentage, fill: '#e2e8f0' },
  ];

  return (
    <div className="relative" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart
          cx="50%"
          cy="50%"
          innerRadius="60%"
          outerRadius="100%"
          barSize={10}
          data={data}
          startAngle={180}
          endAngle={0}
        >
          <RadialBar
            minAngle={15}
            clockWise
            dataKey="value"
            cornerRadius={5}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-heading font-bold text-slate-800">{value}</span>
        <span className="text-xs text-slate-500">/ {max}</span>
      </div>
    </div>
  );
};

export const StatusBarChart = ({ data, height = 200 }) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis
          dataKey="status"
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#64748b', fontSize: 10 }}
        />
        <YAxis
          axisLine={false}
          tickLine={false}
          tick={{ fill: '#94a3b8', fontSize: 11 }}
        />
        <Tooltip content={<CustomTooltip />} />
        <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={30}>
          {data.map((entry, index) => {
            const getColor = () => {
              if (entry.status === 'Completed' || entry.status === 'Approved') return COLORS.success;
              if (entry.status === 'In Progress' || entry.status === 'Under Review') return COLORS.primary;
              if (entry.status === 'Delayed' || entry.status === 'Rejected') return COLORS.danger;
              if (entry.status === 'On Hold' || entry.status === 'Corrections') return COLORS.warning;
              return COLORS.secondary;
            };
            return <Cell key={`cell-${index}`} fill={getColor()} />;
          })}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
};
