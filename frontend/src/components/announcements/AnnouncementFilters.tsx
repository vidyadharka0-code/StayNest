import React from 'react';
import { AnnouncementPriority } from '../../types/announcement.types';
import { Search, X } from 'lucide-react';

interface Props {
  search: string;
  onSearchChange: (value: string) => void;
  priority: AnnouncementPriority | '';
  onPriorityChange: (value: AnnouncementPriority | '') => void;
  status: 'ALL' | 'ACTIVE' | 'EXPIRED' | 'ARCHIVED' | 'DEACTIVATED';
  onStatusChange: (value: 'ALL' | 'ACTIVE' | 'EXPIRED' | 'ARCHIVED' | 'DEACTIVATED') => void;
  onReset: () => void;
}

export const AnnouncementFilters: React.FC<Props> = ({
  search,
  onSearchChange,
  priority,
  onPriorityChange,
  status,
  onStatusChange,
  onReset,
}) => {
  const hasActiveFilters = Boolean(search || priority || status !== 'ALL');

  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm mb-6 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
      {/* Search Input */}
      <div className="relative flex-1">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search announcements by title or content..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white transition-all"
        />
        {search && (
          <button
            onClick={() => onSearchChange('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Filter Dropdowns */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Priority Filter */}
        <select
          id="filter-priority-select"
          value={priority}
          onChange={(e) => onPriorityChange(e.target.value as AnnouncementPriority | '')}
          className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
        >
          <option value="">All Priorities</option>
          <option value="CRITICAL">Critical</option>
          <option value="IMPORTANT">Important</option>
          <option value="NORMAL">Normal</option>
        </select>

        {/* Status Filter */}
        <select
          id="filter-status-select"
          value={status}
          onChange={(e) =>
            onStatusChange(e.target.value as 'ALL' | 'ACTIVE' | 'EXPIRED' | 'ARCHIVED' | 'DEACTIVATED')
          }
          className="px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
        >
          <option value="ALL">All Active & Expired</option>
          <option value="ACTIVE">Active Only</option>
          <option value="EXPIRED">Expired Only</option>
          <option value="DEACTIVATED">Deactivated Only</option>
          <option value="ARCHIVED">Archived History</option>
        </select>

        {/* Reset Filters */}
        {hasActiveFilters && (
          <button
            onClick={onReset}
            className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
};
