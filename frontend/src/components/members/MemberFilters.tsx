import React from 'react';
import { MemberFilterType } from '../../types/member.types';

interface MemberFiltersProps {
  activeFilter: MemberFilterType;
  onSelectFilter: (filter: MemberFilterType) => void;
  counts?: {
    all: number;
    active: number;
    inactive: number;
    assigned: number;
    unassigned: number;
  };
}

export const MemberFilters: React.FC<MemberFiltersProps> = ({
  activeFilter,
  onSelectFilter,
  counts,
}) => {
  const filters: { key: MemberFilterType; label: string; countKey?: keyof NonNullable<MemberFiltersProps['counts']> }[] = [
    { key: 'ALL', label: 'All Members', countKey: 'all' },
    { key: 'ACTIVE', label: 'Active', countKey: 'active' },
    { key: 'INACTIVE', label: 'Inactive', countKey: 'inactive' },
    { key: 'ASSIGNED', label: 'Currently Staying', countKey: 'assigned' },
    { key: 'UNASSIGNED', label: 'Not Assigned', countKey: 'unassigned' },
  ];

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
      {filters.map((f) => {
        const isSelected = activeFilter === f.key;
        const count = counts && f.countKey ? counts[f.countKey] : undefined;

        return (
          <button
            key={f.key}
            type="button"
            onClick={() => onSelectFilter(f.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 outline-none focus:ring-2 focus:ring-indigo-500 ${
              isSelected
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <span>{f.label}</span>
            {count !== undefined && (
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
