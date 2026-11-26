import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PaymentDto } from '../../types/payment.types';
import { PaymentStatusBadge } from './PaymentStatusBadge';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { paymentService } from '../../services/payment.service';
import {
  CreditCard,
  Download,
  Eye,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Calendar,
} from 'lucide-react';

interface PaymentsTableProps {
  payments: PaymentDto[];
  isLoading?: boolean;
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  onPageChange: (page: number) => void;
  onViewDetails: (payment: PaymentDto) => void;
  onInitiateReversal: (payment: PaymentDto) => void;
}

export const PaymentsTable: React.FC<PaymentsTableProps> = ({
  payments,
  isLoading = false,
  currentPage,
  totalPages,
  totalRecords,
  onPageChange,
  onViewDetails,
  onInitiateReversal,
}) => {
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const handleDownloadReceipt = async (paymentId: number) => {
    try {
      setDownloadingId(paymentId);
      await paymentService.downloadReceipt(paymentId);
    } catch {
      alert('Failed to download official receipt PDF. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm animate-pulse space-y-4">
        <div className="h-4 bg-slate-200 rounded w-1/4" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (payments.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 p-12 text-center shadow-sm">
        <div className="w-12 h-12 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-400 mb-3">
          <CreditCard className="w-6 h-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-800">
          No Payment Transactions Found
        </h3>
        <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
          No payments match the current filter criteria or search query. Try clearing filters or recording a new payment from the Rent Records page.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col justify-between">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3 px-4">Receipt / ID</th>
              <th className="py-3 px-4">Member</th>
              <th className="py-3 px-4">Room / Bed</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4">Method</th>
              <th className="py-3 px-4">Reference</th>
              <th className="py-3 px-4">Payment Date</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs">
            {payments.map((p) => {
              const paymentAmount = Number(p.amount);
              return (
                <tr
                  key={p.id}
                  className={`hover:bg-slate-50/70 transition-colors ${
                    p.isReversed ? 'bg-rose-50/20' : ''
                  }`}
                >
                  {/* Receipt / ID */}
                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-slate-900">
                      #{p.id}
                    </span>
                    {p.idempotencyKey && (
                      <div className="text-[10px] text-slate-400 font-mono truncate max-w-[90px]" title={p.idempotencyKey}>
                        idemp
                      </div>
                    )}
                  </td>

                  {/* Member */}
                  <td className="py-3.5 px-4">
                    {p.member ? (
                      <div>
                        <Link
                          to={`/members/${p.member.id}`}
                          className="font-medium text-sky-600 hover:text-sky-800 hover:underline"
                        >
                          {p.member.fullName}
                        </Link>
                        <div className="text-[11px] text-slate-500">
                          {p.member.phone}
                        </div>
                      </div>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  {/* Room / Bed */}
                  <td className="py-3.5 px-4 text-slate-600">
                    {p.rentRecord?.billingPeriod ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                        Bill {p.rentRecord.billingPeriod}
                      </span>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>

                  {/* Amount */}
                  <td className="py-3.5 px-4 text-right">
                    <span
                      className={`font-bold text-sm ${
                        p.isReversed
                          ? 'line-through text-slate-400'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatCurrency(paymentAmount)}
                    </span>
                  </td>

                  {/* Method */}
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-800">
                      {p.paymentMethod}
                    </span>
                  </td>

                  {/* Reference */}
                  <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                    {p.transactionReference || (
                      <span className="text-slate-400 font-sans">—</span>
                    )}
                  </td>

                  {/* Date */}
                  <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDate(p.paymentDate)}</span>
                    </div>
                  </td>

                  {/* Status */}
                  <td className="py-3.5 px-4 text-center">
                    <PaymentStatusBadge
                      isReversed={p.isReversed}
                      reversalReason={p.reversalReason}
                    />
                  </td>

                  {/* Actions */}
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5 justify-end">
                      {/* View Details */}
                      <button
                        onClick={() => onViewDetails(p)}
                        className="p-1.5 rounded-md text-slate-600 hover:text-sky-600 hover:bg-sky-50 transition-colors"
                        title="View Payment Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Download PDF Receipt */}
                      {!p.isReversed && (
                        <button
                          onClick={() => handleDownloadReceipt(p.id)}
                          disabled={downloadingId === p.id}
                          className="p-1.5 rounded-md text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 transition-colors disabled:opacity-50"
                          title="Download Official Receipt PDF"
                        >
                          {downloadingId === p.id ? (
                            <div className="w-4 h-4 border-2 border-slate-400 border-t-emerald-600 rounded-full animate-spin" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                        </button>
                      )}

                      {/* Reverse Payment (Only if not already reversed) */}
                      {!p.isReversed && (
                        <button
                          onClick={() => onInitiateReversal(p)}
                          className="p-1.5 rounded-md text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Reverse Payment (Owner Only)"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
        <div>
          Showing page <span className="font-semibold text-slate-900">{currentPage}</span> of{' '}
          <span className="font-semibold text-slate-900">{totalPages || 1}</span> ({totalRecords} total transactions)
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous</span>
          </button>
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 rounded-lg font-medium text-slate-700 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none transition-colors"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
