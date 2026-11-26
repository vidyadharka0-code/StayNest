import React, { useState } from 'react';
import { PaymentDto, ReversalResultDto } from '../../types/payment.types';
import { paymentService } from '../../services/payment.service';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  X,
  AlertTriangle,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';

interface ReversePaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  payment: PaymentDto | null;
  onPaymentReversed: (result: ReversalResultDto) => void;
}

export const ReversePaymentDialog: React.FC<ReversePaymentDialogProps> = ({
  isOpen,
  onClose,
  payment,
  onPaymentReversed,
}) => {
  const [reason, setReason] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [confirmed, setConfirmed] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !payment) return null;

  const paymentAmount = Number(payment.amount);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedReason = reason.trim();
    if (trimmedReason.length < 3) {
      setErrorMessage('Reversal reason is mandatory and must be at least 3 characters.');
      return;
    }

    if (trimmedReason.length > 255) {
      setErrorMessage('Reversal reason cannot exceed 255 characters.');
      return;
    }

    if (!confirmed) {
      setErrorMessage('Please confirm that you understand this action is permanent.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await paymentService.reversePayment(payment.id, {
        reason: trimmedReason,
        notes: notes.trim() || undefined,
      });

      onPaymentReversed(res.data);
      onClose();
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to reverse payment. Please verify transaction state and try again.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 border-b border-rose-100 flex items-center justify-between bg-rose-50/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-rose-950">
                Reverse Payment Transaction
              </h2>
              <p className="text-xs text-rose-700">
                Authorized Owner Financial Operation
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Error Message */}
          {errorMessage && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Original Transaction Summary */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <span className="font-semibold text-slate-500 uppercase tracking-wider text-[11px] block">
              Original Transaction Details
            </span>
            <div className="grid grid-cols-2 gap-2 text-slate-700">
              <div>
                <span className="text-slate-400">Payment ID:</span>{' '}
                <span className="font-bold text-slate-900">#{payment.id}</span>
              </div>
              <div>
                <span className="text-slate-400">Date:</span>{' '}
                <span className="font-medium text-slate-900">{formatDate(payment.paymentDate)}</span>
              </div>
              <div>
                <span className="text-slate-400">Member:</span>{' '}
                <span className="font-bold text-slate-900">{payment.member?.fullName || '—'}</span>
              </div>
              <div>
                <span className="text-slate-400">Method:</span>{' '}
                <span className="font-semibold text-slate-900">{payment.paymentMethod}</span>
              </div>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
              <span className="text-slate-600 font-medium">Original Paid Amount:</span>
              <span className="text-base font-extrabold text-rose-700">
                {formatCurrency(paymentAmount)}
              </span>
            </div>
          </div>

          {/* High-Risk Financial Impact Warning */}
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
            <div className="flex items-center gap-1.5 font-bold text-amber-950">
              <ShieldAlert className="w-4 h-4 text-amber-700 flex-shrink-0" />
              <span>Financial Balance Impact Warning</span>
            </div>
            <ul className="list-disc pl-5 space-y-1 text-[11px] text-amber-800">
              <li>
                Restores tenant's outstanding rent balance by{' '}
                <strong>+{formatCurrency(paymentAmount)}</strong>.
              </li>
              <li>
                May revert the bill status back to <strong>PARTIALLY_PAID</strong>,{' '}
                <strong>PENDING</strong>, or <strong>OVERDUE</strong>.
              </li>
              <li>
                This transaction remains permanently audited in MySQL with your user ID and timestamp.
              </li>
              <li>
                This operation <strong>cannot be undone</strong>.
              </li>
            </ul>
          </div>

          {/* Mandatory Reversal Reason */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1">
              Reversal Reason <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Bounced cheque, duplicate payment entry, incorrect tenant account credited..."
              className="w-full p-2.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-transparent"
              maxLength={255}
            />
            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
              <span>Minimum 3 characters required for financial audit</span>
              <span>{reason.length} / 255</span>
            </div>
          </div>

          {/* Optional Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional audit or bank reference note"
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
              maxLength={500}
            />
          </div>

          {/* Explicit Confirmation Checkbox */}
          <div className="p-3 rounded-lg border border-slate-200 bg-slate-50">
            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="mt-0.5 rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span className="text-xs text-slate-700 font-medium">
                I confirm that I am an authorized property owner and understand that reversing this payment permanently restores the tenant's outstanding debt.
              </span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || reason.trim().length < 3 || !confirmed}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Reversing Transaction...</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Confirm Payment Reversal</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
