import React from 'react';
import { AnnouncementDto } from '../../types/announcement.types';
import { Archive, X, ShieldCheck } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
  announcement: AnnouncementDto | null;
  isDeleting?: boolean;
}

export const AnnouncementDeleteDialog: React.FC<Props> = ({
  isOpen,
  onClose,
  onConfirm,
  announcement,
  isDeleting = false,
}) => {
  if (!isOpen || !announcement) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-amber-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
              <Archive className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Archive Announcement</h3>
              <p className="text-xs text-slate-500">Preserves historical communication audit</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isDeleting}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          <p className="text-sm text-slate-700 mb-3">
            Are you sure you want to archive this published announcement?
          </p>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm font-semibold text-slate-900 mb-4">
            &ldquo;{announcement.title}&rdquo;
          </div>
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex items-start gap-2 text-xs text-emerald-800">
            <ShieldCheck className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
            <span>
              <strong>History Preserved:</strong> This announcement will be hidden from the resident feed, but permanently retained in your archived audit history. Dispatched notifications remain valid.
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            aria-label="Delete announcement"
            className="px-5 py-2 text-sm font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg shadow-sm transition-all"
          >
            {isDeleting ? 'Archiving...' : 'Archive Announcement'}
          </button>
        </div>
      </div>
    </div>
  );
};
