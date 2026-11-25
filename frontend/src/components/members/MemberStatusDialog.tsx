import React, { useState } from 'react';
import { memberService } from '../../services/member.service';
import { MemberStatus, MemberListItemDto } from '../../types/member.types';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { 
  X, 
  AlertTriangle, 
  CheckCircle2, 
  AlertCircle, 
  ShieldAlert, 
  Bed, 
  ArrowRight 
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface MemberStatusDialogProps {
  isOpen: boolean;
  onClose: () => void;
  member: MemberListItemDto;
  onSuccess: () => void;
}

export const MemberStatusDialog: React.FC<MemberStatusDialogProps> = ({
  isOpen,
  onClose,
  member,
  onSuccess,
}) => {
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentStatus = member.status;
  const targetStatus: MemberStatus = currentStatus === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
  const hasActiveAssignment = !!member.currentAssignment;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // If trying to deactivate an assigned member, guide them to move-out
    if (targetStatus === 'INACTIVE' && hasActiveAssignment) {
      setErrorMessage(
        'Cannot deactivate a member with an active bed assignment. Please process their move-out first.'
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      await memberService.updateMemberStatus(member.id, targetStatus);
      onSuccess();
      onClose();
    } catch (err: any) {
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to update member status.';
      setErrorMessage(serverMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className={`px-6 py-4 text-white flex items-center justify-between ${
          targetStatus === 'INACTIVE' ? 'bg-amber-900' : 'bg-emerald-900'
        }`}>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-white/10">
              <ShieldAlert className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">
                {targetStatus === 'INACTIVE' ? 'Deactivate Member' : 'Reactivate Member'}
              </h2>
              <p className="text-xs text-white/80">Member #{member.id} • {member.fullName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Transition Card */}
        <div className="p-6 space-y-4">
          <div className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <div>
              <span className="text-[11px] text-slate-500 block">Current Status</span>
              <span className="font-bold text-slate-800 text-sm">{currentStatus}</span>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400" />
            <div>
              <span className="text-[11px] text-slate-500 block">Target Status</span>
              <span className={`font-bold text-sm ${
                targetStatus === 'ACTIVE' ? 'text-emerald-700' : 'text-amber-700'
              }`}>
                {targetStatus}
              </span>
            </div>
          </div>

          {/* Active Bed Warning if Deactivating */}
          {targetStatus === 'INACTIVE' && hasActiveAssignment && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2">
              <div className="flex items-center gap-2 font-bold text-rose-900">
                <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>Active Bed Assignment Exists</span>
              </div>
              <p className="text-[11px] text-rose-700 leading-snug">
                {member.fullName} is currently assigned to{' '}
                <strong>Room {member.currentAssignment?.roomNumber} • Bed {member.currentAssignment?.bedCode}</strong>.
                Per PG safety rules, a member cannot be deactivated while holding an active bed.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  if (member.currentAssignment?.roomId) {
                    navigate(`/rooms/${member.currentAssignment.roomId}`);
                  } else {
                    navigate('/floors');
                  }
                }}
                className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-white border border-rose-300 hover:bg-rose-50 shadow-sm"
              >
                <Bed className="w-3.5 h-3.5" />
                <span>Go to Room to Move Out</span>
              </button>
            </div>
          )}

          {/* Regular Warning for Inactive */}
          {targetStatus === 'INACTIVE' && !hasActiveAssignment && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <p className="text-[11px] leading-snug">
                Deactivating this member will mark their status as INACTIVE. They cannot receive any new bed allocations until reactivated. Historical records remain fully preserved.
              </p>
            </div>
          )}

          {/* Warning for Reactivate */}
          {targetStatus === 'ACTIVE' && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
              <p className="text-[11px] leading-snug">
                Reactivating this member will restore their ACTIVE status, allowing them to receive bed assignments across any available room.
              </p>
            </div>
          )}

          {/* Error Message */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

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
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting || (targetStatus === 'INACTIVE' && hasActiveAssignment)}
              className={`inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-sm transition-all focus:outline-none focus:ring-2 disabled:opacity-50 ${
                targetStatus === 'INACTIVE'
                  ? 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500'
                  : 'bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500'
              }`}
            >
              {isSubmitting ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Confirm {targetStatus === 'ACTIVE' ? 'Reactivation' : 'Deactivation'}</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
