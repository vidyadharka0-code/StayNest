import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { rentService } from '../services/rent.service';
import { RentRecordDto } from '../types/rent.types';
import { PaymentDto } from '../types/payment.types';
import { RentStatusBadge } from '../components/rent/RentStatusBadge';
import { RentPaymentHistory } from '../components/rent/RentPaymentHistory';
import { RecordPaymentDialog } from '../components/rent/RecordPaymentDialog';
import {
  formatCurrency,
  formatDate,
  formatBillingPeriod,
} from '../utils/formatters';
import {
  CreditCard,
  User,
  Bed,
  ChevronLeft,
  AlertCircle,
  Phone,
  Mail,
} from 'lucide-react';

export const RentDetailsPage: React.FC = () => {
  const { rentId } = useParams<{ rentId: string }>();

  const [rentRecord, setRentRecord] = useState<RentRecordDto | null>(null);
  const [payments, setPayments] = useState<PaymentDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Payment recording dialog state
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchRecordDetails = useCallback(async () => {
    if (!rentId) return;
    try {
      setIsLoading(true);
      setErrorMessage(null);

      const numericRentId = Number(rentId);
      if (isNaN(numericRentId)) {
        setErrorMessage('Invalid rent record ID.');
        setIsLoading(false);
        return;
      }

      // Fetch rent record and payment history in parallel
      const [recordRes, paymentsRes] = await Promise.all([
        rentService.getRentRecordById(numericRentId),
        rentService.getRentPayments(numericRentId).catch(() => ({ data: { payments: [] } })),
      ]);

      setRentRecord(recordRes.data.rentRecord);
      setPayments(paymentsRes.data.payments || []);
    } catch (err: any) {
      const msg =
        err?.message ||
        err?.response?.data?.message ||
        'Failed to load rent record details.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [rentId]);

  useEffect(() => {
    fetchRecordDetails();
  }, [fetchRecordDetails]);

  const handlePaymentSuccess = (payment: PaymentDto) => {
    setToastMessage(`Payment of ₹${payment.amount} recorded successfully!`);
    setTimeout(() => setToastMessage(null), 5000);
    fetchRecordDetails();
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-5xl mx-auto space-y-6 animate-pulse">
        <div className="h-6 bg-slate-200 rounded w-1/4 mb-4" />
        <div className="h-40 bg-white rounded-xl border border-slate-200" />
        <div className="h-60 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  if (errorMessage || !rentRecord) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 mb-1">
            {errorMessage || 'Rent Record Not Found'}
          </h3>
          <p className="text-xs text-slate-500 mb-4 max-w-sm mx-auto">
            The requested rent record could not be found or has been removed.
          </p>
          <Link
            to="/rent/records"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back to Rent Records</span>
          </Link>
        </div>
      </div>
    );
  }

  const balance = Math.max(0, rentRecord.totalDue - rentRecord.amountPaid);
  const bedAssignment = rentRecord.bedAssignment;
  const bed = bedAssignment?.bed;
  const room = bed?.room;
  const floor = room?.floor;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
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

      {/* Breadcrumb Navigation */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Link to="/rent" className="hover:text-slate-800 transition-colors">
            Rent Management
          </Link>
          <span>/</span>
          <Link to="/rent/records" className="hover:text-slate-800 transition-colors">
            Records
          </Link>
          <span>/</span>
          <span className="font-semibold text-slate-800">Bill #{rentRecord.id}</span>
        </div>

        <Link
          to="/rent/records"
          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Back to Records</span>
        </Link>
      </div>

      {/* Main Rent Bill Summary Banner */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-xl font-bold text-slate-900">
                Bill #{rentRecord.id} · {formatBillingPeriod(rentRecord.billingPeriod)}
              </h1>
              <RentStatusBadge status={rentRecord.status} />
            </div>
            <p className="text-xs text-slate-500">
              Created on {formatDate(rentRecord.createdAt)} · Due on{' '}
              <strong className="text-slate-700">{formatDate(rentRecord.dueDate)}</strong>
            </p>
          </div>

          {/* Record Payment Action */}
          {balance > 0 && rentRecord.status !== 'PAID' && (
            <button
              onClick={() => setIsPaymentDialogOpen(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-xl shadow-sm transition-colors"
            >
              <CreditCard className="w-4 h-4" />
              <span>Record Payment (₹{balance})</span>
            </button>
          )}
        </div>

        {/* 3 Metric Summary Boxes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5">
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block mb-1">
              Total Rent Due
            </span>
            <div className="text-2xl font-bold text-slate-900">
              {formatCurrency(rentRecord.totalDue)}
            </div>
            <span className="text-[11px] text-slate-400 mt-1 block">
              Base agreed rent
            </span>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-4">
            <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block mb-1">
              Amount Paid
            </span>
            <div className="text-2xl font-bold text-emerald-800">
              {formatCurrency(rentRecord.amountPaid)}
            </div>
            <span className="text-[11px] text-emerald-600 mt-1 block">
              {payments.filter((p) => !p.isReversed).length} successful collections
            </span>
          </div>

          <div className="bg-rose-50/70 border border-rose-100 rounded-xl p-4">
            <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider block mb-1">
              Outstanding Balance
            </span>
            <div className="text-2xl font-bold text-rose-800">
              {formatCurrency(balance)}
            </div>
            <span className="text-[11px] text-rose-600 mt-1 block">
              {balance === 0 ? 'Fully settled' : 'Payment pending'}
            </span>
          </div>
        </div>
      </div>

      {/* Member & Inventory Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Member Profile Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              <User className="w-4 h-4 text-sky-600" />
              <span>Billed Member Details</span>
            </h3>
            {rentRecord.member && (
              <Link
                to={`/members/${rentRecord.member.id}`}
                className="text-xs text-sky-600 hover:text-sky-800 font-medium"
              >
                View Profile →
              </Link>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Full Name</span>
              <span className="font-semibold text-slate-800">
                {rentRecord.member?.fullName || `Member #${rentRecord.memberId}`}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Phone</span>
              <span className="font-medium text-slate-800 flex items-center gap-1">
                <Phone className="w-3 h-3 text-slate-400" />
                {rentRecord.member?.phone || '—'}
              </span>
            </div>
            {rentRecord.member?.email && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-slate-800 flex items-center gap-1">
                  <Mail className="w-3 h-3 text-slate-400" />
                  {rentRecord.member.email}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-500">KYC Status</span>
              <span className="font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {rentRecord.member?.idProofType || 'Aadhaar'}:{' '}
                {rentRecord.member?.idProofNumberMasked || 'XXXXXXXX----'}
              </span>
            </div>
          </div>
        </div>

        {/* Room & Bed Inventory Card */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              <Bed className="w-4 h-4 text-sky-600" />
              <span>Assigned Bed & Inventory</span>
            </h3>
            {room && (
              <Link
                to={`/rooms/${room.id}`}
                className="text-xs text-sky-600 hover:text-sky-800 font-medium"
              >
                View Room →
              </Link>
            )}
          </div>

          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Floor & Room</span>
              <span className="font-semibold text-slate-800">
                {floor?.name || `Floor ${floor?.floorNumber || 1}`} · Room{' '}
                {room?.roomNumber || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Bed Identifier</span>
              <span className="font-mono font-medium text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                {bed?.bedCode || '—'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Agreed Monthly Rent</span>
              <span className="font-semibold text-slate-800">
                {formatCurrency(bedAssignment?.agreedMonthlyRent || rentRecord.baseRent)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Rent Due Day</span>
              <span className="font-medium text-slate-800">
                {bedAssignment?.rentDueDay || 5}th of each month
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Payment History Section */}
      <RentPaymentHistory payments={payments} />

      {/* Record Payment Dialog */}
      <RecordPaymentDialog
        isOpen={isPaymentDialogOpen}
        onClose={() => setIsPaymentDialogOpen(false)}
        rentRecord={rentRecord}
        onPaymentRecorded={handlePaymentSuccess}
      />
    </div>
  );
};
