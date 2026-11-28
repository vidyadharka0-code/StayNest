import React, { useState } from 'react';
import { AnnouncementDto } from '../../types/announcement.types';
import { RefreshCw, X, Calendar, AlertCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (newExpiresAt: string) => Promise<void>;
  announcement: AnnouncementDto | null;
  isSubmitting?: boolean;
}

export const AnnouncementReactivateDialog: React.FC<Props> = ({
  isOpen,
  onClose,
  onConfirm,
  announcement,
  isSubmitting = false,
}) => {
  const todayISTStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());

  const [newExpiresAt, setNewExpiresAt] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || !announcement) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newExpiresAt) {
      setError('Please select a valid future expiration date');
      return;
    }
    if (newExpiresAt < todayISTStr) {
      setError('Expiration date must be today or in the future');
      return;
    }
    setError(null);
    await onConfirm(newExpiresAt);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-emerald-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Reactivate Expired Announcement</h3>
              <p className="text-xs text-slate-500">Specify new expiration date</p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <p className="text-sm text-slate-700">
              The announcement &ldquo;<strong>{announcement.title}</strong>&rdquo; has passed its original expiration date.
            </p>
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>
                To broadcast this announcement back into the resident feed, please choose a new future expiration date. It will not be made active indefinitely.
              </span>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs font-semibold text-red-700">
                {error}
              </div>
            )}

            <div>
              <label htmlFor="reactivate-date-input" className="block text-xs font-semibold text-slate-700 mb-1.5">
                New Expiration Date (IST) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="reactivate-date-input"
                  type="date"
                  min={todayISTStr}
                  value={newExpiresAt}
                  onChange={(e) => {
                    setNewExpiresAt(e.target.value);
                    if (error) setError(null);
                  }}
                  required
                  className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !newExpiresAt}
              className="px-5 py-2 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-sm transition-all"
            >
              {isSubmitting ? 'Reactivating...' : 'Reactivate Announcement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
