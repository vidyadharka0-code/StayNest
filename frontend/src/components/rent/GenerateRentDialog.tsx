import React, { useState } from 'react';
import { rentService } from '../../services/rent.service';
import { GenerateRentResult } from '../../types/rent.types';
import { formatBillingPeriod } from '../../utils/formatters';
import {
  X,
  Receipt,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  Info,
} from 'lucide-react';

interface GenerateRentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: GenerateRentResult) => void;
}

export const GenerateRentDialog: React.FC<GenerateRentDialogProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  if (!isOpen) return null;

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
      onSuccess(res.data);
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

  const handleClose = () => {
    setResult(null);
    setIsConfirmed(false);
    setErrorMessage(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Generate Monthly Rent</h3>
              <p className="text-xs text-slate-400">
                Single-Property Batch Rent Billing (Bengaluru)
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* If Results are Available, show Summary Screen */}
        {result ? (
          <div className="p-6 space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-2" />
              <h4 className="font-bold text-slate-900 text-base">
                Rent Generation Completed!
              </h4>
              <p className="text-xs text-slate-600 mt-1">
                Batch processing finished for period{' '}
                <strong>{formatBillingPeriod(result.billingMonth, result.billingYear)}</strong>
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-500 block">Generated</span>
                <span className="text-xl font-bold text-emerald-700">
                  {result.generatedCount}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-500 block">Skipped</span>
                <span className="text-xl font-bold text-amber-700">
                  {result.skippedCount}
                </span>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-500 block">Failed</span>
                <span className="text-xl font-bold text-slate-700">
                  {result.failedCount}
                </span>
              </div>
            </div>

            {result.skippedDetails && result.skippedDetails.length > 0 && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 max-h-40 overflow-y-auto text-xs">
                <div className="font-semibold text-slate-700 mb-1.5 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-slate-500" />
                  <span>Skipped Details ({result.skippedDetails.length})</span>
                </div>
                <ul className="space-y-1 text-slate-600 divide-y divide-slate-100">
                  {result.skippedDetails.map((detail, idx) => (
                    <li key={idx} className="pt-1 flex items-center justify-between text-[11px]">
                      <span className="font-medium text-slate-800">{detail.memberName}</span>
                      <span className="text-slate-500 font-mono text-[10px] bg-white px-1.5 py-0.5 rounded border border-slate-200">
                        {detail.reason}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={handleClose}
                className="px-5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* Generation Form */
          <form onSubmit={handleGenerate} className="p-6 space-y-4">
            {errorMessage && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Inventory Safeguard Notice */}
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-3.5 text-xs text-sky-800 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-sky-600 flex-shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block mb-0.5">StayNest Billing Policy:</span>
                <span>
                  Rent will be billed to all active members whose bed assignment covers the 1st of the month.
                  Rent is snapshot from their agreed monthly rent (₹7,500 for 4-sharing, ₹8,000 for 3-sharing).
                  Existing bills for this period will automatically be skipped.
                </span>
              </div>
            </div>

            {/* Month & Year Selectors */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Billing Month <span className="text-rose-500">*</span>
                </label>
                <select
                  value={billingMonth}
                  onChange={(e) => setBillingMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-medium cursor-pointer"
                >
                  {months.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Billing Year <span className="text-rose-500">*</span>
                </label>
                <select
                  value={billingYear}
                  onChange={(e) => setBillingYear(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-medium cursor-pointer"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Due Day */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Payment Due Day of Month <span className="text-slate-400 font-normal">(1 - 28)</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max="28"
                  value={dueDay}
                  onChange={(e) => setDueDay(Number(e.target.value))}
                  required
                  className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-semibold"
                />
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Bills will be due on the {dueDay}th of {months.find((m) => m.value === billingMonth)?.label} {billingYear}.
              </p>
            </div>

            {/* Confirmation Checkbox */}
            <div className="pt-2">
              <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100/60 transition-colors">
                <input
                  type="checkbox"
                  checked={isConfirmed}
                  onChange={(e) => setIsConfirmed(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-sky-600 focus:ring-sky-500 cursor-pointer"
                />
                <span className="text-xs text-slate-700 select-none">
                  I confirm generating monthly rent for{' '}
                  <strong className="text-slate-900">
                    {months.find((m) => m.value === billingMonth)?.label} {billingYear}
                  </strong>
                  . This action creates rent records in the MySQL database.
                </span>
              </label>
            </div>

            {/* Action Buttons */}
            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !isConfirmed}
                className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Generating Bills...</span>
                  </>
                ) : (
                  <>
                    <Receipt className="w-3.5 h-3.5" />
                    <span>Generate Rent</span>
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
