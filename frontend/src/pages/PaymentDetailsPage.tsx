import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { paymentService } from '../services/payment.service';
import { PaymentDto, ReversalResultDto } from '../types/payment.types';
import { PaymentStatusBadge } from '../components/payments/PaymentStatusBadge';
import { RentStatusBadge } from '../components/rent/RentStatusBadge';
import { ReversePaymentDialog } from '../components/payments/ReversePaymentDialog';
import { formatCurrency, formatDate } from '../utils/formatters';
import {
  CreditCard,
  Download,
  RotateCcw,
  User,
  ArrowLeft,
  Receipt,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

export const PaymentDetailsPage: React.FC = () => {
  const { paymentId } = useParams<{ paymentId: string }>();
  const navigate = useNavigate();

  const [payment, setPayment] = useState<PaymentDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isReverseOpen, setIsReverseOpen] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);

  const fetchPayment = async () => {
    if (!paymentId) return;
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await paymentService.getPaymentById(Number(paymentId));
      setPayment(res.data.payment);
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to load payment transaction details.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPayment();
  }, [paymentId]);

  const handleDownloadReceipt = async () => {
    if (!payment) return;
    try {
      setDownloading(true);
      await paymentService.downloadReceipt(payment.id);
    } catch {
      alert('Failed to download official receipt PDF. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handlePaymentReversed = (result: ReversalResultDto) => {
    setToastMessage(
      `Payment #${result.payment.id} reversed successfully! Rent balance restored to ${formatCurrency(
        result.reversal.remainingBalance
      )}.`
    );
    fetchPayment();
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-6 animate-pulse">
        <div className="h-4 bg-slate-200 rounded w-1/4" />
        <div className="h-28 bg-slate-200 rounded-xl" />
        <div className="h-40 bg-slate-100 rounded-xl" />
      </div>
    );
  }

  if (errorMessage || !payment) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-4">
        <Link
          to="/payments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-800"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Payments Center</span>
        </Link>
        <div className="p-8 bg-white rounded-xl border border-rose-200 text-center shadow-sm space-y-3">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">Payment Not Found</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            {errorMessage || 'The requested payment transaction could not be located in the database.'}
          </p>
          <button
            onClick={() => navigate('/payments')}
            className="px-4 py-2 text-xs font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-700"
          >
            Return to Payments List
          </button>
        </div>
      </div>
    );
  }

  const paymentAmount = Number(payment.amount);

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs text-emerald-800 shadow-sm animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span className="font-medium">{toastMessage}</span>
          </div>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* Breadcrumb Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/payments"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 hover:text-sky-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Payments Center</span>
        </Link>

        <div className="flex items-center gap-2">
          {!payment.isReversed && (
            <>
              <button
                onClick={handleDownloadReceipt}
                disabled={downloading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors disabled:opacity-50"
              >
                {downloading ? (
                  <div className="w-3.5 h-3.5 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>PDF Receipt</span>
              </button>

              <button
                onClick={() => setIsReverseOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reverse Payment</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Details Card */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Banner */}
        <div
          className={`p-6 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            payment.isReversed
              ? 'bg-rose-50/50 border-rose-100'
              : 'bg-slate-50 border-slate-100'
          }`}
        >
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-lg">
              <CreditCard className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">
                  Payment #{payment.id}
                </h1>
                <PaymentStatusBadge
                  isReversed={payment.isReversed}
                  reversalReason={payment.reversalReason}
                />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Processed on {formatDate(payment.paymentDate)} • Logged {formatDate(payment.createdAt)}
              </p>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
              Paid Amount
            </span>
            <div
              className={`text-2xl font-black mt-0.5 ${
                payment.isReversed ? 'line-through text-slate-400' : 'text-emerald-700'
              }`}
            >
              {formatCurrency(paymentAmount)}
            </div>
          </div>
        </div>

        {/* Reversal Banner */}
        {payment.isReversed && (
          <div className="p-4 bg-rose-50 border-b border-rose-100 text-xs text-rose-900 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-rose-950">
              <ShieldAlert className="w-4 h-4 text-rose-600" />
              <span>Transaction Reversed</span>
            </div>
            <p>
              <strong>Reason:</strong> {payment.reversalReason}
            </p>
            {payment.reversedAt && (
              <p className="text-rose-700">
                <strong>Reversed Timestamp:</strong> {formatDate(payment.reversedAt)}
              </p>
            )}
            {payment.reversedBy && (
              <p className="text-rose-700">
                <strong>Reversed By:</strong> {payment.reversedBy.name} ({payment.reversedBy.email})
              </p>
            )}
          </div>
        )}

        <div className="p-6 space-y-6">
          {/* Grid: Member & Payment Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Member Details */}
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="w-4 h-4 text-slate-400" />
                  <span>Member Information</span>
                </span>
                {payment.member && (
                  <Link
                    to={`/members/${payment.member.id}`}
                    className="text-xs font-semibold text-sky-600 hover:underline inline-flex items-center gap-0.5"
                  >
                    <span>View Profile</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>

              {payment.member ? (
                <div className="space-y-1.5 text-xs text-slate-700">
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

            {/* Payment Metadata */}
            <div className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-slate-400" />
                <span>Transaction Metadata</span>
              </span>

              <div className="space-y-2 text-xs text-slate-700">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Method:</span>
                  <span className="font-semibold px-2 py-0.5 rounded bg-white border border-slate-200">
                    {payment.paymentMethod}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Transaction Reference:</span>
                  <span className="font-mono text-slate-900 font-semibold">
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
                {payment.idempotencyKey && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Idempotency Key:</span>
                    <span className="font-mono text-[10px] text-slate-500 truncate max-w-[150px]">
                      {payment.idempotencyKey}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Associated Rent Record */}
          {payment.rentRecord && (
            <div className="p-5 rounded-xl border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                  <Receipt className="w-4 h-4 text-slate-400" />
                  <span>Associated Rent Bill (#{payment.rentRecord.id})</span>
                </span>
                <Link
                  to={`/rent/records/${payment.rentRecord.id}`}
                  className="text-xs font-semibold text-sky-600 hover:underline inline-flex items-center gap-0.5"
                >
                  <span>View Rent Bill Details</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Billing Period</span>
                  <div className="font-bold text-slate-900 mt-1">
                    {payment.rentRecord.billingPeriod}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Total Rent Due</span>
                  <div className="font-bold text-slate-900 mt-1">
                    {formatCurrency(payment.rentRecord.totalDue)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Total Paid on Bill</span>
                  <div className="font-bold text-emerald-700 mt-1">
                    {formatCurrency(payment.rentRecord.amountPaid)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-slate-50">
                  <span className="text-slate-500 text-[11px]">Bill Status</span>
                  <div className="mt-1">
                    <RentStatusBadge status={payment.rentRecord.status} />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Notes */}
          {payment.notes && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
              <span className="font-semibold text-slate-500 block mb-1">Notes:</span>
              <p className="whitespace-pre-wrap">{payment.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Reverse Payment Dialog */}
      <ReversePaymentDialog
        isOpen={isReverseOpen}
        onClose={() => setIsReverseOpen(false)}
        payment={payment}
        onPaymentReversed={handlePaymentReversed}
      />
    </div>
  );
};
