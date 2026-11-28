import React from 'react';
import { AnnouncementDto } from '../../types/announcement.types';
import { AnnouncementPriorityBadge } from './AnnouncementPriorityBadge';
import { AnnouncementStatusBadge } from './AnnouncementStatusBadge';
import { Calendar, User, Edit3, Trash2, Power, RotateCcw } from 'lucide-react';

interface Props {
  announcement: AnnouncementDto;
  isOwnerView?: boolean;
  onEdit?: (announcement: AnnouncementDto) => void;
  onToggleStatus?: (announcement: AnnouncementDto) => void;
  onDelete?: (announcement: AnnouncementDto) => void;
  onRestore?: (announcement: AnnouncementDto) => void;
}

export const AnnouncementCard: React.FC<Props> = ({
  announcement,
  isOwnerView = false,
  onEdit,
  onToggleStatus,
  onDelete,
  onRestore,
}) => {
  const formattedDate = new Date(announcement.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const formattedExpiry = announcement.expiresAt
    ? new Date(announcement.expiresAt).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : null;

  const isExpired = announcement.isExpired;
  const isArchived = Boolean(announcement.isArchived);
  const isDeactivated = Boolean(announcement.isDeactivated);

  return (
    <div
      className={`rounded-xl border bg-white p-5 shadow-sm transition-all hover:shadow-md ${
        isArchived
          ? 'border-slate-300 bg-slate-50 opacity-75'
          : isExpired || isDeactivated
          ? 'border-slate-200 opacity-80 bg-slate-50/50'
          : announcement.priority === 'CRITICAL'
          ? 'border-red-200 ring-1 ring-red-100'
          : announcement.priority === 'IMPORTANT'
          ? 'border-amber-200'
          : 'border-slate-200'
      }`}
    >
      {/* Top Header: Priority, Status & Date */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <AnnouncementPriorityBadge priority={announcement.priority} />
          <AnnouncementStatusBadge
            status={announcement.status}
            lifecycleStatus={announcement.lifecycleStatus}
            isArchived={isArchived}
            isDeactivated={isDeactivated}
          />
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Calendar className="w-3.5 h-3.5 text-slate-400" />
          <span>Posted {formattedDate}</span>
        </div>
      </div>

      {/* Title */}
      <h3
        className={`text-base font-bold mb-2 tracking-tight ${
          isArchived
            ? 'text-slate-500 italic'
            : isExpired || isDeactivated
            ? 'text-slate-600 line-through'
            : 'text-slate-900'
        }`}
      >
        {announcement.title}
      </h3>

      {/* Content */}
      <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed mb-4">
        {announcement.content}
      </p>

      {/* Footer Info & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
        <div className="flex items-center gap-3">
          {announcement.author && (
            <div className="flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>By {announcement.author.name}</span>
            </div>
          )}
          {isArchived ? (
            <span className="text-slate-500 font-medium">Archived to preserve communication history</span>
          ) : isDeactivated ? (
            <span className="text-amber-600 font-medium">Manually deactivated</span>
          ) : formattedExpiry ? (
            <span className={isExpired ? 'text-red-500 font-medium' : 'text-slate-500'}>
              {isExpired ? `Expired on ${formattedExpiry}` : `Valid until ${formattedExpiry}`}
            </span>
          ) : (
            <span className="text-slate-400 italic">No expiration</span>
          )}
        </div>

        {/* Owner Action Buttons */}
        {isOwnerView && (
          <div className="flex items-center gap-1">
            {isArchived ? (
              onRestore && (
                <button
                  onClick={() => onRestore(announcement)}
                  title="Restore announcement"
                  className="px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Restore Notice</span>
                </button>
              )
            ) : (
              <>
                {onToggleStatus && (
                  <button
                    onClick={() => onToggleStatus(announcement)}
                    title={announcement.status === 'ACTIVE' ? 'Deactivate announcement' : 'Reactivate announcement'}
                    className={`p-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-colors ${
                      announcement.status === 'ACTIVE'
                        ? 'border-slate-200 text-slate-600 hover:bg-slate-100'
                        : 'border-emerald-200 text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                    }`}
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{announcement.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}</span>
                  </button>
                )}

                {onEdit && (
                  <button
                    onClick={() => onEdit(announcement)}
                    title="Edit announcement"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 hover:border-indigo-200 transition-colors"
                    aria-label="Edit announcement"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                )}

                {onDelete && (
                  <button
                    onClick={() => onDelete(announcement)}
                    title="Archive announcement"
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-amber-600 hover:bg-amber-50 hover:border-amber-200 transition-colors"
                    aria-label="Delete announcement"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
