import React from 'react';
import { AnnouncementMetricsDto } from '../../types/announcement.types';
import { Megaphone, CheckCircle2, Clock, AlertCircle } from 'lucide-react';

interface Props {
  metrics: AnnouncementMetricsDto | null;
  isLoading?: boolean;
}

export const AnnouncementSummaryCards: React.FC<Props> = ({ metrics, isLoading }) => {
  const cards = [
    {
      label: 'Total Announcements',
      value: metrics?.total ?? 0,
      icon: Megaphone,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-100',
    },
    {
      label: 'Active Broadcasts',
      value: metrics?.activeCount ?? 0,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-50',
      borderColor: 'border-emerald-100',
    },
    {
      label: 'Expired / Past',
      value: metrics?.expiredCount ?? 0,
      icon: Clock,
      color: 'text-slate-600',
      bgColor: 'bg-slate-100',
      borderColor: 'border-slate-200',
    },
    {
      label: 'Critical / Urgent',
      value: metrics?.criticalCount ?? 0,
      icon: AlertCircle,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-6">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`p-4 rounded-xl border bg-white shadow-sm flex items-center justify-between ${card.borderColor}`}
          >
            <div>
              <p className="text-xs font-medium text-slate-500 mb-1">{card.label}</p>
              {isLoading ? (
                <div className="h-7 w-12 bg-slate-200 animate-pulse rounded" />
              ) : (
                <p className="text-xl md:text-2xl font-bold text-slate-900">{card.value}</p>
              )}
            </div>
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${card.bgColor} ${card.color}`}>
              <Icon className="w-5 h-5" />
            </div>
          </div>
        );
      })}
    </div>
  );
};
