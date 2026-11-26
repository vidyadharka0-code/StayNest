import React from 'react';
import { ComplaintStatus } from '../../types/complaint.types';
import { Clock, RefreshCw, CheckCircle2, Lock } from 'lucide-react';

interface ComplaintStatusBadgeProps {
  status: ComplaintStatus;
  className?: string;
  size?: 'sm' | 'md';
}

export const ComplaintStatusBadge: React.FC<ComplaintStatusBadgeProps> = ({
  status,
  className = '',
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  switch (status) {
    case ComplaintStatus.OPEN:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-amber-50 text-amber-700 border border-amber-200 ${sizeClasses} ${className}`}
        >
          <Clock className={iconSize} />
          <span>OPEN</span>
        </span>
      );
    case ComplaintStatus.IN_PROGRESS:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-blue-50 text-blue-700 border border-blue-200 ${sizeClasses} ${className}`}
        >
          <RefreshCw className={`${iconSize} animate-spin`} />
          <span>IN PROGRESS</span>
        </span>
      );
    case ComplaintStatus.RESOLVED:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 ${sizeClasses} ${className}`}
        >
          <CheckCircle2 className={iconSize} />
          <span>RESOLVED</span>
        </span>
      );
    case ComplaintStatus.CLOSED:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-slate-100 text-slate-700 border border-slate-300 ${sizeClasses} ${className}`}
        >
          <Lock className={iconSize} />
          <span>CLOSED</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses} ${className}`}
        >
          <span>{status}</span>
        </span>
      );
  }
};
