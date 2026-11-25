import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { rentService } from '../services/rent.service';
import { RentSummaryDto, RentRecordDto } from '../types/rent.types';
import { PaymentDto } from '../types/payment.types';
import { RentSummaryCards } from '../components/rent/RentSummaryCards';
import { RentCollectionChart } from '../components/rent/RentCollectionChart';
import { RentRecordsTable } from '../components/rent/RentRecordsTable';
import { RecordPaymentDialog } from '../components/rent/RecordPaymentDialog';
import { formatBillingPeriod } from '../utils/formatters';
import {
  Receipt,
  Sparkles,
  ArrowRight,
  RotateCcw,
  Calendar,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';

export const RentDashboardPage: React.FC = () => {
  const navigate = useNavigate();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [selectedMonth, setSelectedMonth] = useState<number>(currentMonth);
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);

  const [summary, setSummary] = useState<RentSummaryDto | null>(null);
  const [recentRecords, setRecentRecords] = useState<RentRecordDto[]>([]);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(true);
  const [isLoadingRecords, setIsLoadingRecords] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Record payment dialog state
  const [paymentRecord, setPaymentRecord] = useState<RentRecordDto | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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

  const fetchDashboardData = useCallback(async () => {
    try {
      setIsLoadingSummary(true);
      setIsLoadingRecords(true);
      setErrorMessage(null);

      // 1. Fetch Rent Summary for selected period
      const summaryRes = await rentService.getSummary({
        billingMonth: selectedMonth,
        billingYear: selectedYear,
      });
      setSummary(summaryRes.data);
      setIsLoadingSummary(false);

      // 2. Fetch Recent / Active Rent records for this period (first page, limit 5)
      const recordsRes = await rentService.listRentRecords({
        billingMonth: selectedMonth,
        billingYear: selectedYear,
        page: 1,
        limit: 5,
      });
      setRecentRecords(recordsRes.data.records);
      setIsLoadingRecords(false);
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to load rent dashboard data. Please try again.';
      setErrorMessage(msg);
      setIsLoadingSummary(false);
      setIsLoadingRecords(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleOpenPaymentDialog = (record: RentRecordDto) => {
    setPaymentRecord(record);
    setIsPaymentDialogOpen(true);
  };

  const handlePaymentSuccess = (payment: PaymentDto) => {
    setToastMessage(
      `Payment of ₹${payment.amount} recorded successfully for ${
        payment.member?.fullName || 'member'
      }!`
    );
    setTimeout(() => setToastMessage(null), 5000);
    // Refresh dashboard data
    fetchDashboardData();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between shadow-sm animate-in slide-in-from-top duration-300">
          <span>{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-emerald-600 hover:text-emerald-800 font-bold ml-4"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <Receipt className="w-7 h-7 text-sky-600" />
            <span>Rent Management Dashboard</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            StayNest Single-Property PG · Monthly billing, collection progress & dues
          </p>
        </div>

        {/* Global Period Selectors & Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Month Selector */}
          <div className="relative">
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="appearance-none pl-3 pr-8 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-semibold cursor-pointer shadow-sm"
            >
              {months.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Year Selector */}
          <div className="relative">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="appearance-none pl-3 pr-7 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500 text-slate-800 font-semibold cursor-pointer shadow-sm"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Refresh Button */}
          <button
            onClick={fetchDashboardData}
            type="button"
            className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg shadow-sm transition-colors"
            title="Refresh dashboard metrics"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {/* Generate Rent Action Button */}
          <Link
            to="/rent/generate"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generate Rent</span>
          </Link>
        </div>
      </div>

      {errorMessage && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <RentSummaryCards summary={summary} isLoading={isLoadingSummary} />

      {/* Monthly Collection Progress Chart */}
      <RentCollectionChart summary={summary} />

      {/* Recent Bills / Quick Table Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-sky-600" />
              <span>Recent Bills for {formatBillingPeriod(selectedMonth, selectedYear)}</span>
            </h2>
            <p className="text-xs text-slate-500">
              Showing newest rent records for active period
            </p>
          </div>
          <Link
            to="/rent/records"
            className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600 hover:text-sky-800"
          >
            <span>View All Records</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <RentRecordsTable
          records={recentRecords}
          isLoading={isLoadingRecords}
          currentPage={1}
          totalPages={1}
          totalRecords={summary?.billedMembersCount ?? recentRecords.length}
          onPageChange={() => navigate('/rent/records')}
          onRecordPayment={handleOpenPaymentDialog}
        />
      </div>

      {/* Record Payment Dialog */}
      <RecordPaymentDialog
        isOpen={isPaymentDialogOpen}
        onClose={() => setIsPaymentDialogOpen(false)}
        rentRecord={paymentRecord}
        onPaymentRecorded={handlePaymentSuccess}
      />
    </div>
  );
};
