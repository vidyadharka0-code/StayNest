import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { rentService } from '../services/rent.service';
import { RentRecordDto, RentStatus } from '../types/rent.types';
import { PaymentDto } from '../types/payment.types';
import { RentFilters } from '../components/rent/RentFilters';
import { RentRecordsTable } from '../components/rent/RentRecordsTable';
import { RecordPaymentDialog } from '../components/rent/RecordPaymentDialog';
import {
  Sparkles,
  LayoutDashboard,
  FileSpreadsheet,
  AlertCircle,
} from 'lucide-react';

export const RentRecordsPage: React.FC = () => {
  const currentYear = new Date().getFullYear();

  // Filter & Search states
  const [billingYear, setBillingYear] = useState<number>(currentYear);
  const [billingMonth, setBillingMonth] = useState<number | 'ALL'>('ALL');
  const [status, setStatus] = useState<RentStatus | 'ALL'>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const pageSize = 10;

  // Data states
  const [records, setRecords] = useState<RentRecordDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Payment dialog states
  const [selectedRecord, setSelectedRecord] = useState<RentRecordDto | null>(null);
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchRecords = useCallback(async () => {
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const res = await rentService.listRentRecords({
        page: currentPage,
        limit: pageSize,
        billingYear: billingYear || undefined,
        billingMonth: billingMonth === 'ALL' ? undefined : billingMonth,
        status: status === 'ALL' ? undefined : status,
        search: searchTerm.trim() || undefined,
      });

      setRecords(res.data.records);
      setTotalPages(res.data.pagination.totalPages);
      setTotalRecords(res.data.pagination.total);
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to load rent records. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, billingYear, billingMonth, status, searchTerm]);

  useEffect(() => {
    fetchRecords();
  }, [fetchRecords]);

  const handleResetFilters = () => {
    setBillingYear(currentYear);
    setBillingMonth('ALL');
    setStatus('ALL');
    setSearchTerm('');
    setCurrentPage(1);
  };

  const handleOpenPaymentDialog = (record: RentRecordDto) => {
    setSelectedRecord(record);
    setIsPaymentDialogOpen(true);
  };

  const handlePaymentSuccess = (payment: PaymentDto) => {
    setToastMessage(
      `Payment of ₹${payment.amount} recorded successfully for ${
        payment.member?.fullName || 'member'
      }!`
    );
    setTimeout(() => setToastMessage(null), 5000);
    // Refresh table records
    fetchRecords();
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

      {/* Top Header & Navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight flex items-center gap-2.5">
            <FileSpreadsheet className="w-7 h-7 text-sky-600" />
            <span>Rent Records Directory</span>
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Search, inspect, and record payments for monthly tenant rent bills
          </p>
        </div>

        {/* Tab & Action Navigation */}
        <div className="flex items-center gap-2">
          <Link
            to="/rent"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg shadow-sm transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-slate-500" />
            <span>Dashboard</span>
          </Link>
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

      {/* Filter & Search Bar */}
      <RentFilters
        billingYear={billingYear}
        billingMonth={billingMonth}
        status={status}
        searchTerm={searchTerm}
        onYearChange={(y) => {
          setBillingYear(y);
          setCurrentPage(1);
        }}
        onMonthChange={(m) => {
          setBillingMonth(m);
          setCurrentPage(1);
        }}
        onStatusChange={(s) => {
          setStatus(s);
          setCurrentPage(1);
        }}
        onSearchChange={(search) => {
          setSearchTerm(search);
          setCurrentPage(1);
        }}
        onReset={handleResetFilters}
      />

      {/* Rent Records Table */}
      <RentRecordsTable
        records={records}
        isLoading={isLoading}
        currentPage={currentPage}
        totalPages={totalPages}
        totalRecords={totalRecords}
        onPageChange={(p) => setCurrentPage(p)}
        onRecordPayment={handleOpenPaymentDialog}
      />

      {/* Record Payment Dialog */}
      <RecordPaymentDialog
        isOpen={isPaymentDialogOpen}
        onClose={() => setIsPaymentDialogOpen(false)}
        rentRecord={selectedRecord}
        onPaymentRecorded={handlePaymentSuccess}
      />
    </div>
  );
};
