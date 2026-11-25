import React from 'react';
import { RentStatus } from '../../types/rent.types';
import { CheckCircle2, Clock, AlertTriangle, AlertCircle } from 'lucide-react';

interface RentStatusBadgeProps {
  status: RentStatus;
  className?: string;
}

export const RentStatusBadge: React.FC<RentStatusBadgeProps> = ({ status, className = '' }) => {
  switch (status) {
    case 'PAID':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 ${className}`}
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          <span>Paid</span>
        </span>
      );
    case 'PARTIALLY_PAID':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200 ${className}`}
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
          <span>Partially Paid</span>
        </span>
      );
    case 'OVERDUE':
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 ${className}`}
        >
          <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
          <span>Overdue</span>
        </span>
      );
    case 'PENDING':
    default:
      return (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-sky-50 text-sky-700 border border-sky-200 ${className}`}
        >
          <Clock className="w-3.5 h-3.5 text-sky-600" />
          <span>Pending</span>
        </span>
      );
  }
};
