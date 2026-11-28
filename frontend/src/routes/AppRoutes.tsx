import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { useAuth } from '../context/AuthContext';
import { LoginPage } from '../pages/LoginPage';
import { OpeningPage } from '../pages/OpeningPage';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { DashboardPlaceholderPage } from '../pages/DashboardPlaceholderPage';
import { FloorsPage } from '../pages/FloorsPage';
import { RoomDetailsPage } from '../pages/RoomDetailsPage';
import { MembersPage } from '../pages/MembersPage';
import { RegisterMemberPage } from '../pages/RegisterMemberPage';
import { MemberProfilePage } from '../pages/MemberProfilePage';
import { EditMemberPage } from '../pages/EditMemberPage';
import { RentDashboardPage } from '../pages/RentDashboardPage';
import { RentRecordsPage } from '../pages/RentRecordsPage';
import { RentDetailsPage } from '../pages/RentDetailsPage';
import { GenerateRentPage } from '../pages/GenerateRentPage';
import { PaymentsPage } from '../pages/PaymentsPage';
import { PaymentDetailsPage } from '../pages/PaymentDetailsPage';
import { ComplaintsPage } from '../pages/ComplaintsPage';
import { ComplaintDetailsPage } from '../pages/ComplaintDetailsPage';
import { AnnouncementsPage } from '../pages/AnnouncementsPage';
import { MemberAnnouncementsPage } from '../pages/MemberAnnouncementsPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { MemberDashboardPage } from '../pages/member/MemberDashboardPage';
import { MemberProfileViewPage } from '../pages/member/MemberProfileViewPage';
import { MemberRentPage } from '../pages/member/MemberRentPage';
import { MemberPaymentsPage } from '../pages/member/MemberPaymentsPage';
import { MemberComplaintsPage } from '../pages/member/MemberComplaintsPage';
import { NotFoundPage } from '../pages/NotFoundPage';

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
    <Routes>
      {/* Public Route: Login */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <LoginPage />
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
  );
};
