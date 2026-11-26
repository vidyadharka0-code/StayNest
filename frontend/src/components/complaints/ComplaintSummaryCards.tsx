import React from 'react';
import { ComplaintSummaryDto } from '../../types/complaint.types';
import {
  Inbox,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Wrench,
} from 'lucide-react';

interface ComplaintSummaryCardsProps {
  summary: ComplaintSummaryDto | null;
  isLoading?: boolean;
  onFilterClick?: (statusOrType: string) => void;
}

export const ComplaintSummaryCards: React.FC<ComplaintSummaryCardsProps> = ({
  summary,
  isLoading = false,
  onFilterClick,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm animate-pulse space-y-3"
          >
            <div className="h-3 bg-slate-200 rounded w-1/2" />
            <div className="h-7 bg-slate-200 rounded w-3/4" />
          </div>
        ))}
      </div>
    );
  }

  const total = summary?.total ?? summary?.totalComplaints ?? 0;
  const open = summary?.open ?? summary?.openCount ?? 0;
  const inProgress = summary?.inProgress ?? summary?.inProgressCount ?? 0;
  const resolved = summary?.resolved ?? summary?.resolvedCount ?? 0;
  const urgentHigh =
    (summary?.urgent ?? summary?.urgentCount ?? 0) +
    (summary?.high ?? summary?.highCount ?? 0);
  const maintenance = summary?.maintenanceCount || 0;

  const cards = [
    {
      label: 'Total Tickets',
      value: total,
      icon: Inbox,
      color: 'text-slate-700',
      bgColor: 'bg-slate-50',
      borderColor: 'border-slate-200',
      filterKey: 'ALL',
    },
    {
      label: 'Open',
      value: open,
      icon: Clock,
      color: 'text-amber-700',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      filterKey: 'OPEN',
      highlight: open > 0,
    },
    {
      label: 'In Progress',
      value: inProgress,
      icon: RefreshCw,
      color: 'text-blue-700',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      filterKey: 'IN_PROGRESS',
    },
    {
      label: 'Resolved',
      value: resolved,
      icon: CheckCircle2,
      color: 'text-emerald-700',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-200',
      filterKey: 'RESOLVED',
    },
    {
      label: 'Urgent / High',
      value: urgentHigh,
      icon: AlertTriangle,
      color: 'text-rose-700',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200',
      filterKey: 'URGENT_HIGH',
      highlight: urgentHigh > 0,
    },
    {
      label: 'Maintenance',
      value: maintenance,
      icon: Wrench,
      color: 'text-indigo-700',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
      filterKey: 'MAINTENANCE',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            onClick={() => onFilterClick && onFilterClick(card.filterKey)}
            className={`bg-white rounded-xl border ${card.borderColor} p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {card.label}
              </span>
              <div
                className={`w-7 h-7 rounded-lg ${card.bgColor} ${card.color} flex items-center justify-center`}
              >
                <Icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-slate-900 tracking-tight">
                {card.value}
              </span>
              {card.highlight && (
                <span className="inline-block w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
