import React from 'react';
import { TrendingUp, TrendingDown, Minus, AlertTriangle, Info, Activity, BarChart3, DollarSign, Clock, FileText, Zap } from 'lucide-react';
import { cn } from '../../lib/utils';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '../ui/popover';

const iconMap = {
  money: DollarSign,
  time: Clock,
  activity: Activity,
  file: FileText,
  zap: Zap,
  chart: BarChart3,
};

// Fallback metadata for Executive (Commissioner) dashboard indexes – ensures "i" button and content always available
const COMMISSIONER_INDEX_METADATA = {
  "City Service Efficiency Index": {
    formula: "(Completed Service Requests / Total Service Requests) × 100",
    calculation_method: "Weighted average of resolution rate (40%), TAT compliance (35%), and citizen satisfaction score (25%) across all departments.",
    trend_example: "Trend % = ((Current − Previous) / Previous) × 100. E.g. Last month 86.8%, this month 91.2% → ((91.2 − 86.8) / 86.8) × 100 = +5.1%. Card shows ↑ +5.1% vs last month.",
  },
  "SLA Compliance Index": {
    formula: "(Requests Closed Within SLA / Total SLA-Bound Requests) × 100",
    calculation_method: "Percentage of service requests (grievance, water, waste, etc.) resolved within agreed SLA windows in the reporting period.",
    trend_example: "E.g. Last month 109.6%, this month 94.7% → ((94.7 − 109.6) / 109.6) × 100 ≈ −14.9%. Card shows ↓ −14.9% vs last month.",
  },
  "Critical Alerts Open": {
    formula: "Count of alerts where status = 'Open' AND severity = 'Critical'",
    calculation_method: "Real-time count of unclosed critical alerts from all departments (traffic, flood, waste, building, etc.).",
    trend_example: "E.g. Last month 24 alerts, this month 25 → ((25 − 24) / 24) × 100 ≈ +4.2%. Card shows ↑ +0.8% (rounded) vs last month.",
  },
  "Citizen Happiness Index": {
    formula: "Mean of citizen satisfaction scores (1–5 scale)",
    calculation_method: "Average of post-service survey ratings and sentiment from feedback channels (surveys, app ratings, grievance closure feedback).",
    trend_example: "E.g. Last month 4.57/5, this month 4.04/5 → ((4.04 − 4.57) / 4.57) × 100 ≈ −11.6%. Card shows ↓ −11.5% vs last month.",
  },
  "AI Accuracy Score": {
    formula: "(Correct AI Predictions / Total Predictions) × 100",
    calculation_method: "Validation of AI outputs (classification, routing, recommendations) against human audit sample; averaged across use cases (grievance, building, sentiment).",
    trend_example: "E.g. Last month 89.8%, this month 88.9% → ((88.9 − 89.8) / 89.8) × 100 ≈ −1%. Card shows ↓ −1% vs last month.",
  },
  "Operational Efficiency": {
    formula: "(Productive Output / Total Resource Input) × 100",
    calculation_method: "Composite index: weighted combination of resource utilization, average turnaround times, and cost per unit output across departments.",
    trend_example: "E.g. Last month 77.7%, this month 71.7% → ((71.7 − 77.7) / 77.7) × 100 ≈ −7.7%. Card shows ↓ −7.7% vs last month.",
  },
};

// Personnel & Workforce dashboard KPI metadata (Table 1)
const PERSONNEL_KPI_METADATA = {
  "Total Workforce": { formula: "On-roll + Contractual + Govt", calculation_method: "Total active employees.", data_source: "HRMS", frequency: "Weekly", owner: "HR", target_threshold: "100% visibility", ai: "No" },
  "Attendance Rate": { formula: "(Present / Total Staff) × 100", calculation_method: "% attendance across workforce.", data_source: "Biometric", frequency: "Daily", owner: "HR", target_threshold: "≥ 95%", ai: "No" },
  "Deployment Coverage": { formula: "(Deployed / Required) × 100", calculation_method: "% of required staff deployed.", data_source: "HRMS", frequency: "Weekly", owner: "Dept Head", target_threshold: "≥ 90%", ai: "No" },
  "Salary Disbursed": { formula: "Sum(Salary Paid)", calculation_method: "Total salaries paid.", data_source: "Payroll", frequency: "Monthly", owner: "Finance", target_threshold: "100% on time", ai: "No" },
  "Salary Forecast Accuracy": { formula: "(Forecast − Actual variance)", calculation_method: "Accuracy of payroll forecast.", data_source: "Payroll + AI", frequency: "Monthly", owner: "Finance", target_threshold: "<5% variance", ai: "Yes" },
  "Employee Deficit Ratio": { formula: "(Required − Available) / Required × 100", calculation_method: "% staff shortage.", data_source: "HRMS", frequency: "Monthly", owner: "Admin", target_threshold: "<10%", ai: "No" },
  "Dept KPI Performance": { formula: "Weighted Score Model", calculation_method: "Department output index.", data_source: "HRMS + Dept Data", frequency: "Monthly", owner: "Commissioner", target_threshold: ">80 Score", ai: "Yes" },
};

// Projects & Works dashboard KPI metadata (Table 2)
const WORKS_KPI_METADATA = {
  "Total Projects": { formula: "Count", calculation_method: "Total active projects.", data_source: "Project MIS", frequency: "Weekly", owner: "Engineering", target_threshold: "-", ai: "No" },
  "Project Completion Rate": { formula: "(Completed / Total) × 100", calculation_method: "% completed projects.", data_source: "MIS", frequency: "Monthly", owner: "Dept", target_threshold: "≥ 80%", ai: "No" },
  "Payment Status Ratio": { formula: "Disbursed / Total", calculation_method: "% disbursed payments.", data_source: "Finance", frequency: "Weekly", owner: "Finance", target_threshold: "≥ 90%", ai: "No" },
  "Contractor Payment Delay": { formula: "Avg(Days Delayed)", calculation_method: "Avg delay in payment.", data_source: "Finance", frequency: "Monthly", owner: "Finance", target_threshold: "<15 Days", ai: "No" },
  "Project Risk Score": { formula: "Risk Index Model", calculation_method: "AI project risk prediction.", data_source: "AI Engine", frequency: "Weekly", owner: "Commissioner", target_threshold: "Early Detection", ai: "Yes" },
  "Morning Briefing Index": { formula: "Composite Index", calculation_method: "AI summarised city health score.", data_source: "AI Engine", frequency: "Daily", owner: "Commissioner", target_threshold: "Auto-generated", ai: "Yes" },
};

// Revenue dashboard KPI metadata (formula, definition, data source, frequency, owner, target, AI)
const REVENUE_KPI_METADATA = {
  "Total Collection": { formula: "Sum(Property Tax + Water Tax + License + User Charges)", calculation_method: "Total revenue collected across all heads.", data_source: "Revenue DB", frequency: "Daily/Weekly", owner: "Finance Dept", target_threshold: "≥ 95% of target", ai: "No" },
  "Collection Efficiency (%)": { formula: "(Collected / Demand) × 100", calculation_method: "% of revenue collected vs demand.", data_source: "Tax System", frequency: "Weekly", owner: "Revenue Dept", target_threshold: "≥ 90%", ai: "No" },
  "Department-wise Revenue Share": { formula: "Dept Collection / Total Collection", calculation_method: "Contribution by each department to total collection.", data_source: "ERP", frequency: "Monthly", owner: "Finance", target_threshold: "Top 3 Depts > 60% share", ai: "No" },
  "Tax Deficit": { formula: "Demand − Collection", calculation_method: "Gap between demand and collection.", data_source: "Tax DB", frequency: "Monthly", owner: "Revenue", target_threshold: "< 10% of demand", ai: "No" },
  "Budget Utilization": { formula: "(Expenditure / Budget) × 100", calculation_method: "Budget used vs allocated.", data_source: "Finance ERP", frequency: "Monthly", owner: "Finance", target_threshold: "80–95%", ai: "No" },
  "Grant Utilization": { formula: "(Funds Used / Funds Allocated) × 100", calculation_method: "Utilization of scheme funds.", data_source: "Scheme Portal", frequency: "Monthly", owner: "Scheme Dept", target_threshold: "≥ 85%", ai: "No" },
  "Arrears Recovery Rate": { formula: "(Recovered Arrears / Total Arrears) × 100", calculation_method: "% of arrears recovered.", data_source: "Tax DB", frequency: "Monthly", owner: "Revenue", target_threshold: "≥ 30% quarterly", ai: "No" },
  "Online Payment Ratio": { formula: "(Online Payments / Total Payments) × 100", calculation_method: "Digital payment penetration.", data_source: "Payment Gateway", frequency: "Weekly", owner: "IT + Finance", target_threshold: "≥ 70%", ai: "No" },
  "Revenue Forecast Accuracy": { formula: "(1 − |Actual − Forecast| / Actual) × 100", calculation_method: "Accuracy of AI forecast vs actual collection.", data_source: "AI Model", frequency: "Monthly", owner: "Finance + IT", target_threshold: "≥ 85%", ai: "Yes" },
  "Property Tax Gap": { formula: "Potential − Actual Collection", calculation_method: "Gap between potential and actual property tax collection.", data_source: "GIS + Tax DB", frequency: "Quarterly", owner: "Revenue", target_threshold: "Reduce YoY", ai: "Yes" },
  "Under-assessed Property Detection Rate": { formula: "Identified Cases / Total Properties", calculation_method: "AI-detected undervalued or under-assessed properties.", data_source: "AI Engine", frequency: "Quarterly", owner: "Revenue", target_threshold: "Increasing detection", ai: "Yes" },
};

const STAGGER_CLASSES = ['animate-stagger-1', 'animate-stagger-2', 'animate-stagger-3', 'animate-stagger-4', 'animate-stagger-5', 'animate-stagger-6'];

export const KPICard = ({ 
  name, 
  value, 
  unit, 
  trend, 
  status, 
  target, 
  size = 'default',
  onClick,
  icon,
  className,
  staggerIndex = 0,
  formula,
  calculation_method,
  trend_example,
  data_source,
  frequency,
  owner,
  target_threshold,
  ai,
}) => {
  // Use API metadata or fallback for known commissioner/revenue/personnel/works KPIs so "i" button always shows
  const fallback = COMMISSIONER_INDEX_METADATA[name] || REVENUE_KPI_METADATA[name] || PERSONNEL_KPI_METADATA[name] || WORKS_KPI_METADATA[name];
  const resolvedFormula = formula ?? fallback?.formula;
  const resolvedMethod = calculation_method ?? fallback?.calculation_method;
  const resolvedExample = trend_example ?? fallback?.trend_example;
  const resolvedDataSource = data_source ?? fallback?.data_source;
  const resolvedFrequency = frequency ?? fallback?.frequency;
  const resolvedOwner = owner ?? fallback?.owner;
  const resolvedTarget = target_threshold ?? fallback?.target_threshold;
  const resolvedAi = ai ?? fallback?.ai;
  const hasMetadata = resolvedFormula || resolvedMethod || resolvedExample || resolvedDataSource || resolvedFrequency || resolvedOwner || resolvedTarget || resolvedAi;
  const getTrendIcon = () => {
    if (trend > 0) return <TrendingUp className="w-3 h-3" />;
    if (trend < 0) return <TrendingDown className="w-3 h-3" />;
    return <Minus className="w-3 h-3" />;
  };

  const getTrendColor = () => {
    if (trend > 0) return 'text-emerald-500';
    if (trend < 0) return 'text-red-500';
    return 'text-slate-400';
  };

  const getBorderColor = () => {
    switch (status) {
      case 'success': return 'border-l-teal-500';
      case 'warning': return 'border-l-amber-500';
      case 'danger': return 'border-l-red-500';
      case 'info': return 'border-l-blue-500';
      default: return 'border-l-orange-500';
    }
  };

  const getIconBgColor = () => {
    switch (status) {
      case 'success': return 'bg-teal-50 text-teal-500';
      case 'warning': return 'bg-amber-50 text-amber-500';
      case 'danger': return 'bg-red-50 text-red-500';
      case 'info': return 'bg-blue-50 text-blue-500';
      default: return 'bg-orange-50 text-orange-500';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'success': return <TrendingUp className="w-5 h-5" />;
      case 'warning': return <AlertTriangle className="w-5 h-5" />;
      case 'danger': return <AlertTriangle className="w-5 h-5" />;
      case 'info': return <Activity className="w-5 h-5" />;
      default: return <BarChart3 className="w-5 h-5" />;
    }
  };

  const sizeClasses = {
    small: 'p-3',
    default: 'p-4',
    large: 'p-5',
  };

  const valueClasses = {
    small: 'text-xl',
    default: 'text-2xl',
    large: 'text-3xl',
  };

  const staggerClass = STAGGER_CLASSES[Math.min(staggerIndex, STAGGER_CLASSES.length - 1)];

  return (
    <div
      data-testid={`kpi-card-${name.toLowerCase().replace(/\s+/g, '-')}`}
      onClick={onClick}
      className={cn(
        'bg-white rounded-xl shadow-sm border-l-4 p-4 border border-slate-100/80',
        'card-wow hover:shadow-card-glow hover:border-orange-200/60',
        'transition-all duration-300 ease-out',
        getBorderColor(),
        staggerClass,
        onClick && 'cursor-pointer',
        className
      )}
    >
      {/* Header Row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-start gap-1.5 min-w-0 flex-1">
          <p className="text-[10px] leading-tight text-slate-500 uppercase tracking-wider font-medium break-words">
            {name}
          </p>
          {hasMetadata && (
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="shrink-0 flex items-center justify-center w-6 h-6 rounded-full border border-slate-200 bg-slate-100 text-slate-500 hover:bg-orange-50 hover:text-orange-600 hover:border-orange-200 focus:outline-none focus:ring-2 focus:ring-orange-200 transition-colors"
                  aria-label="View formula and calculation"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-80 sm:w-96 max-h-[85vh] overflow-y-auto bg-white border-slate-200 shadow-lg" align="start" onClick={(e) => e.stopPropagation()}>
                <div className="space-y-3 text-left">
                  <h4 className="font-heading font-semibold text-slate-800 text-sm border-b border-slate-100 pb-2">{name}</h4>
                  {resolvedFormula && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Formula</p>
                      <p className="text-sm text-slate-700 font-mono bg-slate-50 rounded px-2 py-1.5">{resolvedFormula}</p>
                    </div>
                  )}
                  {resolvedMethod && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Business definition</p>
                      <p className="text-sm text-slate-700">{resolvedMethod}</p>
                    </div>
                  )}
                  {resolvedExample && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Trend (example)</p>
                      <p className="text-sm text-slate-700">{resolvedExample}</p>
                    </div>
                  )}
                  {(resolvedDataSource || resolvedFrequency || resolvedOwner || resolvedTarget || resolvedAi) && (
                    <div className="pt-2 border-t border-slate-100 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Details</p>
                      {resolvedDataSource && <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Data source:</span> {resolvedDataSource}</p>}
                      {resolvedFrequency && <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Frequency:</span> {resolvedFrequency}</p>}
                      {resolvedOwner && <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Owner:</span> {resolvedOwner}</p>}
                      {resolvedTarget && <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">Target / threshold:</span> {resolvedTarget}</p>}
                      {resolvedAi && <p className="text-xs text-slate-600"><span className="font-medium text-slate-500">AI:</span> {resolvedAi}</p>}
                    </div>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          )}
        </div>
        <div className={cn('p-2 rounded-lg', getIconBgColor())}>
          {getStatusIcon()}
        </div>
      </div>

      {/* Value */}
      <div className="flex items-baseline gap-1 mb-2">
        <span className={cn('font-heading font-bold text-slate-800', valueClasses[size])}>
          {typeof value === 'number' ? value.toLocaleString() : value}
        </span>
        {unit && <span className="text-sm text-slate-500">{unit}</span>}
      </div>

      {/* Trend */}
      <div className={cn('flex items-center gap-1 text-xs', getTrendColor())}>
        {getTrendIcon()}
        <span className="font-medium">{trend > 0 ? '+' : ''}{trend || 0}%</span>
        <span className="text-slate-400 ml-1">vs last month</span>
      </div>
    </div>
  );
};

export const KPIGrid = ({ kpis, columns = 4, size = 'default' }) => {
  const safeKpis = Array.isArray(kpis) ? kpis : [];
  const gridCols = {
    2: 'grid-cols-1 md:grid-cols-2',
    3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
    4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
    6: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6',
    8: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8',
  };

  return (
    <div 
      className={cn('grid gap-4', gridCols[columns] || gridCols[4])}
      data-testid="kpi-grid"
    >
      {safeKpis.map((kpi, index) => (
        <KPICard key={kpi.name || index} {...kpi} size={size} staggerIndex={index} />
      ))}
    </div>
  );
};
