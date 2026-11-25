import React from 'react';
import { FloorSummaryDto } from '../../types/inventory.types';
import { DoorOpen, Bed, CheckCircle2, UserCheck } from 'lucide-react';

interface FloorSummaryProps {
  floor: FloorSummaryDto;
}

export const FloorSummary: React.FC<FloorSummaryProps> = ({ floor }) => {
  const stats = [
    {
      label: 'Rooms on Floor',
      value: floor.totalRooms,
      subtext: '9 rooms (Rooms 1-9)',
      icon: DoorOpen,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50 border-indigo-100',
    },
    {
      label: 'Total Capacity',
      value: floor.totalBeds,
      subtext: '32 beds total',
      icon: Bed,
      color: 'text-blue-600',
      bg: 'bg-blue-50 border-blue-100',
    },
    {
      label: 'Available Beds',
      value: floor.availableBeds,
      subtext: 'Ready for allocation',
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Occupied Beds',
      value: floor.occupiedBeds,
      subtext: `${floor.occupancyPercentage}% occupied`,
      icon: UserCheck,
      color: 'text-rose-600',
      bg: 'bg-rose-50 border-rose-100',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {stats.map((stat, idx) => {
        const Icon = stat.icon;
        return (
          <div
            key={idx}
            className="bg-white rounded-xl border border-slate-200/80 p-4 shadow-sm flex items-start justify-between"
          >
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                {stat.label}
              </p>
              <p className="mt-1.5 text-xl sm:text-2xl font-extrabold text-slate-900">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stat.subtext}
              </p>
            </div>
            <div className={`p-2.5 rounded-lg border ${stat.bg}`}>
              <Icon className={`w-5 h-5 ${stat.color}`} />
            </div>
          </div>
        );
      })}
    </div>
  );
};
