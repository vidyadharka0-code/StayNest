import React from 'react';
import { ComplaintDto } from '../../types/complaint.types';
import { ComplaintStatusBadge } from './ComplaintStatusBadge';
import { ComplaintPriorityBadge } from './ComplaintPriorityBadge';
import { ComplaintCategoryBadge } from './ComplaintCategoryBadge';
import { Eye, Edit3, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';

interface ComplaintsTableProps {
  complaints: ComplaintDto[];
  total: number;
  page: number;
  limit: number;
  onPageChange: (newPage: number) => void;
  onViewDetails: (complaint: ComplaintDto) => void;
  onUpdateStatus: (complaint: ComplaintDto) => void;
  isLoading?: boolean;
}

export const ComplaintsTable: React.FC<ComplaintsTableProps> = ({
  complaints,
  total,
  page,
  limit,
  onPageChange,
  onViewDetails,
  onUpdateStatus,
  isLoading = false,
}) => {
  const totalPages = Math.ceil(total / limit) || 1;

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="p-8 text-center text-slate-500 space-y-3">
          <div className="w-8 h-8 border-3 border-sky-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-medium">Loading complaints...</p>
        </div>
      </div>
    );
  }

  if (complaints.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm p-12 text-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
          <Inbox className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-800">No complaints found</h3>
        <p className="text-xs text-slate-500 mt-1">
          No complaint records match your current filters or search criteria.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
            <tr>
              <th scope="col" className="px-5 py-3.5">
                Ticket & Issue
              </th>
              <th scope="col" className="px-4 py-3.5">
                Member & Room
              </th>
              <th scope="col" className="px-4 py-3.5">
                Category
              </th>
              <th scope="col" className="px-4 py-3.5">
                Priority
              </th>
              <th scope="col" className="px-4 py-3.5">
                Status
              </th>
              <th scope="col" className="px-4 py-3.5">
                Date
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {complaints.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                {/* Ticket & Issue */}
                <td className="px-5 py-3.5">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        #{String(c.id).padStart(4, '0')}
                      </span>
                    </div>
                    <p
                      className="font-semibold text-slate-900 hover:text-sky-600 cursor-pointer line-clamp-1"
                      onClick={() => onViewDetails(c)}
                      title={c.title}
                    >
                      {c.title}
                    </p>
                    <p className="text-xs text-slate-500 line-clamp-1">{c.description}</p>
                  </div>
                </td>

                {/* Member & Room */}
                <td className="px-4 py-3.5">
                  <div className="space-y-0.5">
                    <p className="font-semibold text-slate-800">
                      {c.member?.fullName || 'Unknown Member'}
                    </p>
                    <p className="text-xs text-slate-500">
                      Room {c.room?.roomNumber || 'N/A'}{' '}
                      <span className="text-slate-400">
                        (Floor {c.room?.floorNumber ?? 'N/A'})
                      </span>
                    </p>
                  </div>
                </td>

                {/* Category */}
                <td className="px-4 py-3.5">
                  <ComplaintCategoryBadge category={c.category} size="sm" />
                </td>

                {/* Priority */}
                <td className="px-4 py-3.5">
                  <ComplaintPriorityBadge priority={c.priority} size="sm" />
                </td>

                {/* Status */}
                <td className="px-4 py-3.5">
                  <ComplaintStatusBadge status={c.status} size="sm" />
                </td>

                {/* Date */}
                <td className="px-4 py-3.5 whitespace-nowrap text-xs text-slate-500">
                  <div>{formatDate(c.createdAt)}</div>
                  {c.resolvedAt && (
                    <div className="text-[11px] text-emerald-600 font-medium">
                      Resolved {formatDate(c.resolvedAt)}
                    </div>
                  )}
                </td>

                {/* Actions */}
                <td className="px-4 py-3.5 text-right whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      onClick={() => onViewDetails(c)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 transition-colors"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onUpdateStatus(c)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                      title="Update Status"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
        <div>
          Showing <span className="font-semibold text-slate-700">{(page - 1) * limit + 1}</span> to{' '}
          <span className="font-semibold text-slate-700">
            {Math.min(page * limit, total)}
          </span>{' '}
          of <span className="font-semibold text-slate-700">{total}</span> complaints
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white text-slate-700 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:hover:bg-white text-slate-700 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
