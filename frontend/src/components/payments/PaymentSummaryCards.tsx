import React from 'react';
import { PaymentSummaryDto } from '../../types/payment.types';
import { formatCurrency } from '../../utils/formatters';
import {
  CheckCircle2,
  AlertTriangle,
  Receipt,
  Calendar,
} from 'lucide-react';

interface PaymentSummaryCardsProps {
  summary: PaymentSummaryDto | null;
  isLoading?: boolean;
  selectedPeriodLabel?: string;
}

export const PaymentSummaryCards: React.FC<PaymentSummaryCardsProps> = ({
  summary,
  isLoading = false,
  selectedPeriodLabel,
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm animate-pulse space-y-3"
          >
            <div className="h-4 bg-slate-200 rounded w-1/3" />
            <div className="h-7 bg-slate-200 rounded w-2/3" />
            <div className="h-3 bg-slate-100 rounded w-1/2" />
          </div>
        ))}
      </div>
    );
  }

  const totalCollected = summary?.totalCollected || 0;
  const transactionCount = summary?.paymentCount ?? summary?.totalTransactions ?? 0;
  const reversedCount = summary?.reversedCount || 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* 1. Total Successful Collection */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Collections
          </span>
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {formatCurrency(totalCollected)}
          </div>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Successful offline & online collections</span>
          </p>
        </div>
      </div>

      {/* 2. Total Transactions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Transactions
          </span>
          <div className="w-9 h-9 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {transactionCount}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Total payment receipts logged
          </p>
        </div>
      </div>

      {/* 3. Reversed Transactions */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Reversed Payments
          </span>
          <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {reversedCount}
          </div>
          <p className="text-xs text-slate-500 mt-1 text-rose-600">
            Excluded from total collections
          </p>
        </div>
      </div>

      {/* 4. Active Period / Filter Scope */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Reporting Scope
          </span>
          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Calendar className="w-5 h-5" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-lg font-bold text-slate-900 tracking-tight truncate">
            {selectedPeriodLabel || 'All Recorded Time'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Controlled via filters
          </p>
        </div>
      </div>
    </div>
  );
};
