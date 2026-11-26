import React from 'react';
import { ComplaintPriority } from '../../types/complaint.types';
import { AlertCircle, AlertTriangle, ArrowDown, ArrowUp } from 'lucide-react';

interface ComplaintPriorityBadgeProps {
  priority: ComplaintPriority;
  className?: string;
  size?: 'sm' | 'md';
}

export const ComplaintPriorityBadge: React.FC<ComplaintPriorityBadgeProps> = ({
  priority,
  className = '',
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs';
  const iconSize = size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5';

  switch (priority) {
    case ComplaintPriority.URGENT:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-bold bg-rose-100 text-rose-800 border border-rose-300 animate-pulse ${sizeClasses} ${className}`}
        >
          <AlertCircle className={iconSize} />
          <span>URGENT</span>
        </span>
      );
    case ComplaintPriority.HIGH:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-orange-50 text-orange-700 border border-orange-200 ${sizeClasses} ${className}`}
        >
          <AlertTriangle className={iconSize} />
          <span>HIGH</span>
        </span>
      );
    case ComplaintPriority.MEDIUM:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-amber-50 text-amber-700 border border-amber-200 ${sizeClasses} ${className}`}
        >
          <ArrowUp className={iconSize} />
          <span>MEDIUM</span>
        </span>
      );
    case ComplaintPriority.LOW:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses} ${className}`}
        >
          <ArrowDown className={iconSize} />
          <span>LOW</span>
        </span>
      );
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full font-semibold bg-slate-100 text-slate-600 border border-slate-200 ${sizeClasses} ${className}`}
        >
          <span>{priority}</span>
        </span>
      );
  }
};
