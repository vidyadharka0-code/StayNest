import React, { useState } from "react";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import { NotificationBadge } from "../components/notifications/NotificationBadge";
import {
  LayoutDashboard,
  BedDouble,
  Users,
  Receipt,
  CreditCard,
  MessageSquareWarning,
  Megaphone,
  Bell,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";

export const DashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isOwner = user?.role === "OWNER";

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const ownerNavItems = [
    { label: "Dashboard", path: "/", icon: LayoutDashboard, ready: true },
    { label: "Floor & Rooms", path: "/floors", icon: BedDouble, ready: true },
    { label: "Members", path: "/members", icon: Users, ready: true },
    { label: "Rent Bills", path: "/rent", icon: Receipt, ready: true },
    { label: "Payments", path: "/payments", icon: CreditCard, ready: true },
    { label: "Complaints", path: "/complaints", icon: MessageSquareWarning, ready: true },
    { label: "Announcements", path: "/announcements", icon: Megaphone, ready: true },
    {
      label: "Notifications",
      path: "/notifications",
      icon: Bell,
      ready: true,
      badge: unreadCount,
    },
    { label: "Settings", path: "/settings", icon: Settings, ready: false },
  ];

  const memberNavItems = [
    { label: "Dashboard", path: "/member/dashboard", icon: LayoutDashboard, ready: true },
    { label: "My Profile", path: "/member/profile", icon: Users, ready: true },
    { label: "Rent Status", path: "/member/rent", icon: Receipt, ready: true },
    { label: "Payment History", path: "/member/payments", icon: CreditCard, ready: true },
    { label: "Complaints", path: "/member/complaints", icon: MessageSquareWarning, ready: true },
    { label: "Announcements", path: "/member/announcements", icon: Megaphone, ready: true },
    {
      label: "Notifications",
      path: "/notifications",
      icon: Bell,
      ready: true,
      badge: unreadCount,
    },
  ];

  const navItems = isOwner ? ownerNavItems : memberNavItems;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      {/* Skip to Main Content Link (WCAG 2.2 AA) */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-sky-600 focus:text-white focus:rounded-lg focus:shadow-xl focus:ring-2 focus:ring-sky-400 focus:outline-none text-sm font-semibold transition-all"
      >
        Skip to main content
      </a>

      {/* Mobile Top Header */}
      <div className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center font-bold text-slate-900 text-lg shadow-sm">
            S
          </div>
          <span className="font-bold text-lg tracking-tight">StayNest</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate("/notifications")}
            className="relative p-2.5 rounded-lg hover:bg-slate-800 text-slate-300 min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors"
            aria-label="View notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <NotificationBadge
                count={unreadCount}
                className="absolute top-1.5 right-1.5"
              />
            )}
          </button>

          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2.5 rounded-lg hover:bg-slate-800 text-slate-300 min-w-[44px] min-h-[44px] flex items-center justify-center transition-colors"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`${
          mobileMenuOpen ? "block" : "hidden"
        } md:block md:w-64 bg-slate-900 text-slate-300 flex-shrink-0 border-r border-slate-800 flex flex-col justify-between`}
      >
        <div>
          {/* Brand Logo Header */}
          <div className="hidden md:flex items-center gap-3 px-6 py-5 border-b border-slate-800">
            <div className="w-9 h-9 rounded-lg bg-sky-500 flex items-center justify-center font-black text-slate-900 text-xl shadow-inner">
              S
            </div>
            <div>
              <h1 className="font-bold text-white text-lg tracking-tight">StayNest</h1>
              <p className="text-xs text-slate-400">
                {isOwner ? "Bengaluru PG Manager" : "PG Resident Portal"}
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.label}
                  to={item.path}
                  end={item.path === "/"}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-sky-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white hover:bg-slate-800/60"
                    }`
                  }
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.badge !== undefined && item.badge > 0 && (
                      <NotificationBadge count={item.badge} />
                    )}
                    {!item.ready && (
                      <span className="text-[10px] font-semibold bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded border border-slate-700">
                        Soon
                      </span>
                    )}
                  </div>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer / User Badge & Logout */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/40">
          <div className="flex items-center justify-between mb-3 px-1">
            <div className="min-w-0 pr-2">
              <p className="text-xs font-semibold text-white truncate">
                {user?.name || (isOwner ? "PG Owner" : "Resident")}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{user?.email}</p>
            </div>
            <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/10 text-sky-400 border border-sky-500/20">
              {user?.role || "MEMBER"}
            </span>
          </div>
          <button
            onClick={handleLogout}
            disabled={isLoggingOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors border border-slate-800"
          >
            <LogOut className="w-4 h-4" />
            <span>{isLoggingOut ? "Signing out..." : "Sign Out"}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
          <React.Suspense
            fallback={
              <div className="p-8 flex items-center justify-center min-h-[400px]">
                <div className="w-8 h-8 border-4 border-sky-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            }
          >
            <Outlet />
          </React.Suspense>
        </main>
      </div>
    </div>
  );
};
