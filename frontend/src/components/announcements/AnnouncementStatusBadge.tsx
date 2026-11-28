import React from 'react';
import { AnnouncementStatus } from '../../types/announcement.types';
import { CheckCircle2, Clock } from 'lucide-react';

interface Props {
  status: AnnouncementStatus;
  size?: 'sm' | 'md';
}

export const AnnouncementStatusBadge: React.FC<Props> = ({ status, size = 'md' }) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  if (status === 'ACTIVE') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 ${sizeClasses}`}
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 flex-shrink-0" />
        <span>Active</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium rounded-full bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses}`}
    >
      <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
      <span>Expired</span>
    </span>
  );
};
