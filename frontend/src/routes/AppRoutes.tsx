import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { LoginPage } from '../pages/LoginPage';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { DashboardPlaceholderPage } from '../pages/DashboardPlaceholderPage';
import { NotFoundPage } from '../pages/NotFoundPage';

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

      {/* Protected Routes: Authenticated Owner Only */}
      <Route
        path="/"
        element={
          <ProtectedRoute allowedRoles={['OWNER']}>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPlaceholderPage />} />
        {/* Placeholder sub-routes for sidebar navigation items */}
        <Route path="floors" element={<DashboardPlaceholderPage />} />
        <Route path="rooms" element={<DashboardPlaceholderPage />} />
        <Route path="beds" element={<DashboardPlaceholderPage />} />
        <Route path="members" element={<DashboardPlaceholderPage />} />
        <Route path="allocations" element={<DashboardPlaceholderPage />} />
        <Route path="rent" element={<DashboardPlaceholderPage />} />
        <Route path="payments" element={<DashboardPlaceholderPage />} />
        <Route path="reports" element={<DashboardPlaceholderPage />} />
        <Route path="settings" element={<DashboardPlaceholderPage />} />
      </Route>

      {/* 404 Catch-All Route */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
};
