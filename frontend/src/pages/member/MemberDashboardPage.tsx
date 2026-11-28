import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { memberPortalService } from "../../services/memberPortal.service";
import { MemberDashboardData } from "../../types/memberPortal.types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { ErrorState } from "../../components/common/ErrorState";
import { RentStatusBadge } from "../../components/rent/RentStatusBadge";
import { useNotifications } from "../../context/NotificationContext";
import {
  Bed,
  Receipt,
  CreditCard,
  MessageSquareWarning,
  Megaphone,
  Bell,
  ArrowRight,
  PlusCircle,
  User,
  ShieldCheck,
  Calendar,
  Building2,
  Download,
  CheckCircle2,
  Clock,
  X,
  Send,
  Loader2,
  Home,
  CheckCheck,
} from "lucide-react";

export const MemberDashboardPage: React.FC = () => {
  const { unreadCount: contextUnreadCount, markAllAsRead, refreshNotifications } = useNotifications();
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Complaint Dialog State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createCategory, setCreateCategory] = useState<string>("PLUMBING");
  const [createTitle, setCreateTitle] = useState("");
  const [createDescription, setCreateDescription] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  // Downloading Receipt State
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const fetchDashboard = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await memberPortalService.getDashboard();
      setData(res.data);
    } catch (err: any) {
      setError(err.message || "Failed to load resident dashboard");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  const handleDownloadReceipt = async (paymentId: number) => {
    try {
      setDownloadingId(paymentId);
      const { blob, filename } = await memberPortalService.downloadReceiptPdf(paymentId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      alert(err.message || "Failed to download receipt PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    if (createTitle.trim().length < 3) {
      setCreateError("Title must be at least 3 characters");
      return;
    }
    if (createDescription.trim().length < 5) {
      setCreateError("Description must be at least 5 characters");
      return;
    }

    try {
      setIsSubmitting(true);
      await memberPortalService.createComplaint({
        category: createCategory,
        title: createTitle.trim(),
        description: createDescription.trim(),
      });
      setShowCreateModal(false);
      setCreateTitle("");
      setCreateDescription("");
      setSubmitSuccess("Your maintenance complaint has been submitted successfully.");
      setTimeout(() => setSubmitSuccess(null), 5000);
      await fetchDashboard();
      await refreshNotifications();
    } catch (err: any) {
      setCreateError(err.message || "Failed to submit complaint");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      await fetchDashboard();
    } catch (err: any) {
      console.error("Failed to mark all as read:", err);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" message="Loading your resident dashboard..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <ErrorState
          title="Could Not Load Dashboard"
          message={error || "An unexpected error occurred."}
          onRetry={fetchDashboard}
        />
      </div>
    );
  }

  const {
    member,
    room,
    rent,
    payment,
    recentPayments,
    complaints,
    recentComplaints,
    announcements,
    recentNotifications,
    unreadNotificationsCount,
  } = data;

  const effectiveUnreadCount =
    contextUnreadCount !== undefined ? contextUnreadCount : unreadNotificationsCount;

  // Format today's date nicely in IST
  const todayFormatted = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Safe payments list: use recentPayments if available, fallback to single payment if present
  const displayPayments =
    recentPayments && recentPayments.length > 0
      ? recentPayments
      : payment.hasPayment
      ? [
          {
            id: payment.paymentId || 1,
            amount: payment.amount,
            paymentMethod: payment.paymentMethod || "Direct",
            transactionReference: payment.transactionReference || "Direct Receipt",
            paymentDate: payment.paymentDate || "N/A",
            billingPeriod: payment.billingPeriod || rent.billingPeriod || "N/A",
            isReversed: false,
            status: "SUCCESS",
            hasReceipt: true,
          },
        ]
      : [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 bg-slate-50 min-h-screen">
      {/* Alert Banner for Successful Ticket Creation */}
      {submitSuccess && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-emerald-800 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
            <p className="text-sm font-medium">{submitSuccess}</p>
          </div>
          <button
            onClick={() => setSubmitSuccess(null)}
            className="text-emerald-600 hover:text-emerald-800 p-1"
            aria-label="Dismiss alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* SECTION A: Welcome Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-sky-900 via-sky-800 to-indigo-950 p-6 sm:p-8 text-white shadow-md">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-sky-200 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
              <span>StayNest Resident Portal</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {member.fullName}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-sm text-sky-100/90">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-sky-300" />
                <span>{todayFormatted}</span>
              </div>
              <span className="hidden sm:inline text-sky-300/50">•</span>
              <span className="text-sky-200 font-medium">Here&apos;s your StayNest overview.</span>
            </div>

            <p className="text-xs sm:text-sm text-sky-100/80 pt-1">
              {room.hasAssignment ? (
                <span>
                  Allocated: Room <strong className="text-white font-bold">{room.roomNumber}</strong> · Bed{" "}
                  <strong className="text-white font-bold">{room.bedNumber}</strong> ({room.floorName})
                </span>
              ) : (
                <span className="text-amber-300 font-medium">No active bed allocation assigned</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-sky-400 hover:bg-sky-300 text-slate-900 font-semibold rounded-xl text-sm transition-all shadow-sm active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Raise Ticket</span>
            </button>

            <Link
              to="/notifications"
              className="relative inline-flex items-center justify-center p-2.5 bg-white/10 hover:bg-white/20 text-white rounded-xl backdrop-blur-md transition-all active:scale-95"
              aria-label="View notifications"
            >
              <Bell className="w-5 h-5" />
              {effectiveUnreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[11px] font-bold text-white shadow">
                  {effectiveUnreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/member/profile"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/20 text-white font-medium rounded-xl text-sm backdrop-blur-md transition-all active:scale-95"
            >
              <User className="w-4 h-4" />
              <span>My Profile</span>
            </Link>
          </div>
        </div>
      </div>

      {/* SECTION I: Quick Actions Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 px-1">
          Quick Actions
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs font-semibold">
          <Link
            to="/member/profile"
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-700 hover:text-sky-700 border border-slate-200/60 transition-all text-center gap-1.5"
          >
            <Home className="w-4 h-4 text-sky-600" />
            <span>My Room</span>
          </Link>

          <Link
            to="/member/rent"
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200/60 transition-all text-center gap-1.5"
          >
            <Receipt className="w-4 h-4 text-emerald-600" />
            <span>Rent Status</span>
          </Link>

          <Link
            to="/member/payments"
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200/60 transition-all text-center gap-1.5"
          >
            <CreditCard className="w-4 h-4 text-indigo-600" />
            <span>Payments</span>
          </Link>

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-amber-50 text-slate-700 hover:text-amber-700 border border-slate-200/60 transition-all text-center gap-1.5"
          >
            <MessageSquareWarning className="w-4 h-4 text-amber-600" />
            <span>Raise Ticket</span>
          </button>

          <Link
            to="/member/announcements"
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-purple-50 text-slate-700 hover:text-purple-700 border border-slate-200/60 transition-all text-center gap-1.5"
          >
            <Megaphone className="w-4 h-4 text-purple-600" />
            <span>Notices</span>
          </Link>

          <Link
            to="/notifications"
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200/60 transition-all text-center gap-1.5"
          >
            <Bell className="w-4 h-4 text-rose-600" />
            <span>Alerts</span>
          </Link>

          <Link
            to="/member/profile"
            className="flex flex-col items-center justify-center p-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-slate-900 border border-slate-200/60 transition-all text-center gap-1.5 col-span-2 sm:col-span-1"
          >
            <User className="w-4 h-4 text-slate-600" />
            <span>Profile</span>
          </Link>
        </div>
      </div>

      {/* SECTION B: 6 High-Level Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Card 1: Assigned Room / My Room */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Assigned Room
              </span>
              <div className="p-2.5 rounded-xl bg-sky-50 text-sky-600">
                <Bed className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              {room.hasAssignment ? (
                <>
                  <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    Room {room.roomNumber} - Bed {room.bedNumber}
                  </div>
                  <div className="mt-2 text-xs text-slate-500 space-y-1">
                    <p className="flex items-center justify-between">
                      <span>Floor:</span>
                      <strong className="text-slate-700">{room.floorName} (Floor {room.floorNumber})</strong>
                    </p>
                    <p className="flex items-center justify-between">
                      <span>Sharing:</span>
                      <strong className="text-slate-700">{room.sharingType || "Standard Sharing"}</strong>
                    </p>
                    <p className="flex items-center justify-between pt-1 border-t border-slate-100 font-semibold text-slate-800">
                      <span>Monthly Rent:</span>
                      <span className="text-sky-700 font-bold">
                        ₹{room.agreedMonthlyRent.toLocaleString("en-IN")}
                      </span>
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-4 text-center text-sm text-slate-400">
                  <p className="font-semibold text-slate-600">No active bed assignment</p>
                  <p className="text-xs mt-1">Please contact PG management for room allocation</p>
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/profile"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center justify-between group"
            >
              <span>View room details</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Card 2: Rent Status / Monthly Rent */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Rent Status
              </span>
              <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-600">
                <Receipt className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-2xl font-extrabold text-slate-900 tracking-tight">
                    ₹{rent.outstandingBalance.toLocaleString("en-IN")}
                  </div>
                  <p className="text-[11px] text-slate-400 font-medium">Outstanding Balance</p>
                </div>
                <RentStatusBadge status={rent.status as any} />
              </div>
              <div className="mt-3 text-xs text-slate-500 space-y-1">
                <p className="flex items-center justify-between">
                  <span>Billing Period:</span>
                  <strong className="text-slate-700">{rent.billingPeriod}</strong>
                </p>
                <p className="flex items-center justify-between">
                  <span>Total Due:</span>
                  <strong className="text-slate-700">₹{rent.totalDue.toLocaleString("en-IN")}</strong>
                </p>
                <p className="flex items-center justify-between">
                  <span>Paid So Far:</span>
                  <strong className="text-emerald-700 font-semibold">
                    ₹{rent.amountPaid.toLocaleString("en-IN")}
                  </strong>
                </p>
                <p className="flex items-center justify-between">
                  <span>Due Date:</span>
                  <strong className="text-slate-700">{rent.dueDate}</strong>
                </p>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/rent"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center justify-between group"
            >
              <span>View rent breakdown</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Card 3: Latest Payment */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Latest Payment
              </span>
              <div className="p-2.5 rounded-xl bg-indigo-50 text-indigo-600">
                <CreditCard className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              {payment.hasPayment ? (
                <>
                  <div className="flex items-center justify-between">
                    <div className="text-2xl font-extrabold text-emerald-600 tracking-tight">
                      ₹{payment.amount.toLocaleString("en-IN")}
                    </div>
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Paid
                    </span>
                  </div>
                  <div className="mt-3 text-xs text-slate-500 space-y-1">
                    <p className="flex items-center justify-between">
                      <span>Method:</span>
                      <strong className="text-slate-700">{payment.paymentMethod}</strong>
                    </p>
                    <p className="flex items-center justify-between">
                      <span>Date:</span>
                      <strong className="text-slate-700">{payment.paymentDate}</strong>
                    </p>
                    <p className="flex items-center justify-between truncate">
                      <span>Ref:</span>
                      <strong className="text-slate-700 truncate max-w-[150px]">
                        {payment.transactionReference || "Direct Receipt"}
                      </strong>
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-4 text-center text-sm text-slate-400">
                  <p className="font-semibold text-slate-600">No recorded payments yet</p>
                  <p className="text-xs mt-1">Receipts will appear here after rent payment</p>
                </div>
              )}
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/payments"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center justify-between group"
            >
              <span>View payment receipts</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Card 4: My Complaints */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                My Complaints
              </span>
              <div className="p-2.5 rounded-xl bg-amber-50 text-amber-600">
                <MessageSquareWarning className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="flex items-baseline gap-2">
                <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                  {complaints.open}
                </div>
                <span className="text-xs font-bold text-amber-700 uppercase tracking-wide">
                  Open Tickets
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                  {complaints.open} Open
                </span>
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                  {complaints.inProgress} In Progress
                </span>
                <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                  {complaints.resolved} Resolved
                </span>
              </div>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/complaints"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center justify-between group"
            >
              <span>Manage tickets</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Card 5: Notices & Bulletins */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Notices & Bulletins
              </span>
              <div className="p-2.5 rounded-xl bg-purple-50 text-purple-600">
                <Megaphone className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {announcements.length} Active
              </div>
              <p className="mt-2 text-xs text-slate-500 line-clamp-2">
                {announcements[0]?.title || "No announcements currently broadcasted"}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/announcements"
              className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center justify-between group"
            >
              <span>Read notice board</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Card 6: Alerts & Updates */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                Alerts & Updates
              </span>
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-600">
                <Bell className="w-5 h-5" />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {effectiveUnreadCount} Unread
              </div>
              <p className="mt-2 text-xs text-slate-500">
                {effectiveUnreadCount === 0
                  ? "You are all caught up on alerts"
                  : `${effectiveUnreadCount} alert(s) requiring your attention`}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/notifications"
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center justify-between group"
            >
              <span>View notifications</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </div>

      {/* SECTION C & D: Accommodation & Rent Overview Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SECTION C: My Accommodation Card */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-sky-50 text-sky-600">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">My Accommodation</h2>
                  <p className="text-xs text-slate-400">Current room allocation & bed assignment</p>
                </div>
              </div>
              {room.hasAssignment && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Active</span>
                </span>
              )}
            </div>

            {room.hasAssignment ? (
              <div className="grid grid-cols-2 gap-4 text-sm mt-4">
                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className="text-xs text-slate-400 font-medium block">Property</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block truncate">
                    {room.propertyName || "StayNest – Bengaluru"}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className="text-xs text-slate-400 font-medium block">Floor</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                    {room.floorName} (Floor {room.floorNumber})
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className="text-xs text-slate-400 font-medium block">Room & Bed</span>
                  <span className="font-extrabold text-sky-700 text-base mt-0.5 block">
                    Room {room.roomNumber} · Bed {room.bedNumber}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className="text-xs text-slate-400 font-medium block">Sharing Type</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                    {room.sharingType || "Standard Sharing"}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className="text-xs text-slate-400 font-medium block">Monthly Rent</span>
                  <span className="font-extrabold text-emerald-700 text-base mt-0.5 block">
                    ₹{room.agreedMonthlyRent.toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className="text-xs text-slate-400 font-medium block">Allocated Since</span>
                  <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                    {room.startDate || "Active"}
                  </span>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-slate-400 space-y-2">
                <Bed className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
                <p className="font-bold text-slate-700">No active bed assignment</p>
                <p className="text-xs max-w-sm mx-auto text-slate-500">
                  You do not currently have an active room assignment. Contact PG operations to assign a room.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-end">
            <Link
              to="/member/profile"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 inline-flex items-center gap-1 group"
            >
              <span>View complete profile</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* SECTION D: Monthly Rent Overview */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600">
                  <Receipt className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Monthly Rent Overview</h2>
                  <p className="text-xs text-slate-400">Current invoice and payment status</p>
                </div>
              </div>
              <RentStatusBadge status={rent.status as any} />
            </div>

            {rent.hasRecord ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-xs text-slate-400 font-medium">Billing Period</span>
                    <p className="text-base font-bold text-slate-800">{rent.billingPeriod}</p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs text-slate-400 font-medium">Payment Due Date</span>
                    <p className="text-sm font-semibold text-slate-700 flex items-center gap-1 justify-end">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>{rent.dueDate}</span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 text-center">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[11px] text-slate-400 font-medium block">Total Billed</span>
                    <span className="font-extrabold text-slate-800 text-sm mt-0.5 block">
                      ₹{rent.totalDue.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-100">
                    <span className="text-[11px] text-emerald-700 font-medium block">Amount Paid</span>
                    <span className="font-extrabold text-emerald-700 text-sm mt-0.5 block">
                      ₹{rent.amountPaid.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-rose-50/60 border border-rose-100">
                    <span className="text-[11px] text-rose-700 font-medium block">Balance</span>
                    <span className="font-extrabold text-rose-700 text-sm mt-0.5 block">
                      ₹{rent.outstandingBalance.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-slate-400 space-y-2">
                <Receipt className="w-10 h-10 mx-auto text-slate-300 stroke-[1.5]" />
                <p className="font-bold text-slate-700">No rent record for this month</p>
                <p className="text-xs max-w-sm mx-auto text-slate-500">
                  Your monthly rent agreement is ₹{room.agreedMonthlyRent.toLocaleString("en-IN")}. Management generates rent records at the beginning of each billing cycle.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              Agreed Rate: ₹{room.agreedMonthlyRent.toLocaleString("en-IN")}/mo
            </span>
            <Link
              to="/member/rent"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1 group"
            >
              <span>View full rent ledger</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </div>

      {/* SECTION E: Recent Payment History Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Payment History</h2>
              <p className="text-xs text-slate-400">Latest 5 payment transactions & official receipts</p>
            </div>
          </div>
          <Link
            to="/member/payments"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1 group"
          >
            <span>View All Payments</span>
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </div>

        {displayPayments.length === 0 ? (
          <div className="py-10 text-center text-slate-400 space-y-1">
            <CreditCard className="w-9 h-9 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-semibold text-slate-700">No recorded payments found</p>
            <p className="text-xs text-slate-500">Your receipts will be displayed here once payments are recorded.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Reference / Receipt</th>
                  <th className="py-2.5 px-3">Billing Month</th>
                  <th className="py-2.5 px-3">Method</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {displayPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-3 text-slate-600 font-medium text-xs whitespace-nowrap">
                      {p.paymentDate}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-800 text-xs">
                      {p.transactionReference || `Receipt #${p.id}`}
                    </td>
                    <td className="py-3 px-3 text-slate-500 text-xs">
                      {p.billingPeriod || "N/A"}
                    </td>
                    <td className="py-3 px-3 text-slate-600 text-xs font-medium">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-bold">
                        {p.paymentMethod}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-extrabold text-slate-900 text-xs">
                      ₹{p.amount.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-3 text-xs">
                      {p.isReversed ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          Reversed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Success
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      {p.hasReceipt ? (
                        <button
                          onClick={() => handleDownloadReceipt(p.id)}
                          disabled={downloadingId === p.id}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors border border-indigo-200 disabled:opacity-50"
                        >
                          {downloadingId === p.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Download className="w-3.5 h-3.5" />
                          )}
                          <span>Receipt PDF</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 italic">No receipt</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* SECTION F: My Maintenance & Complaints */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
              <MessageSquareWarning className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Maintenance & Complaints</h2>
              <p className="text-xs text-slate-400">Track and report maintenance issues</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-lg text-xs transition-colors shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Raise Ticket</span>
            </button>
            <Link
              to="/member/complaints"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800 flex items-center gap-1 group"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {recentComplaints && recentComplaints.length > 0 ? (
          <div className="space-y-3">
            {recentComplaints.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200/80 text-slate-700">
                      {c.category}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900">{c.title}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        c.status === "OPEN"
                          ? "bg-amber-100 text-amber-800 border border-amber-200"
                          : c.status === "IN_PROGRESS"
                          ? "bg-blue-100 text-blue-800 border border-blue-200"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {c.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-1">{c.description}</p>
                  {c.latestUpdate && (
                    <p className="text-[11px] text-slate-500 italic">
                      Latest: &ldquo;{c.latestUpdate.comment}&rdquo; &bull; {c.latestUpdate.authorName} ({c.latestUpdate.authorRole})
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <span className="text-[11px] text-slate-400">
                    {new Date(c.createdAt).toLocaleDateString("en-IN")}
                  </span>
                  <Link
                    to="/member/complaints"
                    className="px-3 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-slate-400 space-y-1">
            <MessageSquareWarning className="w-8 h-8 mx-auto text-slate-300 stroke-[1.5]" />
            <p className="font-semibold text-slate-700">No maintenance complaints</p>
            <p className="text-xs text-slate-500">Everything in your accommodation is running smoothly!</p>
          </div>
        )}
      </div>

      {/* SECTION G & H: Community Bulletins & Notifications Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* SECTION G: Community Notice Board */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-purple-50 text-purple-600">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Community Notice Board</h2>
                  <p className="text-xs text-slate-400">Announcements from PG administration</p>
                </div>
              </div>
              <Link
                to="/member/announcements"
                className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1 group"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            {announcements.length === 0 ? (
              <div className="py-10 text-center text-slate-400 space-y-1">
                <Megaphone className="w-8 h-8 mx-auto text-slate-300 stroke-[1.5]" />
                <p className="font-semibold text-slate-700">No active notices</p>
                <p className="text-xs text-slate-500">Important community bulletins will be broadcasted here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {announcements.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-slate-100 bg-slate-50/70 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          item.priority === "URGENT" || item.priority === "HIGH"
                            ? "bg-rose-100 text-rose-700"
                            : item.priority === "NORMAL"
                            ? "bg-purple-100 text-purple-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {item.priority}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 line-clamp-2">{item.content}</p>
                    <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-3">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(item.createdAt).toLocaleDateString("en-IN")}</span>
                      </div>
                      {item.expiresAt && (
                        <span>Valid until {item.expiresAt}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100">
            <Link
              to="/member/announcements"
              className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center justify-between group"
            >
              <span>Browse notice archives</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* SECTION H: Recent Notifications */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-rose-50 text-rose-600">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Alerts & Notifications</h2>
                  <p className="text-xs text-slate-400">Account and operational updates</p>
                </div>
              </div>

              {effectiveUnreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {recentNotifications && recentNotifications.length > 0 ? (
              <div className="space-y-3">
                {recentNotifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3.5 rounded-xl border transition-colors ${
                      notif.isRead
                        ? "border-slate-100 bg-white"
                        : "border-sky-100 bg-sky-50/50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          {!notif.isRead && (
                            <span className="w-2 h-2 rounded-full bg-sky-500 flex-shrink-0" />
                          )}
                          <h4 className="text-xs font-bold text-slate-900">{notif.title}</h4>
                        </div>
                        <p className="text-xs text-slate-600 line-clamp-2 pl-4">
                          {notif.message}
                        </p>
                      </div>
                      <span className="text-[10px] text-slate-400 flex-shrink-0">
                        {new Date(notif.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center text-slate-400 space-y-1">
                <Bell className="w-8 h-8 mx-auto text-slate-300 stroke-[1.5]" />
                <p className="font-semibold text-slate-700">No alerts right now</p>
                <p className="text-xs text-slate-500">You are all caught up on your resident notifications.</p>
              </div>
            )}
          </div>

          <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-400">
              {effectiveUnreadCount} unread notification(s)
            </span>
            <Link
              to="/notifications"
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1 group"
            >
              <span>View notification center</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </div>

      {/* MODAL: Submit Maintenance Complaint */}
      {showCreateModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in"
        >
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 max-w-lg w-full p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-50 text-amber-600">
                  <MessageSquareWarning className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="ticket-modal-title" className="text-lg font-bold text-slate-900">Raise Maintenance Ticket</h3>
                  <p className="text-xs text-slate-400">Notify facility management of an issue</p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 min-w-[36px] min-h-[36px] flex items-center justify-center"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Issue Category
                </label>
                <select
                  value={createCategory}
                  onChange={(e) => setCreateCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                >
                  <option value="PLUMBING">Plumbing (Water, Taps, Leakage)</option>
                  <option value="ELECTRICAL">Electrical (Lights, Sockets, Fans)</option>
                  <option value="CARPENTRY">Carpentry (Doors, Wardrobe, Bed)</option>
                  <option value="CLEANING">Housekeeping & Cleaning</option>
                  <option value="APPLIANCE">Appliance (Geyser, Washing Machine)</option>
                  <option value="WIFI">Wi-Fi & Internet Connectivity</option>
                  <option value="SECURITY">Security & Access</option>
                  <option value="PEST_CONTROL">Pest Control</option>
                  <option value="OTHER">Other Issue</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Ticket Subject / Title
                </label>
                <input
                  type="text"
                  value={createTitle}
                  onChange={(e) => setCreateTitle(e.target.value)}
                  placeholder="e.g. Bathroom shower tap leaking"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Detailed Description
                </label>
                <textarea
                  value={createDescription}
                  onChange={(e) => setCreateDescription(e.target.value)}
                  rows={4}
                  placeholder="Describe the issue in detail, including its location in your room..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold transition-all shadow-sm disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Ticket</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
