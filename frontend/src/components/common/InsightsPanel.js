import React from 'react';
import {
  Lightbulb,
  AlertTriangle,
  TrendingUp,
  CheckCircle,
  ChevronRight,
  ListTodo,
  Sparkles,
  Target,
} from 'lucide-react';
import { Badge } from '../ui/badge';
import { cn } from '../../lib/utils';
import { ScrollArea } from '../ui/scroll-area';
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../ui/accordion';

export const InsightCard = ({ insight, onAction }) => {
  const getIcon = () => {
    switch (insight.type) {
      case 'alert':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'recommendation':
        return <Lightbulb className="w-5 h-5 text-amber-500" />;
      case 'insight':
        return <TrendingUp className="w-5 h-5 text-teal-500" />;
      default:
        return <CheckCircle className="w-5 h-5 text-emerald-500" />;
    }
  };

  const getTypeBadge = () => {
    switch (insight.type) {
      case 'alert':
        return <Badge className="bg-red-100 text-red-700 border border-red-200/60">Alert</Badge>;
      case 'recommendation':
        return <Badge className="bg-amber-100 text-amber-700 border border-amber-200/60">Recommendation</Badge>;
      case 'insight':
        return <Badge className="bg-teal-100 text-teal-700 border border-teal-200/60">Insight</Badge>;
      default:
        return <Badge className="bg-emerald-100 text-emerald-700 border border-emerald-200/60">Action</Badge>;
    }
  };

  const getBorderColor = () => {
    switch (insight.type) {
      case 'alert':
        return 'border-l-red-500';
      case 'recommendation':
        return 'border-l-amber-500';
      case 'insight':
        return 'border-l-teal-500';
      default:
        return 'border-l-emerald-500';
    }
  };

  const priorityColor = { high: 'text-red-600 bg-red-50', medium: 'text-amber-600 bg-amber-50', low: 'text-slate-600 bg-slate-50' }[insight.priority] || 'text-slate-600 bg-slate-50';

  return (
    <div
      data-testid={`insight-${insight.id}`}
      className={cn(
        'bg-white rounded-xl border border-slate-100 border-l-4 p-4 hover:shadow-md transition-all duration-200',
        getBorderColor()
      )}
    >
      <div className="flex items-start gap-3 mb-2">
        <div className="mt-0.5">{getIcon()}</div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            {getTypeBadge()}
            <Badge variant="outline" className={cn('text-xs', priorityColor)}>{insight.priority}</Badge>
          </div>
          <h4 className="font-heading font-semibold text-slate-800">{insight.title}</h4>
        </div>
      </div>
      <p className="text-sm text-slate-600 mb-3 pl-8">{insight.description}</p>
      {insight.action_items && insight.action_items.length > 0 && (
        <div className="pl-8 border-t border-slate-100 pt-3 mt-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Action items</p>
          <ul className="space-y-2">
            {insight.action_items.map((item, index) => (
              <li key={index} className="flex items-start gap-2 text-sm text-slate-700">
                <ChevronRight className="w-3.5 h-3.5 mt-0.5 text-orange-500 flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

/** Flatten all action items with source for the "driving force" list */
export function getAllActionItems(insights) {
  const out = [];
  (insights || []).forEach((insight) => {
    (insight.action_items || []).forEach((item) => {
      out.push({ item, source: insight.title, priority: insight.priority, type: insight.type });
    });
  });
  const order = { high: 0, medium: 1, low: 2 };
  out.sort((a, b) => order[a.priority] - order[b.priority]);
  return out;
}

export const InsightsPanel = ({ insights, title = 'Insights, Recommendations & Action Center', onAction, maxHeight = 720 }) => {
  const sortedInsights = [...(insights || [])].sort((a, b) => {
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return priorityOrder[a.priority] - priorityOrder[b.priority];
  });

  const alerts = sortedInsights.filter(i => i.type === 'alert');
  const recommendations = sortedInsights.filter(i => i.type === 'recommendation');
  const insightItems = sortedInsights.filter(i => i.type === 'insight');
  const allActions = getAllActionItems(sortedInsights);
  const actionCount = allActions.length;

  const heightPx = typeof maxHeight === 'number' ? maxHeight : parseInt(String(maxHeight), 10) || 720;
  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col" data-testid="insights-panel">
      {/* Header – driving force emphasis */}
      <div className="p-4 border-b border-slate-200/80 bg-gradient-to-r from-slate-50 to-orange-50/50 shrink-0">
        <div className="flex items-center gap-2 mb-1">
          <Target className="w-5 h-5 text-orange-500" />
          <h3 className="font-heading font-bold text-slate-800">{title}</h3>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-slate-600">
          <span>{alerts.length + insightItems.length} Alert/Insights</span>
          <span>{recommendations.length} Recommendations</span>
          <span className="font-semibold text-orange-600">{actionCount} Action items</span>
        </div>
      </div>

      <ScrollArea style={{ height: heightPx }} className="shrink-0">
        <div className="p-4 pb-10">
          <Accordion type="multiple" defaultValue={['alerts', 'recommendations', 'actions']} className="w-full space-y-1">
            {/* 1. Alert/Insights */}
            {(alerts.length > 0 || insightItems.length > 0) && (
              <AccordionItem value="alerts" className="border border-slate-200/80 rounded-lg px-3 mb-2 data-[state=open]:mb-2">
                <AccordionTrigger className="py-3 hover:no-underline [&[data-state=open]]:border-b [&[data-state=open]]:border-slate-100 [&[data-state=open]]:pb-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
                    <span className="font-heading font-bold text-slate-800">Alert / Insights</span>
                    <Badge className="bg-slate-100 text-slate-700">{alerts.length + insightItems.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-1 pb-4">
                  <div className="space-y-3">
                    {alerts.map((insight) => (
                      <InsightCard key={insight.id} insight={insight} onAction={onAction} />
                    ))}
                    {insightItems.map((insight) => (
                      <InsightCard key={insight.id} insight={insight} onAction={onAction} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* 2. Recommendation */}
            {recommendations.length > 0 && (
              <AccordionItem value="recommendations" className="border border-slate-200/80 rounded-lg px-3 mb-2 data-[state=open]:mb-2">
                <AccordionTrigger className="py-3 hover:no-underline [&[data-state=open]]:border-b [&[data-state=open]]:border-slate-100 [&[data-state=open]]:pb-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-500 shrink-0" />
                    <span className="font-heading font-bold text-slate-800">Recommendation</span>
                    <Badge className="bg-amber-100 text-amber-700">{recommendations.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-1 pb-4">
                  <p className="text-xs text-slate-500 mb-3">Based on [Specific to] Alert/Insights generated above</p>
                  <div className="space-y-3">
                    {recommendations.map((insight) => (
                      <InsightCard key={insight.id} insight={insight} onAction={onAction} />
                    ))}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )}

            {/* 3. Action Items for Alerts/Insights & Recommendation Items */}
            {allActions.length > 0 && (
              <AccordionItem value="actions" className="border border-slate-200/80 rounded-lg px-3 mb-2 data-[state=open]:mb-2">
                <AccordionTrigger className="py-3 hover:no-underline [&[data-state=open]]:border-b [&[data-state=open]]:border-slate-100 [&[data-state=open]]:pb-2">
                  <div className="flex items-center gap-2">
                    <ListTodo className="w-5 h-5 text-orange-500 shrink-0" />
                    <span className="font-heading font-bold text-slate-800">Action Items for Alerts/Insights & Recommendation Items</span>
                    <Badge className="bg-orange-100 text-orange-700">{allActions.length}</Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="pt-1 pb-4">
                  <ul className="space-y-2">
                    {allActions.map((entry, idx) => (
                      <li key={idx} className="flex items-start gap-2 p-3 rounded-lg bg-slate-50/80 border border-slate-100 hover:bg-orange-50/50 hover:border-orange-100 transition-colors">
                        <span className={cn(
                          'shrink-0 w-2 h-2 rounded-full mt-1.5',
                          entry.priority === 'high' && 'bg-red-500',
                          entry.priority === 'medium' && 'bg-amber-500',
                          entry.priority === 'low' && 'bg-slate-400'
                        )} />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-800">{entry.item}</p>
                          <p className="text-xs text-slate-500 mt-0.5">From: {entry.source}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            )}
          </Accordion>

          {sortedInsights.length === 0 && (
            <div className="text-center py-10 text-slate-400">
              <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="font-medium">No insights or action items yet</p>
              <p className="text-sm mt-1">Data will appear as the system generates recommendations.</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
};

/** Compact strip of top priority action items – place above KPIs to drive focus */
export const PriorityActionsStrip = ({ insights, maxItems = 6, className }) => {
  const actions = getAllActionItems(insights || []).slice(0, maxItems);
  if (actions.length === 0) return null;
  return (
    <div className={cn('rounded-xl border border-orange-200/80 bg-gradient-to-r from-orange-50/80 to-amber-50/60 p-4 shadow-sm', className)} data-testid="priority-actions-strip">
      <div className="flex items-center gap-2 mb-3">
        <ListTodo className="w-5 h-5 text-orange-500" />
        <h3 className="font-heading font-bold text-slate-800">Priority actions</h3>
        <Badge className="bg-orange-100 text-orange-700 border border-orange-200/60">{actions.length} items</Badge>
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.map((entry, idx) => (
          <div
            key={idx}
            className="inline-flex items-start gap-2 px-3 py-2 rounded-lg bg-white/90 border border-slate-100 shadow-sm text-left max-w-xs"
          >
            <span className={cn(
              'shrink-0 w-2 h-2 rounded-full mt-1',
              entry.priority === 'high' && 'bg-red-500',
              entry.priority === 'medium' && 'bg-amber-500',
              entry.priority === 'low' && 'bg-slate-400'
            )} />
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800">{entry.item}</p>
              <p className="text-xs text-slate-500 truncate">From: {entry.source}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
