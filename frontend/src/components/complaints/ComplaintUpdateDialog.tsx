import React, { useState } from 'react';
import {
  ComplaintDto,
  ComplaintStatus,
  UpdateComplaintStatusPayload,
} from '../../types/complaint.types';
import { complaintService } from '../../services/complaint.service';
import { ComplaintStatusBadge } from './ComplaintStatusBadge';
import { X, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';

interface ComplaintUpdateDialogProps {
  complaint: ComplaintDto | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedComplaint: ComplaintDto) => void;
}

export const ComplaintUpdateDialog: React.FC<ComplaintUpdateDialogProps> = ({
  complaint,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const [selectedStatus, setSelectedStatus] = useState<ComplaintStatus>(
    complaint?.status || ComplaintStatus.IN_PROGRESS
  );
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync state if complaint changes
  React.useEffect(() => {
    if (complaint) {
      if (complaint.status === ComplaintStatus.OPEN) {
        setSelectedStatus(ComplaintStatus.IN_PROGRESS);
      } else if (complaint.status === ComplaintStatus.IN_PROGRESS) {
        setSelectedStatus(ComplaintStatus.RESOLVED);
      } else if (complaint.status === ComplaintStatus.RESOLVED) {
        setSelectedStatus(ComplaintStatus.CLOSED);
      } else {
        setSelectedStatus(complaint.status);
      }
      setNotes('');
      setError(null);
    }
  }, [complaint]);

  if (!isOpen || !complaint) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      setError('Please provide investigation or resolution notes for this update.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const payload: UpdateComplaintStatusPayload = {
        status: selectedStatus,
        comment: notes.trim(),
      };

      const res = await complaintService.updateStatus(complaint.id, payload);
      const updated = res.data;
      onSuccess(updated);
      onClose();
    } catch (err: any) {
      console.error('Failed to update complaint status:', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to update complaint status');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div
        className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Update Complaint Status</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ticket #{String(complaint.id).padStart(4, '0')} • Room {complaint.room?.roomNumber || 'N/A'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 flex items-start gap-2 text-rose-700 text-sm">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Current Status Overview */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-200 text-sm">
            <span className="text-slate-600 font-medium">Current Status:</span>
            <ComplaintStatusBadge status={complaint.status} />
          </div>

          {/* New Status Selection */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Select New Status <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { status: ComplaintStatus.OPEN, label: 'Open' },
                { status: ComplaintStatus.IN_PROGRESS, label: 'In Progress' },
                { status: ComplaintStatus.RESOLVED, label: 'Resolved' },
                { status: ComplaintStatus.CLOSED, label: 'Closed' },
              ].map((opt) => (
                <button
                  type="button"
                  key={opt.status}
                  onClick={() => setSelectedStatus(opt.status)}
                  className={`p-3 rounded-xl border text-sm font-semibold flex items-center justify-between transition-all ${
                    selectedStatus === opt.status
                      ? 'border-sky-500 bg-sky-50 text-sky-900 ring-2 ring-sky-500/20'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <span>{opt.label}</span>
                  {selectedStatus === opt.status && (
                    <CheckCircle2 className="w-4 h-4 text-sky-600" />
                  )}
                </button>
              ))}
            </div>
            {selectedStatus === ComplaintStatus.RESOLVED && (
              <p className="text-xs text-emerald-600 mt-2 font-medium">
                ✓ Marking as Resolved will record a resolution timestamp for this ticket.
              </p>
            )}
          </div>

          {/* Action Notes */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Investigation / Resolution Notes <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Detail actions taken, technician assigned, parts replaced, or outcome..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-transparent text-slate-800"
            />
            <p className="text-xs text-slate-400 mt-1">
              These notes will be recorded in the complaint audit timeline.
            </p>
          </div>

          {/* Dialog Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting && <RefreshCw className="w-4 h-4 animate-spin" />}
              <span>Update Ticket</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
