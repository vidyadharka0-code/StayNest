import React, { useState, useEffect, useCallback } from 'react';
import { announcementService } from '../services/announcement.service';
import {
  AnnouncementDto,
  AnnouncementMetricsDto,
  AnnouncementPriority,
  CreateAnnouncementPayload,
  UpdateAnnouncementPayload,
} from '../types/announcement.types';
import { AnnouncementSummaryCards } from '../components/announcements/AnnouncementSummaryCards';
import { AnnouncementFilters } from '../components/announcements/AnnouncementFilters';
import { AnnouncementCard } from '../components/announcements/AnnouncementCard';
import { AnnouncementFormDialog } from '../components/announcements/AnnouncementFormDialog';
import { AnnouncementDeleteDialog } from '../components/announcements/AnnouncementDeleteDialog';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Megaphone, Plus, AlertCircle, CheckCircle2 } from 'lucide-react';

export const AnnouncementsPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<AnnouncementDto[]>([]);
  const [metrics, setMetrics] = useState<AnnouncementMetricsDto | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Filters & Pagination
  const [search, setSearch] = useState<string>('');
  const [priority, setPriority] = useState<AnnouncementPriority | ''>('');
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'EXPIRED'>('ALL');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Dialog states
  const [formDialogOpen, setFormDialogOpen] = useState<boolean>(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementDto | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [announcementToDelete, setAnnouncementToDelete] = useState<AnnouncementDto | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  const fetchAnnouncements = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await announcementService.listAnnouncements({
        page,
        limit: 10,
        search: search || undefined,
        priority: priority || undefined,
        status: status,
      });

      if (res.data) {
        setAnnouncements(res.data.records);
        setMetrics(res.data.metrics);
        setTotalPages(res.data.pagination.totalPages);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load announcements');
    } finally {
      setIsLoading(false);
    }
  }, [page, search, priority, status]);

  useEffect(() => {
    fetchAnnouncements();
  }, [fetchAnnouncements]);

  const handleResetFilters = () => {
    setSearch('');
    setPriority('');
    setStatus('ALL');
    setPage(1);
  };

  const handleOpenCreateDialog = () => {
    setSelectedAnnouncement(null);
    setFormDialogOpen(true);
  };

  const handleOpenEditDialog = (announcement: AnnouncementDto) => {
    setSelectedAnnouncement(announcement);
    setFormDialogOpen(true);
  };

  const handleOpenDeleteDialog = (announcement: AnnouncementDto) => {
    setAnnouncementToDelete(announcement);
    setDeleteDialogOpen(true);
  };

  const handleFormSubmit = async (
    payload: CreateAnnouncementPayload | UpdateAnnouncementPayload
  ) => {
    setIsSubmitting(true);
    try {
      if (selectedAnnouncement) {
        await announcementService.update(selectedAnnouncement.id, payload);
        setSuccessMessage('Announcement updated successfully!');
      } else {
        await announcementService.create(payload as CreateAnnouncementPayload);
        setSuccessMessage('Announcement broadcasted successfully!');
      }
      setTimeout(() => setSuccessMessage(null), 4000);
      await fetchAnnouncements();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (announcement: AnnouncementDto) => {
    try {
      const willBeActive = announcement.status !== 'ACTIVE';
      await announcementService.updateStatus(announcement.id, willBeActive);
      setSuccessMessage(
        willBeActive
          ? 'Announcement reactivated successfully!'
          : 'Announcement deactivated successfully!'
      );
      setTimeout(() => setSuccessMessage(null), 4000);
      await fetchAnnouncements();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to toggle status');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!announcementToDelete) return;
    setIsDeleting(true);
    try {
      await announcementService.delete(announcementToDelete.id);
      setDeleteDialogOpen(false);
      setAnnouncementToDelete(null);
      setSuccessMessage('Announcement deleted successfully!');
      setTimeout(() => setSuccessMessage(null), 4000);
      await fetchAnnouncements();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to delete announcement');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Megaphone className="w-6 h-6 text-indigo-600" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Announcements & Broadcasts
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Create, manage, and broadcast property announcements, maintenance alerts, and PG notices.
          </p>
        </div>

        <button
          onClick={handleOpenCreateDialog}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-all focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1"
        >
          <Plus className="w-4 h-4" />
          <span>New Announcement</span>
        </button>
      </div>

      {/* Success Notification Banner */}
      {successMessage && (
        <div className="p-4 mb-6 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-sm text-emerald-800 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {/* Error Alert Banner */}
      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-sm text-red-800">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <AnnouncementSummaryCards metrics={metrics} isLoading={isLoading} />

      {/* Filter Controls */}
      <AnnouncementFilters
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        priority={priority}
        onPriorityChange={(val) => {
          setPriority(val);
          setPage(1);
        }}
        status={status}
        onStatusChange={(val) => {
          setStatus(val);
          setPage(1);
        }}
        onReset={handleResetFilters}
      />

      {/* Announcements Content List */}
      {isLoading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" message="Loading announcements..." />
        </div>
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No announcements found"
          description={
            search || priority || status !== 'ALL'
              ? 'No announcements match your search or filter criteria. Try resetting filters.'
              : 'You have not published any announcements yet. Create one to inform your residents.'
          }
          actionText={search || priority || status !== 'ALL' ? 'Reset Filters' : 'New Announcement'}
          onAction={search || priority || status !== 'ALL' ? handleResetFilters : handleOpenCreateDialog}
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              isOwnerView={true}
              onEdit={handleOpenEditDialog}
              onToggleStatus={handleToggleStatus}
              onDelete={handleOpenDeleteDialog}
            />
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4 border-t border-slate-200 text-sm text-slate-600">
              <div>
                Page <span className="font-bold text-slate-900">{page}</span> of{' '}
                <span className="font-bold text-slate-900">{totalPages}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-medium hover:bg-slate-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <AnnouncementFormDialog
        isOpen={formDialogOpen}
        onClose={() => setFormDialogOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={selectedAnnouncement}
        isSubmitting={isSubmitting}
      />

      {/* Delete Confirmation Dialog */}
      <AnnouncementDeleteDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        announcement={announcementToDelete}
        isDeleting={isDeleting}
      />
    </div>
  );
};
