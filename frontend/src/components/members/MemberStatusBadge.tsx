import React from 'react';
import { MemberStatus } from '../../types/member.types';

interface MemberStatusBadgeProps {
  status: MemberStatus;
  size?: 'sm' | 'md';
}

export const MemberStatusBadge: React.FC<MemberStatusBadgeProps> = ({
  status,
  size = 'md',
}) => {
  const isActive = status === 'ACTIVE';

  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${sizeClasses} ${
        isActive
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : 'bg-slate-100 text-slate-600 border-slate-200'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isActive ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
        }`}
      />
      <span>{isActive ? 'Active' : 'Inactive'}</span>
    </span>
  );
};

interface OccupancyBadgeProps {
  isAssigned: boolean;
  size?: 'sm' | 'md';
}

export const OccupancyBadge: React.FC<OccupancyBadgeProps> = ({
  isAssigned,
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border ${sizeClasses} ${
        isAssigned
          ? 'bg-blue-50 text-blue-700 border-blue-200'
          : 'bg-amber-50 text-amber-700 border-amber-200'
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          isAssigned ? 'bg-blue-500' : 'bg-amber-500'
        }`}
      />
      <span>{isAssigned ? 'Staying' : 'Not Assigned'}</span>
    </span>
  );
};
