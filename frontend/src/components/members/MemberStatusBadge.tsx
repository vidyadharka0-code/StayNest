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

interface AccountStatusBadgeProps {
  status?: string | null;
  size?: 'sm' | 'md';
}

export const AccountStatusBadge: React.FC<AccountStatusBadgeProps> = ({
  status,
  size = 'md',
}) => {
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs';

  if (!status || status === 'UNREGISTERED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold border bg-slate-100 text-slate-500 border-slate-200 ${sizeClasses}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        <span>No Account</span>
      </span>
    );
  }

  if (status === 'PENDING_ACTIVATION') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold border bg-amber-50 text-amber-800 border-amber-200 ${sizeClasses}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
        <span>Pending Activation</span>
      </span>
    );
  }

  if (status === 'ACTIVE') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold border bg-emerald-50 text-emerald-700 border-emerald-200 ${sizeClasses}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        <span>Active</span>
      </span>
    );
  }

  if (status === 'SUSPENDED') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full font-semibold border bg-rose-50 text-rose-700 border-rose-200 ${sizeClasses}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
        <span>Suspended</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold border bg-slate-100 text-slate-600 border-slate-200 ${sizeClasses}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
      <span>{status}</span>
    </span>
  );
};
