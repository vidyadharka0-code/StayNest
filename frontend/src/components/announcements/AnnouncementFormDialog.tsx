import React, { useState, useEffect } from 'react';
import {
  AnnouncementDto,
  CreateAnnouncementPayload,
  UpdateAnnouncementPayload,
  AnnouncementPriority,
} from '../../types/announcement.types';
import { X, Megaphone, AlertCircle } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (payload: CreateAnnouncementPayload | UpdateAnnouncementPayload) => Promise<void>;
  initialData?: AnnouncementDto | null;
  isSubmitting?: boolean;
}

export const AnnouncementFormDialog: React.FC<Props> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isSubmitting = false,
}) => {
  const isEditMode = Boolean(initialData);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [priority, setPriority] = useState<AnnouncementPriority>('NORMAL');
  const [expiresAt, setExpiresAt] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setContent(initialData.content);
      setPriority(initialData.priority);
      setExpiresAt(initialData.expiresAt || '');
    } else {
      setTitle('');
      setContent('');
      setPriority('NORMAL');
      setExpiresAt('');
    }
    setError(null);
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (trimmedTitle.length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (trimmedContent.length < 5) {
      setError('Content must be at least 5 characters.');
      return;
    }

    try {
      await onSubmit({
        title: trimmedTitle,
        content: trimmedContent,
        priority,
        expiresAt: expiresAt ? expiresAt : null,
      });
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save announcement');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl border border-slate-200 max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                {isEditMode ? 'Edit Announcement' : 'New Announcement'}
              </h3>
              <p className="text-xs text-slate-500">
                {isEditMode ? 'Update existing property broadcast' : 'Broadcast a message to PG residents'}
              </p>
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Water Tank Cleaning on Sunday"
              required
              maxLength={200}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          {/* Content */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Announcement Message <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Provide complete details, timings, instructions, or rules for residents..."
              required
              maxLength={5000}
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          {/* Priority & Expiration Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="announcement-priority-select" className="block text-xs font-semibold text-slate-700 mb-1">
                Priority Level
              </label>
              <select
                id="announcement-priority-select"
                value={priority}
                onChange={(e) => setPriority(e.target.value as AnnouncementPriority)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="NORMAL">Normal (Standard Info)</option>
                <option value="IMPORTANT">Important (Attention Required)</option>
                <option value="CRITICAL">Critical (Urgent Alert)</option>
              </select>
            </div>

            <div>
              <label htmlFor="announcement-expires-input" className="block text-xs font-semibold text-slate-700 mb-1">
                Expiration Date <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="announcement-expires-input"
                type="date"
                min={new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' })}
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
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
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg shadow-sm transition-all"
            >
              {isSubmitting
                ? isEditMode
                  ? 'Saving...'
                  : 'Publishing...'
                : isEditMode
                ? 'Save Changes'
                : 'Publish Announcement'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
