import React, { useState } from 'react';
import { assignmentService } from '../../services/assignment.service';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { 
  X, 
  AlertTriangle, 
  Calendar, 
  FileText, 
  LogOut, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

interface MoveOutDialogProps {
  isOpen: boolean;
  onClose: () => void;
  assignmentId: number;
  memberName: string;
  roomNumber: string;
  bedCode: string;
  onSuccess: () => void;
}

export const MoveOutDialog: React.FC<MoveOutDialogProps> = ({
  isOpen,
  onClose,
  assignmentId,
  memberName,
  roomNumber,
  bedCode,
  onSuccess,
}) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const [moveOutDate, setMoveOutDate] = useState(todayStr);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moveOutDate) {
      setErrorMessage('Please select a move-out date.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      await assignmentService.moveOutMember(assignmentId, {
        moveOutDate,
        notes: notes.trim() || undefined,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to process member move-out.';
      setErrorMessage(serverMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-rose-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-rose-500/20 text-rose-300 border border-rose-500/30">
              <LogOut className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Process Move-Out</h2>
              <p className="text-xs text-rose-200">
                Room {roomNumber} • Bed {bedCode}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-rose-300 hover:text-white hover:bg-rose-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Warning Banner */}
        <div className="p-4 bg-amber-50 border-b border-amber-200 text-amber-800 text-xs flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
          <div>
            <p className="font-bold">Confirm Move-Out for {memberName}</p>
            <p className="mt-0.5 text-[11px] text-amber-700 leading-snug">
              This will terminate the active bed assignment in the database and immediately free up{' '}
              <span className="font-semibold">{bedCode}</span> for new member allocations. Historical
              records remain permanently preserved.
            </p>
          </div>
        </div>

        {/* Error Alert Box */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {/* Move Out Form */}
        <form noValidate onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Move-Out Date *</span>
            </label>
            <input
              type="date"
              required
              value={moveOutDate}
              onChange={(e) => setMoveOutDate(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Reason / Move-Out Remarks</span>
            </label>
            <textarea
              rows={3}
              maxLength={500}
              placeholder="e.g. Job transfer, completed college semester, security deposit settled..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span>Processing...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Move-Out</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
