import React, { useEffect, useState } from "react";
import { memberPortalService } from "../../services/memberPortal.service";
import { MemberPaymentDto } from "../../types/memberPortal.types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { ErrorState } from "../../components/common/ErrorState";
import { EmptyState } from "../../components/common/EmptyState";
import { PaymentStatusBadge } from "../../components/payments/PaymentStatusBadge";
import {
  CreditCard,
  Download,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";

export const MemberPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<MemberPaymentDto[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = async (page = 1) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await memberPortalService.getPayments({
        page,
        limit: pagination.limit,
      });
      setPayments(res.data.records);
      setPagination(res.data.pagination);
    } catch (err: any) {
      setError(err.message || "Failed to load payment history");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments(1);
  }, []);

  const handleDownloadReceipt = async (paymentId: number) => {
    try {
      setDownloadingId(paymentId);
      const { blob, filename } = await memberPortalService.downloadReceiptPdf(paymentId);

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || "Could not download receipt PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payment History & Receipts</h1>
          <p className="text-sm text-slate-500 mt-1">
            Review past rent payments and download official tax receipts.
          </p>
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <LoadingSpinner size="lg" message="Loading payment transactions..." />
        </div>
      ) : error ? (
        <ErrorState
          title="Could Not Load Payments"
          message={error}
          onRetry={() => fetchPayments(pagination.page)}
        />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No Payment Records Found"
          description="No payment transactions have been recorded for your account yet."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Billing Month</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 text-slate-900 font-medium">{p.paymentDate}</td>
                    <td className="py-3 px-4 font-semibold text-slate-700">{p.billingPeriod}</td>
                    <td className="py-3 px-4 font-bold text-emerald-600">
                      ₹{p.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-slate-500">
                      {p.transactionReference || "Direct Receipt"}
                    </td>
                    <td className="py-3 px-4">
                      <PaymentStatusBadge
                        isReversed={p.isReversed}
                        reversalReason={p.reversalReason}
                      />
                    </td>
                    <td className="py-3 px-4 text-right">
                      {p.hasReceipt ? (
                        <button
                          onClick={() => handleDownloadReceipt(p.id)}
                          disabled={downloadingId === p.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-600 hover:text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg border border-sky-200 transition-colors disabled:opacity-50"
                        >
                          {downloadingId === p.id ? (
                            <>
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Downloading...</span>
                            </>
                          ) : (
                            <>
                              <Download className="w-3.5 h-3.5" />
                              <span>Receipt PDF</span>
                            </>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">Unavailable</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View (width < 768px) */}
          <div className="md:hidden divide-y divide-slate-100">
            {payments.map((p) => (
              <div key={p.id} className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-900 block">{p.paymentDate}</span>
                    <span className="text-xs text-slate-500">For {p.billingPeriod}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-bold text-emerald-600 block">
                      ₹{p.amount.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {p.paymentMethod}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <PaymentStatusBadge
                    isReversed={p.isReversed}
                    reversalReason={p.reversalReason}
                  />

                  {p.hasReceipt && (
                    <button
                      onClick={() => handleDownloadReceipt(p.id)}
                      disabled={downloadingId === p.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-sky-600 bg-sky-50 rounded border border-sky-200"
                    >
                      {downloadingId === p.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Download className="w-3.5 h-3.5" />
                      )}
                      <span>Receipt</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Footer */}
          {pagination.totalPages > 1 && (
            <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchPayments(pagination.page - 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Previous</span>
              </button>

              <span>
                Page {pagination.page} of {pagination.totalPages}
              </span>

              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => fetchPayments(pagination.page + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
