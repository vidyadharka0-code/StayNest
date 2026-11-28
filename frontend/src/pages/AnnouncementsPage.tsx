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
import { AnnouncementReactivateDialog } from '../components/announcements/AnnouncementReactivateDialog';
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
  const [status, setStatus] = useState<'ALL' | 'ACTIVE' | 'EXPIRED' | 'ARCHIVED' | 'DEACTIVATED'>('ALL');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);

  // Dialog states
  const [formDialogOpen, setFormDialogOpen] = useState<boolean>(false);
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<AnnouncementDto | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState<boolean>(false);
  const [announcementToDelete, setAnnouncementToDelete] = useState<AnnouncementDto | null>(null);
  const [reactivateDialogOpen, setReactivateDialogOpen] = useState<boolean>(false);
  const [announcementToReactivate, setAnnouncementToReactivate] = useState<AnnouncementDto | null>(null);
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
      const willBeActive = announcement.status !== 'ACTIVE' && !announcement.isActive;

      if (willBeActive) {
        const todayISTStr = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date());

        const expStr = announcement.expiresAt ? announcement.expiresAt.split('T')[0] : null;
        const origExpStr = announcement.originalExpiresAt ? announcement.originalExpiresAt.split('T')[0] : null;

        // If naturally expired or original expiration has already passed, require owner to select a new expiration date
        const needsNewDate =
          (!announcement.isDeactivated && expStr !== null && expStr < todayISTStr) ||
          (announcement.isDeactivated && origExpStr !== null && origExpStr < todayISTStr);

        if (needsNewDate) {
          setAnnouncementToReactivate(announcement);
          setReactivateDialogOpen(true);
          return;
        }
      }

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

  const handleReactivateConfirm = async (newExpiresAt: string) => {
    if (!announcementToReactivate) return;
    setIsSubmitting(true);
    try {
      await announcementService.updateStatus(announcementToReactivate.id, true, newExpiresAt);
      setReactivateDialogOpen(false);
      setAnnouncementToReactivate(null);
      setSuccessMessage('Announcement reactivated with new expiration date!');
      setTimeout(() => setSuccessMessage(null), 4000);
      await fetchAnnouncements();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to reactivate announcement');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!announcementToDelete) return;
    setIsDeleting(true);
    try {
      await announcementService.delete(announcementToDelete.id);
      setDeleteDialogOpen(false);
      setAnnouncementToDelete(null);
      setSuccessMessage('Announcement archived successfully to preserve communication history.');
      setTimeout(() => setSuccessMessage(null), 4000);
      await fetchAnnouncements();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to archive announcement');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRestore = async (announcement: AnnouncementDto) => {
    try {
      await announcementService.restore(announcement.id);
      setSuccessMessage('Announcement restored from archive successfully!');
      setTimeout(() => setSuccessMessage(null), 4000);
      await fetchAnnouncements();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to restore announcement');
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
              Community Announcements & Broadcasts
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Publish, manage, and monitor PG-wide announcements and member notifications.
          </p>
        </div>

        <button
          onClick={handleOpenCreateDialog}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-sm hover:shadow transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Announcement</span>
        </button>
      </div>

      {/* Success Notification Alert */}
      {successMessage && (
        <div className="p-4 mb-6 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2.5 text-sm text-emerald-800 animate-in fade-in duration-200">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span className="font-medium">{successMessage}</span>
        </div>
      )}

      {/* Error Alert */}
      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-sm text-red-800">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Metric Cards */}
      <AnnouncementSummaryCards metrics={metrics} isLoading={isLoading} />

      {/* Search and Filters */}
      <AnnouncementFilters
        search={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        priority={priority}
        onPriorityChange={(v) => {
          setPriority(v);
          setPage(1);
        }}
        status={status}
        onStatusChange={(v) => {
          setStatus(v);
          setPage(1);
        }}
        onReset={handleResetFilters}
      />

      {/* Announcement List */}
      {isLoading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" message="Loading announcements..." />
        </div>
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title={status === 'ARCHIVED' ? 'No archived announcements' : 'No announcements found'}
          description={
            status === 'ARCHIVED'
              ? 'Published announcements you archive to preserve audit history will appear here.'
              : search || priority || status !== 'ALL'
              ? 'Try adjusting your search criteria or resetting the filters.'
              : 'Keep your PG community updated by creating your first announcement broadcast.'
          }
          actionText={status === 'ARCHIVED' ? undefined : 'Create Announcement'}
          onAction={status === 'ARCHIVED' ? undefined : handleOpenCreateDialog}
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
              onRestore={handleRestore}
            />
          ))}

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4 mt-6">
              <p className="text-xs text-slate-500">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Form Dialog for Create / Edit */}
      <AnnouncementFormDialog
        isOpen={formDialogOpen}
        onClose={() => setFormDialogOpen(false)}
        onSubmit={handleFormSubmit}
        initialData={selectedAnnouncement}
        isSubmitting={isSubmitting}
      />

      {/* Archive Confirmation Dialog */}
      <AnnouncementDeleteDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteConfirm}
        announcement={announcementToDelete}
        isDeleting={isDeleting}
      />

      {/* Reactivate with New Expiration Dialog */}
      <AnnouncementReactivateDialog
        isOpen={reactivateDialogOpen}
        onClose={() => {
          setReactivateDialogOpen(false);
          setAnnouncementToReactivate(null);
        }}
        onConfirm={handleReactivateConfirm}
        announcement={announcementToReactivate}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};
