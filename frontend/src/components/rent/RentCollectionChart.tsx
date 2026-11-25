import React from 'react';
import { RentSummaryDto } from '../../types/rent.types';
import { formatCurrency } from '../../utils/formatters';
import { TrendingUp, PieChart, ShieldAlert } from 'lucide-react';

interface RentCollectionChartProps {
  summary: RentSummaryDto | null;
}

export const RentCollectionChart: React.FC<RentCollectionChartProps> = ({ summary }) => {
  const total = summary?.totalRentGenerated ?? 0;
  const paid = summary?.paidAmount ?? 0;
  const overdue = summary?.overdueRentAmount ?? 0;
  // Pending is total - paid - overdue, or pendingRentAmount from backend
  const pending = summary?.pendingRentAmount ?? Math.max(0, total - paid - overdue);

  if (total === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm mb-6 text-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-400 mb-3">
          <PieChart className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-semibold text-slate-800 mb-1">
          No Rent Data for Selected Period
        </h4>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Generate monthly rent bills or select a different billing period to view collection distribution and trend charts.
        </p>
      </div>
    );
  }

  const paidPct = Math.min(100, (paid / total) * 100);
  const overduePct = Math.min(100, (overdue / total) * 100);
  const pendingPct = Math.max(0, 100 - paidPct - overduePct);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm mb-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-100">
        <div>
          <h3 className="font-semibold text-slate-900 text-base flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-sky-600" />
            <span>Monthly Rent Collection Progress</span>
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time collection vs pending & overdue breakdown for{' '}
            <strong className="text-slate-700">{summary?.billingPeriod}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right">
            <div className="text-xs text-slate-500">Collection Rate</div>
            <div className="text-xl font-bold text-emerald-600">
              {paidPct.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2">
        <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
          {paidPct > 0 && (
            <div
              style={{ width: `${paidPct}%` }}
              className="bg-emerald-500 h-full transition-all duration-500"
              title={`Collected: ${formatCurrency(paid)} (${paidPct.toFixed(1)}%)`}
            />
          )}
          {pendingPct > 0 && (
            <div
              style={{ width: `${pendingPct}%` }}
              className="bg-sky-400 h-full transition-all duration-500"
              title={`Pending: ${formatCurrency(pending)} (${pendingPct.toFixed(1)}%)`}
            />
          )}
          {overduePct > 0 && (
            <div
              style={{ width: `${overduePct}%` }}
              className="bg-rose-500 h-full transition-all duration-500"
              title={`Overdue: ${formatCurrency(overdue)} (${overduePct.toFixed(1)}%)`}
            />
          )}
        </div>

        {/* Legend with exact amounts & counts */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3">
          <div className="bg-emerald-50/70 border border-emerald-100 rounded-lg p-3">
            <div className="flex items-center justify-between text-xs text-emerald-800 font-medium mb-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                Collected Rent
              </span>
              <span>{paidPct.toFixed(1)}%</span>
            </div>
            <div className="text-lg font-bold text-emerald-900">
              {formatCurrency(paid)}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">
              {summary?.paidRecordCount ?? 0} paid records
            </div>
          </div>

          <div className="bg-sky-50/70 border border-sky-100 rounded-lg p-3">
            <div className="flex items-center justify-between text-xs text-sky-800 font-medium mb-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                Pending Rent
              </span>
              <span>{pendingPct.toFixed(1)}%</span>
            </div>
            <div className="text-lg font-bold text-sky-900">
              {formatCurrency(pending)}
            </div>
            <div className="text-[11px] text-sky-700 mt-0.5">
              {(summary?.pendingRecordCount ?? 0) + (summary?.partiallyPaidRecordCount ?? 0)} records pending
            </div>
          </div>

          <div className="bg-rose-50/70 border border-rose-100 rounded-lg p-3">
            <div className="flex items-center justify-between text-xs text-rose-800 font-medium mb-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                Overdue Rent
              </span>
              <span>{overduePct.toFixed(1)}%</span>
            </div>
            <div className="text-lg font-bold text-rose-900">
              {formatCurrency(overdue)}
            </div>
            <div className="text-[11px] text-rose-700 mt-0.5 flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-rose-600" />
              <span>{summary?.overdueRecordCount ?? 0} bills past due date</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
