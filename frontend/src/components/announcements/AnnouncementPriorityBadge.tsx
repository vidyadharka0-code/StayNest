import React from 'react';
import { AnnouncementPriority } from '../../types/announcement.types';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';

interface Props {
  priority: AnnouncementPriority;
  size?: 'sm' | 'md';
}

export const AnnouncementPriorityBadge: React.FC<Props> = ({ priority, size = 'md' }) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  switch (priority) {
    case 'CRITICAL':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-red-100 text-red-800 border border-red-200 ${sizeClasses}`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-red-600 flex-shrink-0" />
          <span>Critical</span>
        </span>
      );
    case 'IMPORTANT':
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-bold rounded-full bg-amber-100 text-amber-800 border border-amber-200 ${sizeClasses}`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
          <span>Important</span>
        </span>
      );
    case 'NORMAL':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-200 ${sizeClasses}`}
        >
          <Info className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
          <span>Normal</span>
        </span>
      );
  }
};
