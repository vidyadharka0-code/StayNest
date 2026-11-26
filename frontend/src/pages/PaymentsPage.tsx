import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { paymentService } from '../services/payment.service';
import {
  PaymentDto,
  PaymentSummaryDto,
  PaymentMethod,
  ReversalResultDto,
} from '../types/payment.types';
import { PaymentSummaryCards } from '../components/payments/PaymentSummaryCards';
import { PaymentMethodBreakdown } from '../components/payments/PaymentMethodBreakdown';
import { PaymentFilters } from '../components/payments/PaymentFilters';
import { PaymentsTable } from '../components/payments/PaymentsTable';
import { PaymentDetailsDialog } from '../components/payments/PaymentDetailsDialog';
import { ReversePaymentDialog } from '../components/payments/ReversePaymentDialog';
import { PaymentExportButton } from '../components/payments/PaymentExportButton';
import { formatCurrency } from '../utils/formatters';
import {
  CreditCard,
  Receipt,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

export const PaymentsPage: React.FC = () => {
  // Data states
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [summary, setSummary] = useState<PaymentSummaryDto | null>(null);
  const [isLoadingPayments, setIsLoadingPayments] = useState<boolean>(true);
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const pageSize = 10;

  // Filter & Search states
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | 'ALL'>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'COMPLETED' | 'REVERSED'>('ALL');

  // Dialog states
  const [selectedPayment, setSelectedPayment] = useState<PaymentDto | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);
  const [paymentToReverse, setPaymentToReverse] = useState<PaymentDto | null>(null);
  const [isReverseOpen, setIsReverseOpen] = useState<boolean>(false);

  // Fetch summary metrics
  const fetchSummary = useCallback(async () => {
    try {
      setIsLoadingSummary(true);
      const params: any = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedMethod !== 'ALL') params.paymentMethod = selectedMethod;

      const res = await paymentService.getPaymentsSummary(params);
      setSummary(res.data);
    } catch {
      // Summary error is graceful, fallback to null
    } finally {
      setIsLoadingSummary(false);
    }
  }, [startDate, endDate, selectedMethod]);

  // Fetch paginated payments list
  const fetchPayments = useCallback(async () => {
    try {
      setIsLoadingPayments(true);
      setErrorMessage(null);

      const params: any = {
        page: currentPage,
        limit: pageSize,
      };

      if (selectedMethod !== 'ALL') {
        params.paymentMethod = selectedMethod;
      }
      if (startDate) {
        params.startDate = startDate;
      }
      if (endDate) {
        params.endDate = endDate;
      }

      const res = await paymentService.listPayments(params);
      let records = res.data.records;

      // Client-side search & status filtering for member name / status
      if (searchTerm.trim()) {
        const query = searchTerm.trim().toLowerCase();
        records = records.filter(
          (p) =>
            p.member?.fullName?.toLowerCase().includes(query) ||
            p.member?.phone?.includes(query) ||
            String(p.id) === query ||
            (p.transactionReference && p.transactionReference.toLowerCase().includes(query))
        );
      }

      if (statusFilter === 'COMPLETED') {
        records = records.filter((p) => !p.isReversed);
      } else if (statusFilter === 'REVERSED') {
        records = records.filter((p) => p.isReversed);
      }

      setPayments(records);
      setTotalPages(res.data.pagination.totalPages);
      setTotalRecords(res.data.pagination.total);
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to load payment transactions. Please try again.';
      setErrorMessage(msg);
    } finally {
      setIsLoadingPayments(false);
    }
  }, [currentPage, selectedMethod, startDate, endDate, searchTerm, statusFilter]);

  // Initial and reactive load
  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  const handleResetFilters = () => {
    setSearchTerm('');
    setSelectedMethod('ALL');
    setStartDate('');
    setEndDate('');
    setStatusFilter('ALL');
    setCurrentPage(1);
  };

  const handleViewDetails = (payment: PaymentDto) => {
    setSelectedPayment(payment);
    setIsDetailsOpen(true);
  };

  const handleInitiateReversal = (payment: PaymentDto) => {
    setPaymentToReverse(payment);
    setIsReverseOpen(true);
  };

  const handlePaymentReversed = (result: ReversalResultDto) => {
    setToastMessage(
      `Payment #${result.payment.id} (₹${result.payment.amount}) reversed successfully! Tenant remaining balance restored to ${formatCurrency(
        result.reversal.remainingBalance
      )}.`
    );
    setTimeout(() => setToastMessage(null), 6000);

    // Refresh both table and metrics
    fetchPayments();
    fetchSummary();
  };

  const periodLabel =
    startDate && endDate
      ? `${startDate} to ${endDate}`
      : startDate
      ? `From ${startDate}`
      : endDate
      ? `Until ${endDate}`
      : 'All Recorded Time';

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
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

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-6 h-6 text-sky-600" />
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              Payments Center
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Audit collection transactions, payment methods, receipts, and controlled ledger reversals
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              fetchSummary();
              fetchPayments();
            }}
            className="p-2 border border-slate-300 rounded-lg bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors shadow-sm"
            title="Refresh payment records"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoadingPayments || isLoadingSummary ? 'animate-spin' : ''}`}
            />
          </button>

          <PaymentExportButton payments={payments} totalRecords={totalRecords} />

          <Link
            to="/rent/records"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm transition-colors"
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>Record Payment via Rent Bill</span>
          </Link>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">Error:</span> {errorMessage}
          </div>
          <button
            onClick={fetchPayments}
            className="text-xs font-semibold text-rose-700 underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* Section 1: Summary Cards */}
      <PaymentSummaryCards
        summary={summary}
        isLoading={isLoadingSummary}
        selectedPeriodLabel={periodLabel}
      />

      {/* Section 2: Method Breakdown */}
      <PaymentMethodBreakdown summary={summary} isLoading={isLoadingSummary} />

      {/* Section 3: Filters & Search */}
      <PaymentFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        selectedMethod={selectedMethod}
        onMethodChange={setSelectedMethod}
        startDate={startDate}
        onStartDateChange={setStartDate}
        endDate={endDate}
        onEndDateChange={setEndDate}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onReset={handleResetFilters}
      />

      {/* Section 4: Transactions Table */}
      <PaymentsTable
        payments={payments}
        isLoading={isLoadingPayments}
        currentPage={currentPage}
        totalPages={totalPages}
        totalRecords={totalRecords}
        onPageChange={setCurrentPage}
        onViewDetails={handleViewDetails}
        onInitiateReversal={handleInitiateReversal}
      />

      {/* Dialog 1: View Payment Details */}
      <PaymentDetailsDialog
        isOpen={isDetailsOpen}
        onClose={() => setIsDetailsOpen(false)}
        payment={selectedPayment}
        onInitiateReversal={handleInitiateReversal}
      />

      {/* Dialog 2: Reverse Payment Dialog */}
      <ReversePaymentDialog
        isOpen={isReverseOpen}
        onClose={() => setIsReverseOpen(false)}
        payment={paymentToReverse}
        onPaymentReversed={handlePaymentReversed}
      />
    </div>
  );
};
