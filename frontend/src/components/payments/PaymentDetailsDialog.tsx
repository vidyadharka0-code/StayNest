import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PaymentDto } from '../../types/payment.types';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { RentStatusBadge } from '../rent/RentStatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { paymentService } from '../../services/payment.service';
import {
  X,
  CreditCard,
  Download,
  RotateCcw,
  User,
  Receipt,
  AlertTriangle,
  ExternalLink,
} from 'lucide-react';

interface PaymentDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  payment: PaymentDto | null;
  onInitiateReversal?: (payment: PaymentDto) => void;
}

export const PaymentDetailsDialog: React.FC<PaymentDetailsDialogProps> = ({
  isOpen,
  onClose,
  payment,
  onInitiateReversal,
}) => {
  const [downloading, setDownloading] = useState(false);

  if (!isOpen || !payment) return null;

  const handleDownloadReceipt = async () => {
    try {
      setDownloading(true);
      await paymentService.downloadReceipt(payment.id);
    } catch {
      alert('Failed to download official PDF receipt. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const paymentAmount = Number(payment.amount);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Payment Transaction #{payment.id}
              </h2>
              <p className="text-xs text-slate-500">
                Logged on {formatDate(payment.paymentDate)}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Top Banner: Amount & Status */}
          <div
            className={`p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              payment.isReversed
                ? 'bg-rose-50/40 border-rose-200'
                : 'bg-emerald-50/30 border-emerald-200'
            }`}
          >
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Payment Amount
              </span>
              <div
                className={`text-3xl font-extrabold tracking-tight mt-0.5 ${
                  payment.isReversed
                    ? 'line-through text-slate-400'
                    : 'text-emerald-700'
                }`}
              >
                {formatCurrency(paymentAmount)}
              </div>
            </div>
            <div>
              <PaymentStatusBadge
                isReversed={payment.isReversed}
                reversalReason={payment.reversalReason}
              />
            </div>
          </div>

          {/* Reversal Audit Notice (If reversed) */}
          {payment.isReversed && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Reversed Financial Transaction</span>
              </div>
              <p>
                <strong>Reason:</strong> {payment.reversalReason || 'No reason provided'}
              </p>
              {payment.reversedAt && (
                <p className="text-rose-700">
                  <strong>Reversed On:</strong> {formatDate(payment.reversedAt)}
                </p>
              )}
              {payment.reversedBy && (
                <p className="text-rose-700">
                  <strong>Reversed By:</strong> {payment.reversedBy.name} ({payment.reversedBy.email})
                </p>
              )}
            </div>
          )}

          {/* Grid: Member & Payment Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Member Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  <span>Member Information</span>
                </span>
                {payment.member && (
                  <Link
                    to={`/members/${payment.member.id}`}
                    className="text-[11px] text-sky-600 hover:underline inline-flex items-center gap-0.5"
                  >
                    <span>Profile</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>
              {payment.member ? (
                <div className="text-xs space-y-1 text-slate-700">
                  <div className="font-bold text-sm text-slate-900">
                    {payment.member.fullName}
                  </div>
                  <div>Phone: {payment.member.phone}</div>
                  {payment.member.email && <div>Email: {payment.member.email}</div>}
                  {payment.member.idProofNumberMasked && (
                    <div className="font-mono text-slate-500 text-[11px]">
                      ID Proof: {payment.member.idProofNumberMasked}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">Member details unavailable</p>
              )}
            </div>

            {/* Payment Metadata Card */}
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <CreditCard className="w-3.5 h-3.5" />
                <span>Transaction Metadata</span>
              </span>
              <div className="text-xs space-y-1.5 text-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Method:</span>
                  <span className="font-semibold px-2 py-0.5 rounded bg-white border border-slate-200">
                    {payment.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Reference:</span>
                  <span className="font-mono text-slate-900">
                    {payment.transactionReference || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Payment Date:</span>
                  <span className="text-slate-900 font-medium">
                    {formatDate(payment.paymentDate)}
                  </span>
                </div>
                {payment.recordedBy && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Recorded By:</span>
                    <span className="text-slate-700">{payment.recordedBy.name}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Linked Rent Record */}
          {payment.rentRecord && (
            <div className="p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Associated Rent Bill (#{payment.rentRecord.id})</span>
                </span>
                <Link
                  to={`/rent/records/${payment.rentRecord.id}`}
                  className="text-[11px] text-sky-600 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>View Bill</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Period</span>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {payment.rentRecord.billingPeriod}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Total Due</span>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {formatCurrency(payment.rentRecord.totalDue)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Amount Paid</span>
                  <div className="font-bold text-emerald-700 mt-0.5">
                    {formatCurrency(payment.rentRecord.amountPaid)}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Bill Status</span>
                  <div className="mt-0.5">
                    <RentStatusBadge status={payment.rentRecord.status} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notes if any */}
          {payment.notes && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <span className="font-semibold text-slate-500 block mb-1">Payment Notes:</span>
              <p className="whitespace-pre-wrap">{payment.notes}</p>
            </div>
          )}
        </div>

        {/* Modal Actions Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <div>
            {!payment.isReversed && onInitiateReversal && (
              <button
                onClick={() => {
                  onClose();
                  onInitiateReversal(payment);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reverse Payment</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {!payment.isReversed && (
              <button
                onClick={handleDownloadReceipt}
                disabled={downloading}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors disabled:opacity-50"
              >
                {downloading ? (
                  <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>Download Receipt PDF</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
