import React from 'react';
import { AnnouncementStatus, AnnouncementLifecycleStatus } from '../../types/announcement.types';
import { CheckCircle2, Clock, Archive, PowerOff } from 'lucide-react';

interface Props {
  status: AnnouncementStatus;
  lifecycleStatus?: AnnouncementLifecycleStatus;
  isArchived?: boolean;
  isDeactivated?: boolean;
  size?: 'sm' | 'md';
}

export const AnnouncementStatusBadge: React.FC<Props> = ({
  status,
  lifecycleStatus,
  isArchived,
  isDeactivated,
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  if (isArchived || lifecycleStatus === 'ARCHIVED' || status === 'ARCHIVED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-300 ${sizeClasses}`}
      >
        <Archive className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
        <span>Archived</span>
      </span>
    );
  }

  if (isDeactivated || lifecycleStatus === 'DEACTIVATED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200 ${sizeClasses}`}
        title="Manually deactivated notice"
      >
        <PowerOff className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
        <span>Expired</span>
      </span>
    );
  }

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
