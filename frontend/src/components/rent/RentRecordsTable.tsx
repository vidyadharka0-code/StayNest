import React from 'react';
import { Link } from 'react-router-dom';
import { RentRecordDto } from '../../types/rent.types';
import { RentStatusBadge } from './RentStatusBadge';
import { formatCurrency, formatDate, formatBillingPeriod } from '../../utils/formatters';
import {
  CreditCard,
  Eye,
  ChevronLeft,
  ChevronRight,
  Bed,
  Phone,
  Calendar,
  AlertCircle,
} from 'lucide-react';

interface RentRecordsTableProps {
  records: RentRecordDto[];
  isLoading: boolean;
  currentPage: number;
  totalPages: number;
  totalRecords: number;
  onPageChange: (page: number) => void;
  onRecordPayment: (record: RentRecordDto) => void;
}

export const RentRecordsTable: React.FC<RentRecordsTableProps> = ({
  records,
  isLoading,
  currentPage,
  totalPages,
  totalRecords,
  onPageChange,
  onRecordPayment,
}) => {
  if (isLoading) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center animate-pulse">
        <div className="h-6 bg-slate-200 rounded w-1/4 mx-auto mb-4" />
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-12 bg-slate-100 rounded w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (records.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-12 text-center">
        <div className="w-12 h-12 rounded-full bg-slate-100 mx-auto flex items-center justify-center text-slate-400 mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h4 className="text-base font-semibold text-slate-800 mb-1">
          No Rent Records Found
        </h4>
        <p className="text-sm text-slate-500 max-w-sm mx-auto">
          No rent records match your selected filter criteria. Try adjusting the search term, month, or status.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
      {/* Desktop / Tablet Table View */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-4">Member</th>
              <th className="py-3.5 px-4">Room & Bed</th>
              <th className="py-3.5 px-4">Billing Month</th>
              <th className="py-3.5 px-4 text-right">Total Due</th>
              <th className="py-3.5 px-4 text-right">Paid</th>
              <th className="py-3.5 px-4 text-right">Balance</th>
              <th className="py-3.5 px-4">Due Date</th>
              <th className="py-3.5 px-4 text-center">Status</th>
              <th className="py-3.5 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {records.map((record) => {
              const balance = Math.max(0, record.totalDue - record.amountPaid);
              const room = record.bedAssignment?.bed?.room;
              const bed = record.bedAssignment?.bed;

              return (
                <tr
                  key={record.id}
                  className="hover:bg-slate-50/60 transition-colors group"
                >
                  {/* Member Name & Phone */}
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <Link
                        to={`/members/${record.memberId}`}
                        className="hover:text-sky-600 transition-colors"
                      >
                        {record.member?.fullName || `Member #${record.memberId}`}
                      </Link>
                    </div>
                    {record.member?.phone && (
                      <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3" />
                        <span>{record.member.phone}</span>
                      </div>
                    )}
                  </td>

                  {/* Room & Bed */}
                  <td className="py-3 px-4">
                    {room && bed ? (
                      <div className="text-xs text-slate-700">
                        <div className="font-medium flex items-center gap-1">
                          <Bed className="w-3.5 h-3.5 text-slate-400" />
                          <span>Room {room.roomNumber}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono">
                          Bed {bed.bedCode}
                        </span>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Unassigned</span>
                    )}
                  </td>

                  {/* Billing Period */}
                  <td className="py-3 px-4 font-medium text-slate-700">
                    {formatBillingPeriod(record.billingPeriod)}
                  </td>

                  {/* Total Due */}
                  <td className="py-3 px-4 text-right font-semibold text-slate-900">
                    {formatCurrency(record.totalDue)}
                  </td>

                  {/* Amount Paid */}
                  <td className="py-3 px-4 text-right text-emerald-700 font-medium">
                    {formatCurrency(record.amountPaid)}
                  </td>

                  {/* Outstanding Balance */}
                  <td className="py-3 px-4 text-right">
                    <span
                      className={`font-bold ${
                        balance > 0 ? 'text-rose-700' : 'text-slate-500'
                      }`}
                    >
                      {formatCurrency(balance)}
                    </span>
                  </td>

                  {/* Due Date */}
                  <td className="py-3 px-4 text-xs text-slate-600">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{formatDate(record.dueDate)}</span>
                    </div>
                  </td>

                  {/* Status Badge */}
                  <td className="py-3 px-4 text-center">
                    <RentStatusBadge status={record.status} />
                  </td>

                  {/* Actions */}
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {balance > 0 && record.status !== 'PAID' && (
                        <button
                          onClick={() => onRecordPayment(record)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-md transition-colors shadow-sm"
                          title="Record payment for this bill"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay</span>
                        </button>
                      )}
                      <Link
                        to={`/rent/records/${record.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                        title="View rent details and history"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Details</span>
                      </Link>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="bg-slate-50 px-4 py-3 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
        <div>
          Showing page <span className="font-semibold text-slate-800">{currentPage}</span> of{' '}
          <span className="font-semibold text-slate-800">{Math.max(1, totalPages)}</span> (
          <span className="font-semibold text-slate-800">{totalRecords}</span> total bills)
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-2 font-medium text-slate-700">
            {currentPage} / {Math.max(1, totalPages)}
          </span>
          <button
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            aria-label="Next page"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
