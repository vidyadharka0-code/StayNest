import React, { Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { useAuth } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { MemberLoginPage } from '../pages/member/MemberLoginPage';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { DashboardPlaceholderPage } from '../pages/DashboardPlaceholderPage';
import { NotFoundPage } from '../pages/NotFoundPage';

// Route-level code splitting
const OpeningPage = React.lazy(() => import('../pages/OpeningPage').then(m => ({ default: m.OpeningPage })));
const MemberActivatePage = React.lazy(() => import('../pages/member/MemberActivatePage').then(m => ({ default: m.MemberActivatePage })));
const MemberForgotPasswordPage = React.lazy(() => import('../pages/member/MemberForgotPasswordPage').then(m => ({ default: m.MemberForgotPasswordPage })));
const MemberResetPasswordPage = React.lazy(() => import('../pages/member/MemberResetPasswordPage').then(m => ({ default: m.MemberResetPasswordPage })));
const FloorsPage = React.lazy(() => import('../pages/FloorsPage').then(m => ({ default: m.FloorsPage })));
const RoomDetailsPage = React.lazy(() => import('../pages/RoomDetailsPage').then(m => ({ default: m.RoomDetailsPage })));
const MembersPage = React.lazy(() => import('../pages/MembersPage').then(m => ({ default: m.MembersPage })));
const RegisterMemberPage = React.lazy(() => import('../pages/RegisterMemberPage').then(m => ({ default: m.RegisterMemberPage })));
const MemberProfilePage = React.lazy(() => import('../pages/MemberProfilePage').then(m => ({ default: m.MemberProfilePage })));
const EditMemberPage = React.lazy(() => import('../pages/EditMemberPage').then(m => ({ default: m.EditMemberPage })));
const RentDashboardPage = React.lazy(() => import('../pages/RentDashboardPage').then(m => ({ default: m.RentDashboardPage })));
const RentRecordsPage = React.lazy(() => import('../pages/RentRecordsPage').then(m => ({ default: m.RentRecordsPage })));
const RentDetailsPage = React.lazy(() => import('../pages/RentDetailsPage').then(m => ({ default: m.RentDetailsPage })));
const GenerateRentPage = React.lazy(() => import('../pages/GenerateRentPage').then(m => ({ default: m.GenerateRentPage })));
const PaymentsPage = React.lazy(() => import('../pages/PaymentsPage').then(m => ({ default: m.PaymentsPage })));
const PaymentDetailsPage = React.lazy(() => import('../pages/PaymentDetailsPage').then(m => ({ default: m.PaymentDetailsPage })));
const ComplaintsPage = React.lazy(() => import('../pages/ComplaintsPage').then(m => ({ default: m.ComplaintsPage })));
const ComplaintDetailsPage = React.lazy(() => import('../pages/ComplaintDetailsPage').then(m => ({ default: m.ComplaintDetailsPage })));
const AnnouncementsPage = React.lazy(() => import('../pages/AnnouncementsPage').then(m => ({ default: m.AnnouncementsPage })));
const MemberAnnouncementsPage = React.lazy(() => import('../pages/MemberAnnouncementsPage').then(m => ({ default: m.MemberAnnouncementsPage })));
const NotificationsPage = React.lazy(() => import('../pages/NotificationsPage').then(m => ({ default: m.NotificationsPage })));
const MemberDashboardPage = React.lazy(() => import('../pages/member/MemberDashboardPage').then(m => ({ default: m.MemberDashboardPage })));
const MemberProfileViewPage = React.lazy(() => import('../pages/member/MemberProfileViewPage').then(m => ({ default: m.MemberProfileViewPage })));
const MemberRentPage = React.lazy(() => import('../pages/member/MemberRentPage').then(m => ({ default: m.MemberRentPage })));
const MemberPaymentsPage = React.lazy(() => import('../pages/member/MemberPaymentsPage').then(m => ({ default: m.MemberPaymentsPage })));
const MemberComplaintsPage = React.lazy(() => import('../pages/member/MemberComplaintsPage').then(m => ({ default: m.MemberComplaintsPage })));

const RootIndexRedirect: React.FC = () => {
  const { user } = useAuth();
  if (user?.role === 'MEMBER') {
    return <Navigate to="/member/dashboard" replace />;
  }
  return <DashboardPlaceholderPage />;
};

const MainLayoutRoute: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <LoadingSpinner size="lg" message="Loading StayNest..." />
      </div>
    );
  }

  // If at root "/" and not authenticated, render the full-screen OpeningPage directly
  if (location.pathname === "/" && !isAuthenticated) {
    return <OpeningPage />;
  }

  // Otherwise, protect the route and render DashboardLayout
  return (
    <ProtectedRoute>
      <DashboardLayout />
    </ProtectedRoute>
  );
};

export const AppRoutes: React.FC = () => {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-950">
          <LoadingSpinner size="lg" message="Loading StayNest..." />
        </div>
      }
    >
      <Routes>
      {/* Public Route: Owner Login */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
          </PublicRoute>
        }
      />

      {/* Public Route: Resident Member Login */}
      <Route
        path="/member/login"
        element={
          <PublicRoute>
            <MemberLoginPage />
          </PublicRoute>
        }
      />

      {/* Public Route: Member Account Activation */}
      <Route
        path="/member/activate"
        element={
          <PublicRoute>
            <MemberActivatePage />
          </PublicRoute>
        }
      />

      {/* Public Route: Member Forgot Password */}
      <Route
        path="/member/forgot-password"
        element={
          <PublicRoute>
            <MemberForgotPasswordPage />
          </PublicRoute>
        }
      />

      {/* Public Route: Member Reset Password */}
      <Route
        path="/member/reset-password"
        element={
          <PublicRoute>
            <MemberResetPasswordPage />
          </PublicRoute>
        }
      />

      {/* Protected Routes: Authenticated Users (Owner, Manager, Staff, Member) or Opening Page at "/" */}
      <Route
        path="/"
        element={<MainLayoutRoute />}
      >
        {/* Universal Authenticated Routes */}
        <Route index element={<RootIndexRedirect />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="member/announcements" element={<MemberAnnouncementsPage />} />

        {/* Member-Only Self-Service Routes */}
        <Route element={<ProtectedRoute allowedRoles={['MEMBER']} />}>
          <Route path="member/dashboard" element={<MemberDashboardPage />} />
          <Route path="member/profile" element={<MemberProfileViewPage />} />
          <Route path="member/rent" element={<MemberRentPage />} />
          <Route path="member/payments" element={<MemberPaymentsPage />} />
          <Route path="member/complaints" element={<MemberComplaintsPage />} />
        </Route>

        {/* Owner-Only Routes */}
        <Route
          element={<ProtectedRoute allowedRoles={['OWNER']} />}
        >
          {/* Phase 7B Floor & Room Inventory Routes */}
          <Route path="floors" element={<FloorsPage />} />
          <Route path="floors/:floorId" element={<FloorsPage />} />
          <Route path="rooms/:roomId" element={<RoomDetailsPage />} />
          <Route path="rooms" element={<Navigate to="/floors" replace />} />

          {/* Phase 7C Member Management Routes */}
          <Route path="members" element={<MembersPage />} />
          <Route path="members/new" element={<RegisterMemberPage />} />
          <Route path="members/:memberId" element={<MemberProfilePage />} />
          <Route path="members/:memberId/edit" element={<EditMemberPage />} />

          {/* Phase 7D Rent Management Routes */}
          <Route path="rent" element={<RentDashboardPage />} />
          <Route path="rent/records" element={<RentRecordsPage />} />
          <Route path="rent/records/:rentId" element={<RentDetailsPage />} />
          <Route path="rent/generate" element={<GenerateRentPage />} />

          {/* Phase 7E Payment Collection Routes */}
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="payments/:paymentId" element={<PaymentDetailsPage />} />

          {/* Phase 7F Complaints & Maintenance Management Routes */}
          <Route path="complaints" element={<ComplaintsPage />} />
          <Route path="complaints/:complaintId" element={<ComplaintDetailsPage />} />

          {/* Phase 7G Owner Announcements Management Route */}
          <Route path="announcements" element={<AnnouncementsPage />} />

          {/* Placeholder sub-routes */}
          <Route path="allocations" element={<DashboardPlaceholderPage />} />
          <Route path="reports" element={<DashboardPlaceholderPage />} />
          <Route path="settings" element={<DashboardPlaceholderPage />} />
        </Route>
      </Route>

      {/* 404 Catch-All Route */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </Suspense>
  );
};
