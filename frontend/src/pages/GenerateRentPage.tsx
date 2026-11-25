import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { rentService } from '../services/rent.service';
import { GenerateRentResult } from '../types/rent.types';
import { formatBillingPeriod } from '../utils/formatters';
import {
  Sparkles,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Info,
  Building,
  ArrowRight,
  ChevronLeft,
} from 'lucide-react';

export const GenerateRentPage: React.FC = () => {

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [billingMonth, setBillingMonth] = useState<number>(currentMonth);
  const [billingYear, setBillingYear] = useState<number>(currentYear);
  const [dueDay, setDueDay] = useState<number>(5);
  const [isConfirmed, setIsConfirmed] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<GenerateRentResult | null>(null);

  const months = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
  ];

  const years = [currentYear - 1, currentYear, currentYear + 1];

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfirmed) {
      setErrorMessage('Please confirm before triggering rent generation.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      const res = await rentService.generateMonthlyRent({
        billingMonth,
        billingYear,
        dueDay,
      });

      setResult(res.data);
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to generate rent records. Please check the period and try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Breadcrumbs */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Link to="/rent" className="hover:text-slate-800 transition-colors">
            Rent Management
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800">Generate Monthly Rent</span>
        </div>
        <Link
          to="/rent/records"
          className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Records</span>
        </Link>
      </div>

      {/* Main Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white px-8 py-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Generate Monthly Rent Records
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                StayNest Property · Batch Rent Roll Generation for Active Leases
              </p>
            </div>
          </div>
        </div>

        {/* Results Screen */}
        {result ? (
          <div className="p-8 space-y-6">
            <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto mb-3" />
              <h2 className="text-xl font-bold text-slate-900">
                Rent Generation Run Completed!
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Batch processing finished for{' '}
                <strong>{formatBillingPeriod(result.billingMonth, result.billingYear)}</strong>.
              </p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-xs font-semibold text-slate-500 block mb-1 uppercase tracking-wider">
                  New Records Created
                </span>
                <span className="text-3xl font-extrabold text-emerald-600">
                  {result.generatedCount}
                </span>
                <span className="text-xs text-slate-400 block mt-1">
                  Ready for payment collection
                </span>
              </div>

              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-xs font-semibold text-slate-500 block mb-1 uppercase tracking-wider">
                  Skipped Members
                </span>
                <span className="text-3xl font-extrabold text-amber-600">
                  {result.skippedCount}
                </span>
                <span className="text-xs text-slate-400 block mt-1">
                  Already billed or joined later
                </span>
              </div>

              <div className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-xs font-semibold text-slate-500 block mb-1 uppercase tracking-wider">
                  Failed Records
                </span>
                <span className="text-3xl font-extrabold text-slate-600">
                  {result.failedCount}
                </span>
                <span className="text-xs text-slate-400 block mt-1">
                  Zero database errors
                </span>
              </div>
            </div>

            {/* Skipped Details List */}
            {result.skippedDetails && result.skippedDetails.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-slate-500" />
                  <span>Skipped Member Audit Trail ({result.skippedDetails.length})</span>
                </h4>
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-200/60 text-xs text-slate-600">
                  {result.skippedDetails.map((detail, idx) => (
                    <div
                      key={idx}
                      className="py-2 flex items-center justify-between text-xs"
                    >
                      <span className="font-medium text-slate-800">
                        {detail.memberName}{' '}
                        <span className="text-slate-400 text-[11px]">
                          (ID #{detail.memberId})
                        </span>
                      </span>
                      <span className="font-mono text-[11px] bg-white px-2 py-0.5 rounded border border-slate-200 text-slate-600">
                        {detail.reason}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Post-Generation Navigation Actions */}
            <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setIsConfirmed(false);
                }}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Run Another Batch
              </button>
              <div className="flex items-center gap-2">
                <Link
                  to="/rent"
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Go to Dashboard
                </Link>
                <Link
                  to="/rent/records"
                  className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm transition-colors"
                >
                  <span>View Rent Records</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        ) : (
          /* Pre-Generation Configuration Form */
          <form onSubmit={handleGenerate} className="p-8 space-y-6">
            {errorMessage && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-3 text-xs text-rose-700">
                <AlertCircle className="w-5 h-5 flex-shrink-0 text-rose-600 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* PG Inventory & Financial Rules Summary */}
            <div className="bg-sky-50/60 border border-sky-200 rounded-xl p-5 text-xs text-sky-900 space-y-3">
              <div className="flex items-center gap-2 font-bold text-sm text-sky-950">
                <Building className="w-4 h-4 text-sky-600" />
                <span>StayNest PG Inventory & Rent Billing Rules</span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                StayNest operates one PG property in Bengaluru with 4 floors, 36 rooms, and 128 total beds (20 four-sharing rooms @ ₹7,500/month and 16 three-sharing rooms @ ₹8,000/month).
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-600">
                <li>
                  Rent is snapshot from each member's individual agreed monthly rent on their bed assignment.
                </li>
                <li>
                  Only <strong>ACTIVE</strong> members whose assignment covers the 1st day of the billing month are eligible.
                </li>
                <li>
                  <strong>Idempotent & Safe:</strong> If a member already has a rent bill for the selected period, it will not be duplicated.
                </li>
              </ul>
            </div>

            {/* Period Selection Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Billing Month <span className="text-rose-500">*</span>
                </label>
                <select
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-semibold cursor-pointer"
                >
                  {months.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label} ({m.value})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Billing Year <span className="text-rose-500">*</span>
                </label>
                <select
                  value={billingYear}
                  onChange={(e) => setBillingYear(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-semibold cursor-pointer"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Due Day of Month <span className="text-slate-400 font-normal">(1 - 28)</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="28"
                  value={dueDay}
                  onChange={(e) => setDueDay(Number(e.target.value))}
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-semibold"
                />
              </div>
            </div>

            {/* Selected Period Preview Banner */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 flex items-center justify-between">
              <div>
                <span className="text-slate-400 block font-medium">Target Billing Cycle:</span>
                <span className="text-base font-bold text-slate-900">
                  {formatBillingPeriod(billingMonth, billingYear)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 block font-medium">Due Date:</span>
                <span className="font-semibold text-slate-800">
                  {String(dueDay).padStart(2, '0')} {months.find((m) => m.value === billingMonth)?.label} {billingYear}
                </span>
              </div>
            </div>

            {/* Confirmation Checkbox */}
            <div className="pt-2">
              <label className="flex items-start gap-3 p-4 rounded-xl bg-amber-50/60 border border-amber-200 cursor-pointer hover:bg-amber-100/50 transition-colors">
                <input
                  type="checkbox"
                  checked={isConfirmed}
                  onChange={(e) => setIsConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer w-4 h-4"
                />
                <span className="text-xs text-amber-900 select-none">
                  I understand that this action triggers backend rent roll generation for{' '}
                  <strong>
                    {months.find((m) => m.value === billingMonth)?.label} {billingYear}
                  </strong>{' '}
                  in the StayNest database. Existing bills will be preserved without duplication.
                </span>
              </label>
            </div>

            {/* Form Actions */}
            <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
              <Link
                to="/rent/records"
                className="px-5 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting || !isConfirmed}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-sm transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing Batch Generation...</span>
                  </>
                ) : (
                  <>
                    <Receipt className="w-4 h-4" />
                    <span>Generate Rent Bills</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
