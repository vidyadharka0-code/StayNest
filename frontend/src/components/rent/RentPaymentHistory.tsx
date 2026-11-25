import React, { useState } from 'react';
import { PaymentDto } from '../../types/payment.types';
import { paymentService } from '../../services/payment.service';
import { formatCurrency, formatDate } from '../../utils/formatters';
import {
  FileText,
  Download,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  CreditCard,
} from 'lucide-react';

interface RentPaymentHistoryProps {
  payments: PaymentDto[];
  isLoading?: boolean;
}

export const RentPaymentHistory: React.FC<RentPaymentHistoryProps> = ({
  payments,
  isLoading = false,
}) => {
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const handleDownloadReceipt = async (paymentId: number) => {
    try {
      setDownloadingId(paymentId);
      await paymentService.downloadReceipt(paymentId);
    } catch {
      alert('Failed to download receipt PDF. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 animate-pulse space-y-3">
        <div className="h-4 bg-slate-200 rounded w-1/4 mb-4" />
        <div className="h-10 bg-slate-100 rounded w-full" />
        <div className="h-10 bg-slate-100 rounded w-full" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
          <FileText className="w-4 h-4 text-sky-600" />
          <span>Payment History ({payments.length})</span>
        </h3>
        <span className="text-xs text-slate-500">
          Reversals remain permanently audited
        </span>
      </div>

      {payments.length === 0 ? (
        <div className="p-8 text-center">
          <div className="w-10 h-10 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-400 mb-2">
            <CreditCard className="w-5 h-5" />
          </div>
          <h4 className="text-sm font-semibold text-slate-800">No Payments Recorded Yet</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            No payment transactions have been logged for this rent bill. Click "Record Payment" to log offline UPI, Cash, or Bank Transfer collections.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-3 px-4">Payment ID / Date</th>
                <th className="py-3 px-4 text-right">Amount</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Transaction Ref</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {payments.map((p) => (
                <tr
                  key={p.id}
                  className={`hover:bg-slate-50/60 transition-colors ${
                    p.isReversed ? 'bg-rose-50/20' : ''
                  }`}
                >
                  {/* ID & Date */}
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">
                      Payment #{p.id}
                    </div>
                    <div className="text-slate-500 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3 h-3 text-slate-400" />
                      <span>{formatDate(p.paymentDate)}</span>
                    </div>
                  </td>

                  {/* Amount */}
                  <td className="py-3 px-4 text-right font-bold text-sm">
                    <span className={p.isReversed ? 'line-through text-slate-400' : 'text-emerald-700'}>
                      {formatCurrency(p.amount)}
                    </span>
                  </td>

                  {/* Method */}
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                      {p.paymentMethod}
                    </span>
                  </td>

                  {/* Ref */}
                  <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                    {p.transactionReference || <span className="text-slate-400 font-sans">—</span>}
                  </td>

                  {/* Status */}
                  <td className="py-3 px-4 text-center">
                    {p.isReversed ? (
                      <div className="inline-flex flex-col items-center">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                          <AlertTriangle className="w-3 h-3" />
                          REVERSED
                        </span>
                        {p.reversalReason && (
                          <span
                            className="text-[10px] text-rose-600 mt-0.5 max-w-[120px] truncate"
                            title={`Reason: ${p.reversalReason}`}
                          >
                            {p.reversalReason}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        COMPLETED
                      </span>
                    )}
                  </td>

                  {/* Receipt Download Action */}
                  <td className="py-3 px-4 text-right">
                    {!p.isReversed && (
                      <button
                        onClick={() => handleDownloadReceipt(p.id)}
                        disabled={downloadingId === p.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        title="Download PDF Receipt"
                      >
                        {downloadingId === p.id ? (
                          <div className="w-3 h-3 border-2 border-slate-400 border-t-slate-700 rounded-full animate-spin" />
                        ) : (
                          <Download className="w-3 h-3 text-slate-600" />
                        )}
                        <span>PDF</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
