import React from 'react';
import {
  ComplaintStatus,
  ComplaintPriority,
  ComplaintCategory,
} from '../../types/complaint.types';
import { Search, X, Filter } from 'lucide-react';

interface ComplaintFiltersProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: ComplaintStatus | '';
  onStatusChange: (status: ComplaintStatus | '') => void;
  priorityFilter: ComplaintPriority | '';
  onPriorityChange: (priority: ComplaintPriority | '') => void;
  categoryFilter: ComplaintCategory | '';
  onCategoryChange: (category: ComplaintCategory | '') => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}

export const ComplaintFilters: React.FC<ComplaintFiltersProps> = ({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  priorityFilter,
  onPriorityChange,
  categoryFilter,
  onCategoryChange,
  onReset,
  hasActiveFilters,
}) => {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3">
      <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Search input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by title, description, member, room number, or ID..."
            className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Dropdown */}
        <div className="w-full md:w-44">
          <select
            value={statusFilter}
            onChange={(e) => onStatusChange(e.target.value as ComplaintStatus | '')}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value={ComplaintStatus.OPEN}>Open</option>
            <option value={ComplaintStatus.IN_PROGRESS}>In Progress</option>
            <option value={ComplaintStatus.RESOLVED}>Resolved</option>
            <option value={ComplaintStatus.CLOSED}>Closed</option>
          </select>
        </div>

        {/* Priority Dropdown */}
        <div className="w-full md:w-40">
          <select
            value={priorityFilter}
            onChange={(e) => onPriorityChange(e.target.value as ComplaintPriority | '')}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-700"
          >
            <option value="">All Priorities</option>
            <option value={ComplaintPriority.URGENT}>Urgent</option>
            <option value={ComplaintPriority.HIGH}>High</option>
            <option value={ComplaintPriority.MEDIUM}>Medium</option>
            <option value={ComplaintPriority.LOW}>Low</option>
          </select>
        </div>

        {/* Category Dropdown */}
        <div className="w-full md:w-44">
          <select
            value={categoryFilter}
            onChange={(e) => onCategoryChange(e.target.value as ComplaintCategory | '')}
            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-700"
          >
            <option value="">All Categories</option>
            <option value={ComplaintCategory.ELECTRICAL}>Electrical</option>
            <option value={ComplaintCategory.PLUMBING}>Plumbing</option>
            <option value={ComplaintCategory.WIFI}>Wi-Fi</option>
            <option value={ComplaintCategory.CLEANING}>Cleaning</option>
            <option value={ComplaintCategory.CARPENTRY}>Carpentry</option>
            <option value={ComplaintCategory.FOOD}>Food / Mess</option>
            <option value={ComplaintCategory.OTHER}>Other</option>
          </select>
        </div>

        {/* Reset button */}
        {hasActiveFilters && (
          <button
            onClick={onReset}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <Filter className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        )}
      </div>
    </div>
  );
};
