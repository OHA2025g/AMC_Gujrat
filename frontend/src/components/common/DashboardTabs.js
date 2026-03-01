import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { InsightsPanel, PriorityActionsStrip } from './InsightsPanel';
import { FileText, BarChart3, Cloud } from 'lucide-react';
import { cn } from '../../lib/utils';

/**
 * Wraps dashboard content with tabs:
 * 1. Insights & Recommendation – dashboard-specific Insights, Recommendations & Action Items
 * 2. (Optional) middleTab – e.g. Word Cloud for Sentiment dashboard
 * 3. Visuals – KPIs, charts, and dashboard visuals
 */
export function DashboardTabs({ insights = [], children, defaultTab = 'narrative', middleTab }) {
  const hasMiddleTab = middleTab && middleTab.value && middleTab.content;
  const tabListCols = hasMiddleTab ? 'grid-cols-3' : 'grid-cols-2';
  const tabListMaxW = hasMiddleTab ? 'max-w-2xl' : 'max-w-md';

  return (
    <Tabs defaultValue={defaultTab} className="w-full">
      <TabsList className={cn('grid w-full', tabListMaxW, tabListCols, 'h-10 rounded-lg bg-slate-100 p-1 mb-4')}>
        <TabsTrigger
          value="narrative"
          className="rounded-md data-[state=active]:bg-white data-[state=active]:text-slate-800 data-[state=active]:shadow-sm flex items-center gap-2"
        >
          <FileText className="w-4 h-4" />
          Insights & Recommendation
        </TabsTrigger>
        {hasMiddleTab && (
          <TabsTrigger
            value={middleTab.value}
            className="rounded-md data-[state=active]:bg-white data-[state=active]:text-slate-800 data-[state=active]:shadow-sm flex items-center gap-2"
          >
            {middleTab.icon || <Cloud className="w-4 h-4" />}
            {middleTab.label}
          </TabsTrigger>
        )}
        <TabsTrigger
          value="visuals"
          className="rounded-md data-[state=active]:bg-white data-[state=active]:text-slate-800 data-[state=active]:shadow-sm flex items-center gap-2"
        >
          <BarChart3 className="w-4 h-4" />
          Visuals
        </TabsTrigger>
      </TabsList>
      <TabsContent value="narrative" className="mt-0">
        <div className="space-y-4">
          <PriorityActionsStrip insights={insights} maxItems={6} />
          <InsightsPanel
            insights={insights}
            title="Insights, Recommendations & Action Center"
            maxHeight={1000}
          />
        </div>
      </TabsContent>
      {hasMiddleTab && (
        <TabsContent value={middleTab.value} className="mt-0">
          <div className="w-full space-y-8">
            {middleTab.content}
          </div>
        </TabsContent>
      )}
      <TabsContent value="visuals" className="mt-0">
        <div className="w-full space-y-8">
          {children}
        </div>
      </TabsContent>
    </Tabs>
  );
}
