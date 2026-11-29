import React, { useState, useEffect } from 'react';
import { memberService } from '../../services/member.service';
import { MemberListItemDto, MemberAccountStatusDto } from '../../types/member.types';
import { AccountStatusBadge } from './MemberStatusBadge';
import { LoadingSpinner } from '../common/LoadingSpinner';
import {
  X,
  Mail,
  Send,
  RefreshCw,
  Ban,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldAlert,
  UserCheck,
  ExternalLink,
} from 'lucide-react';

interface MemberAccountDialogProps {
  isOpen: boolean;
  member: MemberListItemDto | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const MemberAccountDialog: React.FC<MemberAccountDialogProps> = ({
  isOpen,
  member,
  onClose,
  onSuccess,
}) => {
  const [accountDetails, setAccountDetails] = useState<MemberAccountStatusDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [devPreviewUrl, setDevPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && member) {
      loadAccountStatus();
    } else {
      setAccountDetails(null);
      setError(null);
      setDevPreviewUrl(null);
    }
  }, [isOpen, member]);

  const loadAccountStatus = async () => {
    if (!member) return;
    try {
      setIsLoading(true);
      setError(null);
      const res = await memberService.getAccountStatus(member.id);
      setAccountDetails(res.data);
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch account status');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen || !member) return null;

  const handleSendInvite = async () => {
    try {
      setIsActionLoading(true);
      setError(null);
      const res = await memberService.sendInvitation(member.id);
      if (res.data?.devPreviewUrl) {
        setDevPreviewUrl(res.data.devPreviewUrl);
      }
      onSuccess(`Activation invitation sent to ${member.email}`);
      await loadAccountStatus();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to send invitation');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleResendInvite = async () => {
    try {
      setIsActionLoading(true);
      setError(null);
      const res = await memberService.resendInvitation(member.id);
      if (res.data?.devPreviewUrl) {
        setDevPreviewUrl(res.data.devPreviewUrl);
      }
      onSuccess(`Fresh invitation link sent to ${member.email}`);
      await loadAccountStatus();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to resend invitation');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleRevokeInvite = async () => {
    try {
      setIsActionLoading(true);
      setError(null);
      await memberService.revokeInvitation(member.id);
      onSuccess(`Pending invitation for ${member.fullName} has been revoked.`);
      await loadAccountStatus();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to revoke invitation');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleToggleSuspend = async (action: 'SUSPEND' | 'REACTIVATE') => {
    try {
      setIsActionLoading(true);
      setError(null);
      await memberService.updateAccountStatus(member.id, action);
      onSuccess(
        action === 'SUSPEND'
          ? `Account for ${member.fullName} suspended. Active sessions invalidated.`
          : `Account for ${member.fullName} reactivated.`
      );
      await loadAccountStatus();
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || `Failed to ${action.toLowerCase()} account`);
    } finally {
      setIsActionLoading(false);
    }
  };

  const currentStatus = accountDetails?.accountStatus || member.accountStatus || 'UNREGISTERED';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden transform transition-all">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center font-bold text-sm">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Resident Portal Account</h3>
              <p className="text-xs text-slate-500">
                {member.fullName} · #{member.id}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {error && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700">
              <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {isLoading ? (
            <div className="py-8 text-center">
              <LoadingSpinner size="md" message="Loading account information..." />
            </div>
          ) : (
            <>
              {/* Account Status Card */}
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                    Portal Account Status
                  </span>
                  <AccountStatusBadge status={currentStatus} size="sm" />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200/60 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Resident Email</span>
                    <span className="font-semibold text-slate-800 break-all">
                      {member.email || <span className="text-slate-400 italic">No email registered</span>}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-400 block mb-0.5">Contact Phone</span>
                    <span className="font-semibold text-slate-800">{member.phone}</span>
                  </div>
                </div>

                {accountDetails?.invitationSentAt && (
                  <div className="pt-2 border-t border-slate-200/60 text-xs flex items-center justify-between text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      Invitation Sent:
                    </span>
                    <span className="font-medium text-slate-700">
                      {new Date(accountDetails.invitationSentAt).toLocaleString()}
                    </span>
                  </div>
                )}
              </div>

              {/* Dev preview notification */}
              {devPreviewUrl && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 space-y-1">
                  <div className="font-semibold flex items-center gap-1.5 text-amber-900">
                    <ExternalLink className="w-3.5 h-3.5" />
                    Dev Preview Activation Link (Dev Mode):
                  </div>
                  <a
                    href={devPreviewUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-amber-700 underline break-all font-mono text-[11px]"
                  >
                    {devPreviewUrl}
                  </a>
                </div>
              )}

              {/* Action Panels based on state */}
              {!member.email ? (
                <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold block">Email Address Required</span>
                    To invite this resident to the self-service portal, edit their profile and register their email address.
                  </div>
                </div>
              ) : currentStatus === 'PENDING_ACTIVATION' ? (
                <div className="space-y-3">
                  <div className="p-3.5 bg-sky-50/80 border border-sky-200/80 rounded-xl text-xs text-sky-800">
                    <p className="font-semibold mb-1">Invitation is Pending Activation</p>
                    <p className="text-sky-700 leading-relaxed">
                      An invitation email with a single-use 24-hour setup link has been dispatched. You can resend a fresh link or revoke the pending invitation.
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={isActionLoading}
                      onClick={handleResendInvite}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-2 px-3 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isActionLoading ? 'animate-spin' : ''}`} />
                      Resend Invitation
                    </button>
                    <button
                      type="button"
                      disabled={isActionLoading}
                      onClick={handleRevokeInvite}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 border border-red-300 text-red-600 hover:bg-red-50 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      Revoke Link
                    </button>
                  </div>
                </div>
              ) : currentStatus === 'ACTIVE' ? (
                <div className="space-y-3">
                  <div className="p-3.5 bg-emerald-50/80 border border-emerald-200/80 rounded-xl text-xs text-emerald-800">
                    <p className="font-semibold flex items-center gap-1.5 mb-1">
                      <UserCheck className="w-4 h-4 text-emerald-600" /> Account Active & Verified
                    </p>
                    <p className="text-emerald-700 leading-relaxed">
                      Resident has configured their password and has full self-service portal access. If necessary, you can temporarily suspend their account access.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={() => handleToggleSuspend('SUSPEND')}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                    Suspend Portal Access
                  </button>
                </div>
              ) : currentStatus === 'SUSPENDED' ? (
                <div className="space-y-3">
                  <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800">
                    <p className="font-semibold flex items-center gap-1.5 mb-1">
                      <Ban className="w-4 h-4 text-rose-600" /> Account Suspended
                    </p>
                    <p className="text-rose-700 leading-relaxed">
                      Portal access is blocked for this resident. Any prior active login sessions have been invalidated.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={() => handleToggleSuspend('REACTIVATE')}
                    className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Reactivate Account Access
                  </button>
                </div>
              ) : (
                /* Unregistered / No account */
                <div className="space-y-3">
                  <div className="p-3.5 bg-slate-100 rounded-xl text-xs text-slate-600">
                    <p className="font-semibold mb-1 text-slate-800">No Portal Account Created</p>
                    <p className="leading-relaxed">
                      This resident does not have a member login account yet. Send an activation invitation email so they can set up their password.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isActionLoading}
                    onClick={handleSendInvite}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-semibold shadow-xs disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send Activation Invitation
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="py-1.5 px-4 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/70 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
