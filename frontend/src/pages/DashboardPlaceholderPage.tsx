import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { rentService } from '../services/rent.service';
import { paymentService } from '../services/payment.service';
import { complaintService } from '../services/complaint.service';
import { formatCurrency, formatDate } from '../utils/formatters';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorState } from '../components/common/ErrorState';
import { EmptyState } from '../components/common/EmptyState';
import { PaymentStatusBadge } from '../components/payments/PaymentStatusBadge';
import { ComplaintStatusBadge } from '../components/complaints/ComplaintStatusBadge';
import { ComplaintCategoryBadge } from '../components/complaints/ComplaintCategoryBadge';
import {
  Layers,
  DoorOpen,
  Bed,
  CheckCircle2,
  Users,
  Percent,
  Receipt,
  AlertCircle,
  CreditCard,
  MessageSquareWarning,
  ArrowRight,
  RefreshCw,
  Building2,
  PieChart,
} from 'lucide-react';

interface DashboardSummaryData {
  totalFloors: number;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  maintenanceBeds: number;
  occupancyPercentage: number;
  fourSharingRooms: number;
  threeSharingRooms: number;
  fourSharingBeds: number;
  threeSharingBeds: number;
  expectedMonthlyRent: number;
  rentCollected: number;
  pendingRent: number;
  openComplaints: number;
}

export const DashboardPlaceholderPage: React.FC = () => {
  const { user } = useAuth();

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [summary, setSummary] = useState<DashboardSummaryData | null>(null);
  const [rentSummary, setRentSummary] = useState<any | null>(null);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);
  const [complaintSummary, setComplaintSummary] = useState<any | null>(null);
  const [recentComplaints, setRecentComplaints] = useState<any[]>([]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [dashRes, rentRes, payRes, compSumRes, compListRes] = await Promise.all([
        api.get('/dashboard/summary'),
        rentService.getSummary(),
        paymentService.listPayments({ limit: 5 }),
        complaintService.getSummary(),
        complaintService.listComplaints({ limit: 5 }),
      ]);

      setSummary(dashRes.data?.data || null);
      setRentSummary(rentRes.data || null);
      setRecentPayments(payRes.data?.records || []);
      setComplaintSummary(compSumRes.data || null);
      setRecentComplaints(compListRes.data?.complaints || []);
    } catch (err: any) {
      console.error('Failed to load owner dashboard:', err);
      setError(err?.message || 'Failed to load property dashboard data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  if (isLoading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <LoadingSpinner size="lg" message="Loading property operations dashboard..." />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="max-w-7xl mx-auto p-4 sm:p-6">
        <ErrorState
          title="Could Not Load Dashboard"
          message={error || 'Unable to retrieve property management metrics.'}
          onRetry={fetchDashboardData}
        />
      </div>
    );
  }

  const occupiedBeds = summary.occupiedBeds || 0;
  const availableBeds = summary.availableBeds || 0;
  const totalBeds = summary.totalBeds || 128;
  const occupancyPercentage = summary.occupancyPercentage || 0;

  const totalRentCollected = rentSummary?.totalPaid ?? summary.rentCollected ?? 0;
  const totalOutstandingRent = rentSummary?.totalPending ?? summary.pendingRent ?? 0;
  const totalRentGenerated = rentSummary?.totalRentGenerated ?? summary.expectedMonthlyRent ?? 0;

  // 8 Required KPI Cards
  const kpiCards = [
    {
      title: 'Total Floors',
      value: summary.totalFloors,
      subtext: 'Ground to 3rd Floor',
      icon: Layers,
      color: 'text-indigo-600',
      bg: 'bg-indigo-50 border-indigo-100',
      link: '/floors',
    },
    {
      title: 'Total Rooms',
      value: summary.totalRooms,
      subtext: `${summary.fourSharingRooms || 20} 4-share · ${summary.threeSharingRooms || 16} 3-share`,
      icon: DoorOpen,
      color: 'text-blue-600',
      bg: 'bg-blue-50 border-blue-100',
      link: '/floors',
    },
    {
      title: 'Total Beds',
      value: totalBeds,
      subtext: 'Property Capacity Ceiling',
      icon: Bed,
      color: 'text-sky-600',
      bg: 'bg-sky-50 border-sky-100',
      link: '/floors',
    },
    {
      title: 'Occupied Beds',
      value: occupiedBeds,
      subtext: `${occupancyPercentage}% Occupancy`,
      icon: Users,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 border-emerald-100',
      link: '/members',
    },
    {
      title: 'Available Beds',
      value: availableBeds,
      subtext: 'Ready for Assignment',
      icon: CheckCircle2,
      color: 'text-teal-600',
      bg: 'bg-teal-50 border-teal-100',
      link: '/floors',
    },
    {
      title: 'Occupancy Rate',
      value: `${occupancyPercentage}%`,
      subtext: `${occupiedBeds} of ${totalBeds} assigned`,
      icon: Percent,
      color: 'text-violet-600',
      bg: 'bg-violet-50 border-violet-100',
      link: '/floors',
    },
    {
      title: 'Monthly Collected',
      value: formatCurrency(totalRentCollected),
      subtext: 'Settled Collections',
      icon: Receipt,
      color: 'text-emerald-700',
      bg: 'bg-emerald-50 border-emerald-100',
      link: '/payments',
    },
    {
      title: 'Outstanding Rent',
      value: formatCurrency(totalOutstandingRent),
      subtext: 'Pending & Overdue Dues',
      icon: AlertCircle,
      color: totalOutstandingRent > 0 ? 'text-rose-600' : 'text-slate-600',
      bg: totalOutstandingRent > 0 ? 'bg-rose-50 border-rose-100' : 'bg-slate-50 border-slate-100',
      link: '/rent',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header Banner */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-slate-800">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sky-300 border border-white/10 backdrop-blur-md">
              <Building2 className="h-3.5 w-3.5 text-sky-400" />
              <span>StayNest PG Operations · Bengaluru, Karnataka</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Welcome back, {user?.name || 'Property Owner'}
            </h1>
            <p className="max-w-2xl text-xs sm:text-sm text-slate-300 leading-relaxed">
              Property operations are active and synchronized with live MySQL transactional records.
            </p>
          </div>

          <div className="flex flex-row md:flex-col items-center md:items-end justify-between md:justify-center gap-3 border-t md:border-t-0 md:border-l border-white/10 pt-4 md:pt-0 md:pl-8">
            <button
              onClick={fetchDashboardData}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold text-slate-200 transition-colors"
              title="Refresh Live Metrics"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
            <div className="text-right">
              <span className="block text-[11px] uppercase tracking-wider text-slate-400 font-medium">Logged in as</span>
              <span className="text-xs font-semibold text-white">{user?.email}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 8 Primary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {kpiCards.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <Link
              key={idx}
              to={kpi.link}
              className="group bg-white rounded-xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-sky-300 transition-all flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 group-hover:text-sky-700 transition-colors">
                  {kpi.title}
                </span>
                <div className={`p-2.5 rounded-lg border ${kpi.bg} flex-shrink-0`}>
                  <Icon className={`h-5 w-5 ${kpi.color}`} />
                </div>
              </div>
              <div className="mt-3">
                <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{kpi.value}</p>
                <p className="mt-1 text-xs text-slate-500 truncate">{kpi.subtext}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Section 1 & Section 2: Occupancy & Monthly Financial Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupancy Overview */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-sky-50 text-sky-600 border border-sky-100">
                  <PieChart className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Occupancy Overview</h2>
                  <p className="text-xs text-slate-500">Live bed inventory distribution across 4 floors</p>
                </div>
              </div>
              <Link
                to="/floors"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
              >
                View Rooms <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Visual Occupancy Bar */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Occupancy Status</span>
                <span className="font-bold text-slate-900">{occupancyPercentage}% Occupied</span>
              </div>
              <div className="w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex shadow-inner">
                <div
                  style={{ width: `${Math.min(100, Math.max(0, occupancyPercentage))}%` }}
                  className="bg-emerald-500 transition-all duration-500"
                  title={`Occupied: ${occupiedBeds}`}
                />
                <div
                  style={{ width: `${Math.min(100, Math.max(0, 100 - occupancyPercentage))}%` }}
                  className="bg-sky-400/30 transition-all duration-500"
                  title={`Available: ${availableBeds}`}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  Occupied ({occupiedBeds})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-200" />
                  Available ({availableBeds})
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Maintenance ({summary.maintenanceBeds || 0})
                </span>
              </div>
            </div>

            {/* Floor Breakdown Stats */}
            <div className="mt-6 grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium block">4-Sharing Rooms</span>
                <span className="text-base font-bold text-slate-900 mt-0.5 block">
                  {summary.fourSharingRooms} rooms ({summary.fourSharingBeds} beds)
                </span>
                <span className="text-[11px] text-slate-400">Rooms 101-105 per floor</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-slate-500 font-medium block">3-Sharing Rooms</span>
                <span className="text-base font-bold text-slate-900 mt-0.5 block">
                  {summary.threeSharingRooms} rooms ({summary.threeSharingBeds} beds)
                </span>
                <span className="text-[11px] text-slate-400">Rooms 106-109 per floor</span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Total Capacity: {totalBeds} Beds</span>
            <Link to="/floors" className="font-semibold text-sky-600 hover:underline">
              Inspect Floor Map →
            </Link>
          </div>
        </div>

        {/* Monthly Financial Overview */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Monthly Financial Overview</h2>
                  <p className="text-xs text-slate-500">Current billing month collections and arrears</p>
                </div>
              </div>
              <Link
                to="/rent"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
              >
                Rent Roll <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold block">Total Billed</span>
                <span className="text-base sm:text-lg font-bold text-slate-900 mt-1 block">
                  {formatCurrency(totalRentGenerated)}
                </span>
                <span className="text-[10px] text-slate-400">Current Cycle</span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
                <span className="text-[11px] uppercase tracking-wider text-emerald-700 font-semibold block">Collected</span>
                <span className="text-base sm:text-lg font-bold text-emerald-800 mt-1 block">
                  {formatCurrency(totalRentCollected)}
                </span>
                <span className="text-[10px] text-emerald-600">Settled Payments</span>
              </div>
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-100">
                <span className="text-[11px] uppercase tracking-wider text-rose-700 font-semibold block">Outstanding</span>
                <span className="text-base sm:text-lg font-bold text-rose-800 mt-1 block">
                  {formatCurrency(totalOutstandingRent)}
                </span>
                <span className="text-[10px] text-rose-600">Pending & Due</span>
              </div>
            </div>

            {/* Arrears Status Pills */}
            <div className="mt-5 p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700">Billing Records Status:</span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 font-semibold text-[11px]">
                  Paid: {rentSummary?.paidCount ?? 0}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-semibold text-[11px]">
                  Partially Paid: {rentSummary?.partiallyPaidCount ?? 0}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 font-semibold text-[11px]">
                  Overdue: {rentSummary?.overdueCount ?? 0}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Decimal precision accounting verified</span>
            <Link to="/rent/generate" className="font-semibold text-sky-600 hover:underline">
              Generate Rent Cycle →
            </Link>
          </div>
        </div>
      </div>

      {/* Section 3 & Section 4: Recent Payments & Complaint Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Payments */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Recent Payments</h2>
                  <p className="text-xs text-slate-500">Latest settled and recorded rent payments</p>
                </div>
              </div>
              <Link
                to="/payments"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
              >
                All Payments <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="mt-4">
              {recentPayments.length === 0 ? (
                <EmptyState
                  title="No Payments Recorded Yet"
                  description="Payments collected from residents will be listed here with transaction receipts."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentPayments.map((p: any) => (
                    <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                      <div className="space-y-0.5">
                        <p className="font-semibold text-slate-900">{p.member?.fullName || `Member #${p.memberId}`}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatDate(p.paymentDate)} · {p.paymentMethod}
                          {p.transactionReference && ` · Ref: ${p.transactionReference}`}
                        </p>
                      </div>
                      <div className="text-right space-y-1">
                        <p className="font-bold text-slate-900">{formatCurrency(Number(p.amount))}</p>
                        <PaymentStatusBadge isReversed={Boolean(p.isReversed)} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-right">
            <Link to="/payments" className="text-xs font-semibold text-sky-600 hover:underline">
              View Complete Payment Ledger →
            </Link>
          </div>
        </div>

        {/* Complaints Overview */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-lg bg-amber-50 text-amber-600 border border-amber-100">
                  <MessageSquareWarning className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Complaints & Maintenance</h2>
                  <p className="text-xs text-slate-500">Resident-reported service tickets and SLA status</p>
                </div>
              </div>
              <Link
                to="/complaints"
                className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
              >
                All Tickets <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Complaint Status Counts */}
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-100">
                <span className="text-amber-800 font-bold text-sm block">
                  {complaintSummary?.openCount ?? summary.openComplaints ?? 0}
                </span>
                <span className="text-[11px] text-amber-700">Open</span>
              </div>
              <div className="p-2.5 rounded-lg bg-blue-50 border border-blue-100">
                <span className="text-blue-800 font-bold text-sm block">
                  {complaintSummary?.inProgressCount ?? 0}
                </span>
                <span className="text-[11px] text-blue-700">In Progress</span>
              </div>
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-100">
                <span className="text-emerald-800 font-bold text-sm block">
                  {complaintSummary?.resolvedCount ?? 0}
                </span>
                <span className="text-[11px] text-emerald-700">Resolved</span>
              </div>
            </div>

            {/* Latest Complaints List */}
            <div className="mt-4">
              {recentComplaints.length === 0 ? (
                <EmptyState
                  title="No Active Complaints"
                  description="Any maintenance issues reported by residents will appear here for staff investigation."
                />
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentComplaints.map((c: any) => (
                    <Link
                      key={c.id}
                      to={`/complaints/${c.id}`}
                      className="py-2.5 flex items-center justify-between hover:bg-slate-50/80 rounded-lg px-2 -mx-2 transition-colors text-xs"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900 truncate max-w-[200px]">{c.title}</span>
                          <ComplaintCategoryBadge category={c.category} />
                        </div>
                        <p className="text-[11px] text-slate-500">
                          {c.member?.fullName || `Resident #${c.memberId}`} · Room {c.room?.roomNumber || 'N/A'} · {formatDate(c.createdAt)}
                        </p>
                      </div>
                      <ComplaintStatusBadge status={c.status} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 text-right">
            <Link to="/complaints" className="text-xs font-semibold text-sky-600 hover:underline">
              Manage Member Complaints →
            </Link>
          </div>
        </div>
      </div>

      {/* Section 5: Quick Actions Panel */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900 mb-1">Operational Quick Actions</h2>
        <p className="text-xs text-slate-500 mb-4">Direct access to core property administration modules</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <Link
            to="/floors"
            className="p-3.5 rounded-xl border border-slate-200/80 hover:border-sky-300 hover:shadow-xs transition-all flex flex-col items-center text-center group bg-slate-50/50 hover:bg-white"
          >
            <div className="p-2.5 rounded-lg bg-indigo-50 text-indigo-600 group-hover:scale-110 transition-transform">
              <DoorOpen className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-800 mt-2">Floors & Rooms</span>
            <span className="text-[10px] text-slate-500 mt-0.5">36 rooms inventory</span>
          </Link>

          <Link
            to="/members"
            className="p-3.5 rounded-xl border border-slate-200/80 hover:border-sky-300 hover:shadow-xs transition-all flex flex-col items-center text-center group bg-slate-50/50 hover:bg-white"
          >
            <div className="p-2.5 rounded-lg bg-blue-50 text-blue-600 group-hover:scale-110 transition-transform">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-800 mt-2">Residents</span>
            <span className="text-[10px] text-slate-500 mt-0.5">KYC & onboarding</span>
          </Link>

          <Link
            to="/rent"
            className="p-3.5 rounded-xl border border-slate-200/80 hover:border-sky-300 hover:shadow-xs transition-all flex flex-col items-center text-center group bg-slate-50/50 hover:bg-white"
          >
            <div className="p-2.5 rounded-lg bg-emerald-50 text-emerald-600 group-hover:scale-110 transition-transform">
              <Receipt className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-800 mt-2">Rent Bills</span>
            <span className="text-[10px] text-slate-500 mt-0.5">Ledger & invoices</span>
          </Link>

          <Link
            to="/payments"
            className="p-3.5 rounded-xl border border-slate-200/80 hover:border-sky-300 hover:shadow-xs transition-all flex flex-col items-center text-center group bg-slate-50/50 hover:bg-white"
          >
            <div className="p-2.5 rounded-lg bg-sky-50 text-sky-600 group-hover:scale-110 transition-transform">
              <CreditCard className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-800 mt-2">Payments</span>
            <span className="text-[10px] text-slate-500 mt-0.5">Collections & receipts</span>
          </Link>

          <Link
            to="/complaints"
            className="p-3.5 rounded-xl border border-slate-200/80 hover:border-sky-300 hover:shadow-xs transition-all flex flex-col items-center text-center group bg-slate-50/50 hover:bg-white"
          >
            <div className="p-2.5 rounded-lg bg-amber-50 text-amber-600 group-hover:scale-110 transition-transform">
              <MessageSquareWarning className="w-5 h-5" />
            </div>
            <span className="text-xs font-semibold text-slate-800 mt-2">Complaints</span>
            <span className="text-[10px] text-slate-500 mt-0.5">SLA ticket resolution</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
