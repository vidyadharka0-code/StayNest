import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { memberPortalService } from "../../services/memberPortal.service";
import { MemberDashboardData } from "../../types/memberPortal.types";
import { LoadingSpinner } from "../../components/common/LoadingSpinner";
import { ErrorState } from "../../components/common/ErrorState";
import { RentStatusBadge } from "../../components/rent/RentStatusBadge";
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
} from "lucide-react";

export const MemberDashboardPage: React.FC = () => {
  const [data, setData] = useState<MemberDashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  const { member, room, rent, payment, complaints, announcements, unreadNotificationsCount } = data;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-sky-900 via-sky-800 to-indigo-950 p-6 sm:p-8 text-white shadow-lg">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-sky-200 backdrop-blur-md mb-2">
              <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
              <span>StayNest Resident Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {member.fullName}
            </h1>
            <p className="text-sm sm:text-base text-sky-100/90 mt-1">
              {room.hasAssignment ? (
                <span>
                  Room <strong className="text-white">{room.roomNumber}</strong> · Bed{" "}
                  <strong className="text-white">{room.bedNumber}</strong> ({room.floorName})
                </span>
              ) : (
                <span className="text-amber-200">No active bed allocation assigned</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/member/complaints"
              className="inline-flex items-center gap-2 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-slate-900 font-semibold rounded-lg text-sm transition-colors shadow-sm"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Raise Ticket</span>
            </Link>
            <Link
              to="/member/profile"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-white font-medium rounded-lg text-sm backdrop-blur-md transition-colors"
            >
              <User className="w-4 h-4" />
              <span>My Profile</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 6 High-Level Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {/* Card 1: Room & Bed */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Assigned Room
            </span>
            <div className="p-2 rounded-lg bg-sky-50 text-sky-600">
              <Bed className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            {room.hasAssignment ? (
              <>
                <div className="text-2xl font-bold text-slate-900">
                  Room {room.roomNumber} - Bed {room.bedNumber}
                </div>
                <div className="mt-1 text-xs text-slate-500 space-y-0.5">
                  <p>Floor: {room.floorName}</p>
                  <p>Sharing: {room.sharingType || "Standard"}</p>
                  <p className="font-medium text-slate-700">
                    Monthly Rent: ₹{room.agreedMonthlyRent.toLocaleString("en-IN")}
                  </p>
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-500 py-2">No active room assignment</div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/profile"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <span>View room details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Card 2: Current Rent Status */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Rent Status ({rent.billingPeriod})
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 text-emerald-600">
              <Receipt className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-slate-900">
                ₹{rent.outstandingBalance.toLocaleString("en-IN")}
              </span>
              <RentStatusBadge status={rent.status as any} />
            </div>
            <div className="mt-1 text-xs text-slate-500 space-y-0.5">
              <p>Total Due: ₹{rent.totalDue.toLocaleString("en-IN")}</p>
              <p>Paid So Far: ₹{rent.amountPaid.toLocaleString("en-IN")}</p>
              <p>Due Date: {rent.dueDate}</p>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/rent"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <span>View rent breakdown</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Card 3: Latest Payment */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Latest Payment
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 text-indigo-600">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            {payment.hasPayment ? (
              <>
                <div className="text-2xl font-bold text-emerald-600">
                  ₹{payment.amount.toLocaleString("en-IN")}
                </div>
                <div className="mt-1 text-xs text-slate-500 space-y-0.5">
                  <p>Method: {payment.paymentMethod}</p>
                  <p>Date: {payment.paymentDate}</p>
                  <p className="truncate">Ref: {payment.transactionReference || "Direct Cash"}</p>
                </div>
              </>
            ) : (
              <div className="text-sm text-slate-500 py-2">No recorded payments yet</div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/payments"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <span>View payment receipts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Card 4: Maintenance Tickets */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              My Complaints
            </span>
            <div className="p-2 rounded-lg bg-amber-50 text-amber-600">
              <MessageSquareWarning className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">{complaints.total}</div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-amber-50 text-amber-700 font-semibold border border-amber-200">
                {complaints.open} Open
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200">
                {complaints.inProgress} In Progress
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                {complaints.resolved} Resolved
              </span>
            </div>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/complaints"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <span>Manage tickets</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Card 5: Announcements */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Notices & Bulletins
            </span>
            <div className="p-2 rounded-lg bg-purple-50 text-purple-600">
              <Megaphone className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">{announcements.length} Active</div>
            <p className="mt-1 text-xs text-slate-500 line-clamp-2">
              {announcements[0]?.title || "No current PG announcements posted"}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/member/announcements"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <span>Read notice board</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Card 6: Notifications */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm hover:shadow transition-shadow">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Alerts & Updates
            </span>
            <div className="p-2 rounded-lg bg-rose-50 text-rose-600">
              <Bell className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-bold text-slate-900">
              {unreadNotificationsCount} Unread
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {unreadNotificationsCount === 0
                ? "You are all caught up on alerts"
                : `${unreadNotificationsCount} new alert(s) requiring your attention`}
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              to="/notifications"
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <span>View notifications</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Community Notice Board Widget */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-purple-600" />
            <h2 className="text-lg font-bold text-slate-900">Community Notice Board</h2>
          </div>
          <Link
            to="/member/announcements"
            className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {announcements.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No active announcements</p>
        ) : (
          <div className="space-y-3">
            {announcements.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900">{item.title}</h3>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.priority === "URGENT" || item.priority === "HIGH"
                        ? "bg-rose-100 text-rose-700"
                        : "bg-purple-100 text-purple-700"
                    }`}
                  >
                    {item.priority}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 line-clamp-2">{item.content}</p>
                <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-2">
                  <Calendar className="w-3 h-3" />
                  <span>{new Date(item.createdAt).toLocaleDateString("en-IN")}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
