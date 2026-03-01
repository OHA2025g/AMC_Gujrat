import React from 'react';
import { Badge } from '../ui/badge';
import { ScrollArea } from '../ui/scroll-area';
import { cn } from '../../lib/utils';

export const DataTable = ({ 
  columns, 
  data, 
  maxHeight = 400,
  onRowClick,
  className,
  compact = false,
}) => {
  const thPadding = compact ? 'py-2 px-3' : 'py-3 px-4';
  const tdPadding = compact ? 'py-1.5 px-3' : 'py-3 px-4';
  return (
    <div className={cn('bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden', className)} data-testid="data-table">
      <ScrollArea style={{ maxHeight }} className="scrollbar-thin">
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10">
            <tr className="bg-slate-50">
              {columns.map((col) => (
                <th 
                  key={col.key} 
                  style={{ width: col.width }}
                  className={cn('text-slate-600 text-xs font-semibold uppercase tracking-wider border-b border-gray-200 text-left', thPadding)}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, index) => (
              <tr
                key={row.id || index}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  'border-b border-gray-50 hover:bg-slate-50 transition-colors',
                  onRowClick && 'cursor-pointer'
                )}
              >
                {columns.map((col) => (
                  <td key={col.key} className={cn('text-sm text-slate-700', tdPadding)}>
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
            {data.length === 0 && (
              <tr>
                <td colSpan={columns.length} className="text-center py-8 text-slate-400">
                  No data available
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </ScrollArea>
    </div>
  );
};

export const StatusBadge = ({ status }) => {
  const getStatusClass = () => {
    const statusLower = status?.toLowerCase();
    if (['success', 'completed', 'approved', 'active', 'resolved', 'online', 'clear', 'on track'].includes(statusLower)) {
      return 'bg-emerald-100 text-emerald-700';
    }
    if (['warning', 'pending', 'in progress', 'reviewing', 'calibrating', 'partial block', 'standby', 'medium'].includes(statusLower)) {
      return 'bg-amber-100 text-amber-700';
    }
    if (['danger', 'failed', 'rejected', 'critical', 'blocked', 'offline', 'high', 'delayed', 'at risk'].includes(statusLower)) {
      return 'bg-red-100 text-red-700';
    }
    if (['info', 'new', 'open', 'alert', 'responding', 'rising'].includes(statusLower)) {
      return 'bg-blue-100 text-blue-700';
    }
    return 'bg-slate-100 text-slate-600';
  };

  return (
    <Badge className={cn('px-2.5 py-1 rounded-full text-xs font-medium', getStatusClass())}>
      {status}
    </Badge>
  );
};

export const PriorityBadge = ({ priority }) => {
  const getPriorityClass = () => {
    switch (priority?.toLowerCase()) {
      case 'high':
      case 'critical':
        return 'bg-red-100 text-red-700';
      case 'medium':
        return 'bg-amber-100 text-amber-700';
      case 'low':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  };

  return (
    <Badge className={cn('px-2.5 py-1 rounded-full text-xs font-medium', getPriorityClass())}>
      {priority}
    </Badge>
  );
};

export const ProgressBar = ({ value, max = 100, color = 'orange', showLabel = true, size = 'default' }) => {
  const percentage = Math.min((value / max) * 100, 100);
  
  const getColorClass = () => {
    if (percentage >= 90) return 'bg-emerald-500';
    if (percentage >= 70) return 'bg-teal-500';
    if (percentage >= 50) return 'bg-amber-500';
    return 'bg-red-500';
  };

  const sizeClass = size === 'small' ? 'h-1.5' : 'h-2';

  return (
    <div className="flex items-center gap-2">
      <div className={cn('flex-1 bg-slate-100 rounded-full overflow-hidden', sizeClass)}>
        <div
          className={cn('h-full rounded-full transition-all duration-300', getColorClass())}
          style={{ width: `${percentage}%` }}
        />
      </div>
      {showLabel && (
        <span className="text-xs text-slate-600 w-10 text-right font-medium">
          {Math.round(percentage)}%
        </span>
      )}
    </div>
  );
};

export const MetricChange = ({ value, suffix = '%' }) => {
  const isPositive = value > 0;
  const isNegative = value < 0;

  return (
    <span
      className={cn(
        'text-xs font-medium',
        isPositive && 'text-emerald-600',
        isNegative && 'text-red-600',
        !isPositive && !isNegative && 'text-slate-500'
      )}
    >
      {isPositive && '+'}
      {value}
      {suffix}
    </span>
  );
};
