import React, { useState, useEffect } from 'react';
import { RentRecordDto } from '../../types/rent.types';
import { PaymentMethod, PaymentDto } from '../../types/payment.types';
import { paymentService } from '../../services/payment.service';
import { formatCurrency, formatBillingPeriod } from '../../utils/formatters';
import {
  X,
  CreditCard,
  AlertCircle,
  Lock,
} from 'lucide-react';

interface RecordPaymentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  rentRecord: RentRecordDto | null;
  onPaymentRecorded: (payment: PaymentDto) => void;
}

export const RecordPaymentDialog: React.FC<RecordPaymentDialogProps> = ({
  isOpen,
  onClose,
  rentRecord,
  onPaymentRecorded,
}) => {
  if (!isOpen || !rentRecord) return null;

  const totalDue = rentRecord.totalDue;
  const amountPaid = rentRecord.amountPaid;
  const outstandingBalance = Math.max(0, totalDue - amountPaid);

  const [amount, setAmount] = useState<string>(String(outstandingBalance));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [transactionReference, setTransactionReference] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync initial amount when rentRecord changes
  useEffect(() => {
    setAmount(String(outstandingBalance));
    setErrorMessage(null);
  }, [rentRecord, outstandingBalance]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const numericAmount = parseFloat(amount);

    if (isNaN(numericAmount) || numericAmount <= 0) {
      setErrorMessage('Payment amount must be greater than zero.');
      return;
    }

    if (numericAmount > outstandingBalance) {
      setErrorMessage(
        `Payment amount (₹${numericAmount}) cannot exceed the outstanding balance (₹${outstandingBalance}).`
      );
      return;
    }

    try {
      setIsSubmitting(true);

      // Generate a client-side idempotency key to prevent accidental duplicate submissions
      const idempotencyKey = `pay-${rentRecord.id}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

      const res = await paymentService.recordPayment(
        {
          rentRecordId: rentRecord.id,
          amount: numericAmount,
          paymentMethod,
          transactionReference: transactionReference.trim() || undefined,
          paymentDate: paymentDate || undefined,
          notes: notes.trim() || undefined,
        },
        idempotencyKey
      );

      onPaymentRecorded(res.data);
      onClose();
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to record payment. Please check payment details and retry.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePayFull = () => {
    setAmount(String(outstandingBalance));
    setErrorMessage(null);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/20 text-sky-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base">Record Rent Payment</h3>
              <p className="text-xs text-slate-400">
                Bill #{rentRecord.id} · {formatBillingPeriod(rentRecord.billingPeriod)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Member & Bill Summary Card */}
        <div className="bg-slate-50 px-6 py-3.5 border-b border-slate-200 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-slate-400 block font-medium">Member</span>
              <span className="font-semibold text-slate-800 text-sm">
                {rentRecord.member?.fullName || `Member #${rentRecord.memberId}`}
              </span>
              <span className="text-slate-500 block">
                {rentRecord.bedAssignment?.bed?.room
                  ? `Room ${rentRecord.bedAssignment.bed.room.roomNumber} · Bed ${rentRecord.bedAssignment.bed.bedCode}`
                  : 'Unassigned'}
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-400 block font-medium">Outstanding Balance</span>
              <span className="font-bold text-rose-600 text-base">
                {formatCurrency(outstandingBalance)}
              </span>
              <span className="text-slate-500 block text-[11px]">
                Paid: {formatCurrency(amountPaid)} / Due: {formatCurrency(totalDue)}
              </span>
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Payment Amount */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Payment Amount (₹) <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handlePayFull}
                className="text-[11px] font-semibold text-sky-600 hover:text-sky-800"
              >
                Pay Full (₹{outstandingBalance})
              </button>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-semibold">
                ₹
              </span>
              <input
                type="number"
                step="any"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Enter payment amount"
                required
                className="w-full pl-8 pr-4 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-900 font-semibold"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Payment Method <span className="text-rose-500">*</span>
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-medium cursor-pointer"
            >
              <option value="UPI">UPI (Google Pay, PhonePe, Paytm)</option>
              <option value="CASH">Cash</option>
              <option value="BANK_TRANSFER">Bank Transfer (NEFT / IMPS / RTGS)</option>
              <option value="CARD">Debit / Credit Card</option>
              <option value="CHEQUE">Cheque</option>
              <option value="OTHER">Other</option>
            </select>
          </div>

          {/* Transaction Reference */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Transaction Reference / UTR
              {paymentMethod !== 'CASH' && (
                <span className="text-slate-400 font-normal ml-1">
                  (Recommended for {paymentMethod})
                </span>
              )}
            </label>
            <input
              type="text"
              value={transactionReference}
              onChange={(e) => setTransactionReference(e.target.value)}
              placeholder="e.g. UPI Ref / Cheque No / Bank UTR"
              maxLength={100}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
          </div>

          {/* Payment Date */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Payment Date <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-medium"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any operational remarks"
              maxLength={500}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || outstandingBalance <= 0}
              className="inline-flex items-center gap-1.5 px-5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg shadow-sm transition-colors"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Recording...</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Confirm Payment</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
