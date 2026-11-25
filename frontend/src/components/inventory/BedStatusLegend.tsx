import React from 'react';

export const BedStatusLegend: React.FC = () => {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 bg-white px-3.5 py-2 rounded-lg border border-slate-200/80 shadow-sm">
      <span className="font-semibold text-slate-700">Bed Status:</span>
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-full bg-emerald-500 border border-emerald-600"></span>
        <span className="font-medium text-slate-700">Available</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-full bg-rose-500 border border-rose-600"></span>
        <span className="font-medium text-slate-700">Occupied</span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="w-3 h-3 rounded-full bg-slate-400 border border-slate-500"></span>
        <span className="font-medium text-slate-500">Maintenance</span>
      </div>
    </div>
  );
};
