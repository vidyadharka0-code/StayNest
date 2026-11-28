import React, { useState, useEffect } from 'react';
import { announcementService } from '../services/announcement.service';
import { AnnouncementDto } from '../types/announcement.types';
import { AnnouncementCard } from '../components/announcements/AnnouncementCard';
import { EmptyState } from '../components/common/EmptyState';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { Megaphone, AlertCircle, RefreshCw } from 'lucide-react';

export const MemberAnnouncementsPage: React.FC = () => {
  const [announcements, setAnnouncements] = useState<AnnouncementDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchFeed = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const res = await announcementService.getFeed();
      if (res.data) {
        // Enforce resident feed boundaries: strictly unarchived, active, and non-expired notices
        const validFeed = res.data.records.filter(
          (a) => !a.isArchived && !a.isDeactivated && !a.isExpired
        );
        setAnnouncements(validFeed);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load announcements');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchFeed();
  }, []);

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto">
      {/* Page Header */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Megaphone className="w-6 h-6 text-indigo-600" />
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Community Notices & Alerts
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Important announcements, maintenance notices, and guidelines from StayNest PG management.
          </p>
        </div>

        <button
          onClick={fetchFeed}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg shadow-sm hover:bg-slate-50 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2.5 text-sm text-red-800">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0" />
          <span className="font-medium">{error}</span>
        </div>
      )}

      {/* Content */}
      {isLoading ? (
        <div className="py-16">
          <LoadingSpinner size="lg" message="Loading community announcements..." />
        </div>
      ) : announcements.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No notices at this time"
          description="Everything is quiet! There are currently no active announcements from the management."
        />
      ) : (
        <div className="space-y-4">
          {announcements.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              isOwnerView={false}
            />
          ))}
        </div>
      )}
    </div>
  );
};
