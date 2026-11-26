import React from 'react';
import {
  ComplaintDto,
  ComplaintCategory,
  ComplaintStatus,
} from '../../types/complaint.types';
import { ComplaintCategoryBadge } from './ComplaintCategoryBadge';
import { ComplaintStatusBadge } from './ComplaintStatusBadge';
import { ComplaintPriorityBadge } from './ComplaintPriorityBadge';
import { Wrench, Zap, Droplets, Wifi, Sparkles, Hammer, Eye } from 'lucide-react';

interface MaintenanceOverviewProps {
  complaints: ComplaintDto[];
  onSelectCategory: (category: ComplaintCategory) => void;
  onViewTicket: (complaint: ComplaintDto) => void;
}

export const MaintenanceOverview: React.FC<MaintenanceOverviewProps> = ({
  complaints,
  onSelectCategory,
  onViewTicket,
}) => {
  const maintenanceCategories = [
    {
      category: ComplaintCategory.PLUMBING,
      label: 'Plumbing',
      icon: Droplets,
      color: 'text-sky-600',
      bgColor: 'bg-sky-50',
      borderColor: 'border-sky-200',
    },
    {
      category: ComplaintCategory.ELECTRICAL,
      label: 'Electrical',
      icon: Zap,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
    },
    {
      category: ComplaintCategory.WIFI,
      label: 'Wi-Fi & Internet',
      icon: Wifi,
      color: 'text-indigo-600',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
    },
    {
      category: ComplaintCategory.CLEANING,
      label: 'Housekeeping & Cleaning',
      icon: Sparkles,
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
      borderColor: 'border-teal-200',
    },
    {
      category: ComplaintCategory.CARPENTRY,
      label: 'Carpentry & Furniture',
      icon: Hammer,
      color: 'text-orange-600',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200',
    },
  ];

  // Filter open / active maintenance tickets
  const activeMaintenanceTickets = complaints.filter(
    (c) =>
      [
        ComplaintCategory.PLUMBING,
        ComplaintCategory.ELECTRICAL,
        ComplaintCategory.WIFI,
        ComplaintCategory.CLEANING,
        ComplaintCategory.CARPENTRY,
      ].includes(c.category) &&
      (c.status === ComplaintStatus.OPEN || c.status === ComplaintStatus.IN_PROGRESS)
  );

  return (
    <div className="space-y-6">
      {/* Category Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {maintenanceCategories.map((cat) => {
          const Icon = cat.icon;
          const catTickets = complaints.filter((c) => c.category === cat.category);
          const activeCount = catTickets.filter(
            (c) => c.status === ComplaintStatus.OPEN || c.status === ComplaintStatus.IN_PROGRESS
          ).length;

          return (
            <div
              key={cat.category}
              onClick={() => onSelectCategory(cat.category)}
              className={`bg-white rounded-xl border ${cat.borderColor} p-4 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {cat.label}
                </span>
                <div
                  className={`w-7 h-7 rounded-lg ${cat.bgColor} ${cat.color} flex items-center justify-center`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <div>
                  <span className="text-2xl font-bold text-slate-900 tracking-tight">
                    {activeCount}
                  </span>
                  <span className="text-xs text-slate-500 ml-1.5">active</span>
                </div>
                <span className="text-xs text-slate-400">
                  {catTickets.length} total
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Maintenance Work Orders */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2">
            <Wrench className="w-4 h-4 text-slate-600" />
            <h3 className="font-bold text-slate-900 text-sm">
              Active Maintenance Work Orders ({activeMaintenanceTickets.length})
            </h3>
          </div>
          <span className="text-xs text-slate-500">
            Property facility issues requiring technician or staff attention
          </span>
        </div>

        {activeMaintenanceTickets.length === 0 ? (
          <div className="p-8 text-center text-slate-500">
            <p className="text-sm font-medium">All maintenance tickets are resolved!</p>
            <p className="text-xs text-slate-400 mt-1">
              No open facility or maintenance issues pending.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeMaintenanceTickets.map((ticket) => (
              <div
                key={ticket.id}
                className="p-4 hover:bg-slate-50/80 transition-colors flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      #{String(ticket.id).padStart(4, '0')}
                    </span>
                    <ComplaintCategoryBadge category={ticket.category} size="sm" />
                    <ComplaintPriorityBadge priority={ticket.priority} size="sm" />
                    <ComplaintStatusBadge status={ticket.status} size="sm" />
                  </div>
                  <h4
                    className="font-bold text-slate-900 hover:text-sky-600 cursor-pointer text-sm"
                    onClick={() => onViewTicket(ticket)}
                  >
                    {ticket.title}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Room {ticket.room?.roomNumber || 'N/A'} (Floor{' '}
                    {ticket.room?.floorNumber ?? 'N/A'}) • Reported by{' '}
                    <span className="font-semibold text-slate-700">
                      {ticket.member?.fullName}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onViewTicket(ticket)}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Work Order</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
