import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { LoginPage } from '../pages/LoginPage';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { DashboardPlaceholderPage } from '../pages/DashboardPlaceholderPage';
import { FloorsPage } from '../pages/FloorsPage';
import { RoomDetailsPage } from '../pages/RoomDetailsPage';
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
        
        {/* Phase 7B Floor & Room Inventory Routes */}
        <Route path="floors" element={<FloorsPage />} />
        <Route path="floors/:floorId" element={<FloorsPage />} />
        <Route path="rooms/:roomId" element={<RoomDetailsPage />} />
        <Route path="rooms" element={<Navigate to="/floors" replace />} />

        {/* Future placeholder sub-routes */}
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
