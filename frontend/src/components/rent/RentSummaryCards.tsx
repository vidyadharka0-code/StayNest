import React from 'react';
import { RentSummaryDto } from '../../types/rent.types';
import { formatCurrency } from '../../utils/formatters';
import {
  Receipt,
  CheckCircle2,
  Clock,
  AlertCircle,
  Users,
  AlertTriangle,
} from 'lucide-react';

interface RentSummaryCardsProps {
  summary: RentSummaryDto | null;
  isLoading?: boolean;
}

export const RentSummaryCards: React.FC<RentSummaryCardsProps> = ({
  summary,
  isLoading = false,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm animate-pulse h-32"
          />
        ))}
      </div>
    );
  }

  const totalGenerated = summary?.totalRentGenerated ?? 0;
  const totalCollected = summary?.paidAmount ?? 0;
  // Outstanding rent is strictly total due minus amount collected
  const outstandingRent = Math.max(0, totalGenerated - totalCollected);
  const overdueRent = summary?.overdueRentAmount ?? 0;

  return (
    <div className="space-y-4 mb-6">
      {/* 4 Primary Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* 1. Total Rent Generated */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Rent Generated
            </span>
            <div className="w-9 h-9 rounded-lg bg-sky-50 flex items-center justify-center text-sky-600">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {formatCurrency(totalGenerated)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{summary?.billedMembersCount ?? 0} members billed</span>
          </div>
        </div>

        {/* 2. Total Amount Collected */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Total Collected
            </span>
            <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-emerald-700 tracking-tight">
            {formatCurrency(totalCollected)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>{summary?.paidRecordCount ?? 0} fully paid bills</span>
          </div>
        </div>

        {/* 3. Outstanding Rent */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Outstanding Rent
            </span>
            <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-amber-700 tracking-tight">
            {formatCurrency(outstandingRent)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            <span>
              {(summary?.pendingRecordCount ?? 0) +
                (summary?.partiallyPaidRecordCount ?? 0)}{' '}
              pending & partial
            </span>
          </div>
        </div>

        {/* 4. Overdue Rent */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:border-slate-300 transition-colors">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Overdue Rent
            </span>
            <div className="w-9 h-9 rounded-lg bg-rose-50 flex items-center justify-center text-rose-600">
              <AlertCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl font-bold text-rose-700 tracking-tight">
            {formatCurrency(overdueRent)}
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-xs text-rose-600 font-medium">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>{summary?.overdueRecordCount ?? 0} overdue bills</span>
          </div>
        </div>
      </div>

      {/* Breakdown Pills Row */}
      <div className="bg-slate-100 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 border border-slate-200">
        <div className="flex items-center gap-2 font-medium">
          <span className="text-slate-500">Record Status Distribution:</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <strong className="text-slate-800">{summary?.paidRecordCount ?? 0}</strong> Paid
          </span>
          <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <strong className="text-slate-800">
              {summary?.partiallyPaidRecordCount ?? 0}
            </strong>{' '}
            Partially Paid
          </span>
          <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-sky-500" />
            <strong className="text-slate-800">
              {summary?.pendingRecordCount ?? 0}
            </strong>{' '}
            Pending
          </span>
          <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-md border border-slate-200">
            <span className="w-2 h-2 rounded-full bg-rose-500" />
            <strong className="text-slate-800">
              {summary?.overdueRecordCount ?? 0}
            </strong>{' '}
            Overdue
          </span>
        </div>
      </div>
    </div>
  );
};
