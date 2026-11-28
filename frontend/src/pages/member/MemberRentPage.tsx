import React, { useEffect, useState } from "react";
import { memberPortalService } from "../../services/memberPortal.service";
import { MemberRentRecordDto } from "../../types/memberPortal.types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { ErrorState } from "../../components/common/ErrorState";
import { EmptyState } from "../../components/common/EmptyState";
import { RentStatusBadge } from "../../components/rent/RentStatusBadge";
import {
  Receipt,
  Filter,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export const MemberRentPage: React.FC = () => {
  const [records, setRecords] = useState<MemberRentRecordDto[]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [monthFilter, setMonthFilter] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecords = async (page = 1) => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await memberPortalService.getRentRecords({
        billingMonth: monthFilter || undefined,
        status: statusFilter || undefined,
        page,
        limit: pagination.limit,
      });
      setRecords(res.data.records);
      setPagination(res.data.pagination);
    } catch (err: any) {
      setError(err.message || "Failed to load rent records");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords(1);
  }, [statusFilter, monthFilter]);

  const latestRecord = records[0];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Rent Ledger & Invoices</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track your monthly rent charges, payments, and outstanding balances.
          </p>
        </div>

        {latestRecord && (
          <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
            <div>
              <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                Current Due ({latestRecord.billingPeriod})
              </span>
              <span className="text-lg font-bold text-slate-900">
                ₹{latestRecord.outstandingBalance.toLocaleString("en-IN")}
              </span>
            </div>
            <RentStatusBadge status={latestRecord.status as any} />
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <Filter className="w-4 h-4 text-slate-400" />
            <span>Filters:</span>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500"
          >
            <option value="">All Payment Statuses</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="PARTIALLY_PAID">Partially Paid</option>
            <option value="OVERDUE">Overdue</option>
          </select>

          <input
            type="text"
            placeholder="Month (YYYY-MM)"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value.trim())}
            className="text-xs bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 w-36"
          />

          {(statusFilter || monthFilter) && (
            <button
              onClick={() => {
                setStatusFilter("");
                setMonthFilter("");
              }}
              className="text-xs text-sky-600 hover:text-sky-700 font-medium underline"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing {records.length} of {pagination.total} records
        </div>
      </div>

      {/* Data Section */}
      {isLoading ? (
        <div className="min-h-[40vh] flex items-center justify-center">
          <LoadingSpinner size="lg" message="Loading rent ledger..." />
        </div>
      ) : error ? (
        <ErrorState
          title="Could Not Load Rent Records"
          message={error}
          onRetry={() => fetchRecords(pagination.page)}
        />
      ) : records.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No Rent Records Found"
          description="You have no rent billing records matching the selected criteria."
        />
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Billing Month</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Base Rent</th>
                  <th className="py-3 px-4">Penalty / Discount</th>
                  <th className="py-3 px-4">Total Due</th>
                  <th className="py-3 px-4">Paid</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                {records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4 font-semibold text-slate-900">{r.billingPeriod}</td>
                    <td className="py-3 px-4 text-xs text-slate-500">{r.dueDate}</td>
                    <td className="py-3 px-4">₹{r.baseRent.toLocaleString("en-IN")}</td>
                    <td className="py-3 px-4 text-xs">
                      {r.penaltyAmount > 0 && (
                        <span className="text-rose-600 block">+₹{r.penaltyAmount} penalty</span>
                      )}
                      {r.discountAmount > 0 && (
                        <span className="text-emerald-600 block">-₹{r.discountAmount} discount</span>
                      )}
                      {r.penaltyAmount === 0 && r.discountAmount === 0 && (
                        <span className="text-slate-400">None</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-900">
                      ₹{r.totalDue.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 text-emerald-600 font-semibold">
                      ₹{r.amountPaid.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-4 font-bold">
                      {r.outstandingBalance > 0 ? (
                        <span className="text-rose-600">
                          ₹{r.outstandingBalance.toLocaleString("en-IN")}
                        </span>
                      ) : (
                        <span className="text-emerald-600">₹0</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <RentStatusBadge status={r.status as any} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View (width < 768px) */}
          <div className="md:hidden divide-y divide-slate-100">
            {records.map((r) => (
              <div key={r.id} className="p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">{r.billingPeriod}</span>
                  <RentStatusBadge status={r.status as any} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                  <div>
                    <span className="text-slate-400 block">Total Due:</span>
                    <span className="font-semibold text-slate-900">
                      ₹{r.totalDue.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Paid:</span>
                    <span className="font-semibold text-emerald-600">
                      ₹{r.amountPaid.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Balance:</span>
                    <span
                      className={`font-bold ${
                        r.outstandingBalance > 0 ? "text-rose-600" : "text-emerald-600"
                      }`}
                    >
                      ₹{r.outstandingBalance.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Due Date:</span>
                    <span>{r.dueDate}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination Footer */}
          {pagination.totalPages > 1 && (
            <div className="p-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
              <button
                disabled={pagination.page <= 1}
                onClick={() => fetchRecords(pagination.page - 1)}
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
                onClick={() => fetchRecords(pagination.page + 1)}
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
