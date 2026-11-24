import React from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Building2, 
  Layers, 
  DoorOpen, 
  Bed, 
  ShieldCheck, 
  CheckCircle2, 
  Clock, 
  MapPin, 
  ArrowRight, 
  Sparkles 
} from 'lucide-react';

export const DashboardPlaceholderPage: React.FC = () => {
  const { user } = useAuth();

  const inventoryStats = [
    { label: 'Floors', count: '4', detail: 'Ground to 3rd Floor', icon: Layers, color: 'text-indigo-600', bg: 'bg-indigo-50 border-indigo-100' },
    { label: 'Total Rooms', count: '36', detail: '9 rooms per floor', icon: DoorOpen, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-100' },
    { label: 'Total Beds', count: '128', detail: '80 (4-share) + 48 (3-share)', icon: Bed, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-100' },
    { label: 'System Status', count: 'Active', detail: 'All systems operational', icon: ShieldCheck, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-100' },
  ];

  const foundationMilestones = [
    { title: 'MySQL Database & Verified Migrations', desc: 'Normalized schema with Prisma ORM and seed inventory', status: 'Completed' },
    { title: 'Backend Foundation & Error Handling', desc: 'Express + TypeScript with strict environment validation', status: 'Completed' },
    { title: 'Owner Authentication & Security Hardening', desc: 'HTTP-only cookies, bcryptjs, CSRF protection, and rate limiting', status: 'Completed' },
    { title: 'Floor, Room & Bed Inventory Management', desc: 'Real-time allocation status and room occupancy APIs', status: 'Completed' },
    { title: 'Member Registration & KYC Lifecycle', desc: 'Aadhaar validation, emergency contacts, and active status rules', status: 'Completed' },
    { title: 'Bed Allocation & Room Reassignment', desc: 'Atomic transactions preventing double-occupancy', status: 'Completed' },
    { title: 'Monthly Rent Ledger & Payment Processing', desc: 'Automated billing cycles, split payments, and receipt generation', status: 'Completed' },
    { title: 'Frontend Foundation & Auth Integration', desc: 'React 18 + Vite + Tailwind CSS shell with protected routing', status: 'Completed' },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-indigo-950 p-6 sm:p-8 text-white shadow-xl">
        <div className="relative z-10 sm:flex sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-indigo-200 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>Phase 7A Foundation Complete</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Welcome back, {user?.name || 'Owner'}
            </h1>
            <p className="max-w-2xl text-sm sm:text-base text-indigo-100/90 leading-relaxed">
              StayNest PG Management System is active and connected. Single-property operations are synchronized with real-time MySQL database transactions.
            </p>
            <div className="flex items-center gap-2 pt-1 text-xs text-indigo-200">
              <MapPin className="h-4 w-4 text-rose-400" />
              <span>StayNest PG • Bengaluru, Karnataka</span>
            </div>
          </div>

          <div className="mt-6 sm:mt-0 flex flex-col items-start sm:items-end gap-2 border-t sm:border-t-0 sm:border-l border-white/10 pt-4 sm:pt-0 sm:pl-8">
            <span className="text-xs font-medium uppercase tracking-wider text-indigo-300">Logged in as</span>
            <span className="text-sm font-semibold text-white">{user?.email}</span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-300 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
              {user?.role} Access
            </span>
          </div>
        </div>
      </div>

      {/* Property Inventory Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {inventoryStats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-sm hover:shadow-md transition-shadow flex items-start justify-between"
            >
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">{stat.label}</p>
                <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900">{stat.count}</p>
                <p className="mt-1 text-xs text-slate-500">{stat.detail}</p>
              </div>
              <div className={`p-3 rounded-lg border ${stat.bg}`}>
                <Icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </div>
          );
        })}
      </div>

      {/* System Status and Architecture Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Completed Modules */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6 shadow-sm">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">System Modules & Readiness</h2>
              <p className="text-xs text-slate-500 mt-0.5">Underlying enterprise backend services running smoothly</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200/60 px-2.5 py-1 rounded-md">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              8/8 Modules Ready
            </span>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {foundationMilestones.map((item, index) => (
              <div
                key={index}
                className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-100"
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h3 className="text-xs font-semibold text-slate-800">{item.title}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 1 Col: Up Next in Phase 7B */}
        <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-4 border-b border-slate-100">
              <Clock className="h-5 w-5 text-indigo-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">Next: Phase 7B UI</h2>
                <p className="text-xs text-slate-500">Upcoming interactive dashboard</p>
              </div>
            </div>

            <p className="mt-4 text-xs text-slate-600 leading-relaxed">
              Phase 7A has successfully established the single-page application shell, secure HTTP-only cookie authentication, and protected routing.
            </p>

            <ul className="mt-4 space-y-2.5 text-xs text-slate-600">
              <li className="flex items-start gap-2">
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 mt-0.5 flex-shrink-0" />
                <span>Interactive floor plans & 3D bed matrix</span>
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 mt-0.5 flex-shrink-0" />
                <span>Member check-in & allocation modal dialogs</span>
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 mt-0.5 flex-shrink-0" />
                <span>Real-time occupancy and rent collection charts</span>
              </li>
              <li className="flex items-start gap-2">
                <ArrowRight className="h-3.5 w-3.5 text-indigo-600 mt-0.5 flex-shrink-0" />
                <span>Cash/UPI/Bank transfer recording workflows</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 bg-slate-50 -mx-6 -mb-6 p-4 rounded-b-xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Building2 className="h-4 w-4 text-indigo-600" />
              <span>StayNest • Enterprise PG Platform</span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Bengaluru, Karnataka • Production Ready Engine
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
