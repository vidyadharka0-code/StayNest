import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { memberService } from '../services/member.service';
import { MemberProfileDto } from '../types/member.types';
import { MemberStatusBadge, OccupancyBadge, AccountStatusBadge } from '../components/members/MemberStatusBadge';
import { MemberStatusDialog } from '../components/members/MemberStatusDialog';
import { MemberAccountDialog } from '../components/members/MemberAccountDialog';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorState } from '../components/common/ErrorState';
import { 
  ArrowLeft, 
  Phone, 
  Mail, 
  ShieldCheck, 
  DoorOpen, 
  Bed, 
  Clock, 
  Edit3, 
  History, 
  CreditCard, 
  CheckCircle2, 
  ToggleRight, 
  ToggleLeft 
} from 'lucide-react';

export const MemberProfilePage: React.FC = () => {
  const { memberId } = useParams<{ memberId: string }>();
  const navigate = useNavigate();

  const [member, setMember] = useState<MemberProfileDto | null>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentSummary, setPaymentSummary] = useState<{
    totalPaymentsReceived: number;
    lastPaymentDate: string | null;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Status dialog
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [isAccountDialogOpen, setIsAccountDialogOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchProfile = async () => {
    if (!memberId) return;
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await memberService.getMemberById(Number(memberId));
      setMember(res.data.member);

      // Attempt to load payment history and summary
      try {
        const payRes = await memberService.getMemberPayments(Number(memberId));
        setPayments(payRes.data.payments || []);
        if (payRes.data.summary) {
          setPaymentSummary(payRes.data.summary);
        }
      } catch {
        // Non-blocking
      }
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || err.message || 'Failed to load member profile'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, [memberId]);

  const handleStatusSuccess = () => {
    setToastMessage('Member status updated successfully.');
    fetchProfile();
    setTimeout(() => setToastMessage(null), 4000);
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <LoadingSpinner size="lg" message="Loading member profile..." />
      </div>
    );
  }

  if (errorMessage || !member) {
    return (
      <div className="max-w-xl mx-auto py-10">
        <ErrorState
          title="Member Not Found"
          message={errorMessage || 'The requested member could not be found.'}
          onRetry={fetchProfile}
        />
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => navigate('/members')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Member Directory</span>
          </button>
        </div>
      </div>
    );
  }

  const currentAssignment = member.currentAssignment;
  const isAssigned = !!currentAssignment;

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-xl bg-emerald-600 text-white shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/members')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Member Directory</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>StayNest PG</span>
          <span>•</span>
          <span>Members</span>
          <span>•</span>
          <span className="font-bold text-slate-800">#{member.id}</span>
        </div>
      </div>

      {/* Profile Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-700 to-indigo-500 text-white font-extrabold flex items-center justify-center text-2xl shadow-md">
              {member.fullName.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                  {member.fullName}
                </h1>
                <span className="text-xs font-mono font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                  #{member.id}
                </span>
                <MemberStatusBadge status={member.status} />
                <OccupancyBadge isAssigned={isAssigned} />
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-500 mt-2 flex-wrap">
                <div className="flex items-center gap-1">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium text-slate-700">{member.phone}</span>
                </div>
                {member.email && (
                  <div className="flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-slate-400" />
                    <span>{member.email}</span>
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Registered: {new Date(member.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => navigate(`/members/${member.id}/edit`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-sm transition-all"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Profile</span>
            </button>
            <button
              type="button"
              onClick={() => setIsStatusDialogOpen(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all ${
                member.status === 'ACTIVE'
                  ? 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                  : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
              }`}
            >
              {member.status === 'ACTIVE' ? (
                <>
                  <ToggleRight className="w-3.5 h-3.5 text-amber-600" />
                  <span>Deactivate</span>
                </>
              ) : (
                <>
                  <ToggleLeft className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Reactivate</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Details & Occupancy */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols): Personal & Occupancy Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Current Occupancy Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Bed className="w-5 h-5 text-indigo-600" />
                <h2 className="text-sm font-bold text-slate-900">Current Bed Occupancy</h2>
              </div>
              <OccupancyBadge isAssigned={isAssigned} size="sm" />
            </div>

            {isAssigned ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-indigo-50/60 border border-indigo-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="space-y-1">
                    <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
                      Assigned Room & Bed
                    </span>
                    <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                      <DoorOpen className="w-4 h-4 text-indigo-600" />
                      <span>Room {currentAssignment.roomNumber}</span>
                      <span className="text-slate-300">•</span>
                      <span>Bed {currentAssignment.bedCode}</span>
                      <span className="text-xs px-2 py-0.5 rounded-full bg-white text-indigo-700 font-semibold border border-indigo-200">
                        Floor {currentAssignment.floorNumber}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      if (currentAssignment.roomId) {
                        navigate(`/rooms/${currentAssignment.roomId}`);
                      } else {
                        navigate('/floors');
                      }
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-all"
                  >
                    <span>View Room & Beds</span>
                  </button>
                </div>

                {/* Lease Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block uppercase font-medium">Joining Date</span>
                    <span className="font-bold text-slate-800 text-sm mt-0.5 block">{currentAssignment.startDate}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block uppercase font-medium">Agreed Monthly Rent</span>
                    <span className="font-bold text-emerald-700 text-sm mt-0.5 block">
                      ₹{currentAssignment.agreedMonthlyRent.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block uppercase font-medium">Security Deposit</span>
                    <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                      ₹{(currentAssignment.securityDeposit ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                    <span className="text-[10px] text-slate-400 block uppercase font-medium">Rent Due Day</span>
                    <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                      {currentAssignment.rentDueDay ? `${currentAssignment.rentDueDay}th of month` : '5th of month'}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 rounded-xl bg-amber-50/70 border border-amber-200 text-center space-y-2">
                <Bed className="w-8 h-8 text-amber-500 mx-auto" />
                <h3 className="text-sm font-bold text-amber-900">Currently not assigned to a bed</h3>
                <p className="text-xs text-amber-700 max-w-sm mx-auto">
                  This active member is ready for bed allocation across any available floor or room.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/floors')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm"
                  >
                    <span>Go to Inventory & Assign a Bed</span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Historical Bed Assignments */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
              <History className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Bed Assignment History</h2>
            </div>

            {member.assignmentHistory.length === 0 ? (
              <p className="text-xs text-slate-400 italic py-2">No historical bed assignments on record.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      <th className="py-2.5 px-3 rounded-l-lg">Room / Bed</th>
                      <th className="py-2.5 px-3">Floor</th>
                      <th className="py-2.5 px-3">Start Date</th>
                      <th className="py-2.5 px-3">Move-Out Date</th>
                      <th className="py-2.5 px-3">Agreed Rent</th>
                      <th className="py-2.5 px-3 rounded-r-lg">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {member.assignmentHistory.map((item) => {
                      const isActiveHistory = item.status === 'ACTIVE';
                      return (
                        <tr key={item.assignmentId} className="hover:bg-slate-50/50">
                          <td className="py-3 px-3 font-semibold text-slate-800">
                            Room {item.roomNumber} • {item.bedCode}
                          </td>
                          <td className="py-3 px-3 text-slate-600">Floor {item.floorNumber}</td>
                          <td className="py-3 px-3 text-slate-600">{item.startDate}</td>
                          <td className="py-3 px-3 text-slate-600">
                            {item.endDate || <span className="text-emerald-600 font-semibold">Ongoing</span>}
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-800">
                            ₹{item.agreedMonthlyRent.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 px-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded text-[10px] font-semibold border ${
                                isActiveHistory
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right Column (1 Col): KYC & Emergency Contacts */}
        <div className="space-y-6">
          {/* Resident Portal Account Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-sky-600" />
                <h2 className="text-sm font-bold text-slate-900">Portal Account</h2>
              </div>
              <AccountStatusBadge status={member.accountStatus} size="sm" />
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Resident Email</span>
                <span className="font-bold text-slate-800 text-sm break-all">
                  {member.email || <span className="text-slate-400 italic">No email registered</span>}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Access Status</span>
                <p className="text-slate-600 mt-0.5">
                  {member.accountStatus === 'ACTIVE'
                    ? 'Resident is active and can access the member dashboard.'
                    : member.accountStatus === 'PENDING_ACTIVATION'
                    ? 'Activation email sent. Waiting for resident password setup.'
                    : member.accountStatus === 'SUSPENDED'
                    ? 'Account access is temporarily suspended.'
                    : 'No self-service account created yet.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAccountDialogOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 rounded-xl text-xs font-semibold transition-colors mt-2"
              >
                <span>Manage Portal Account</span>
              </button>
            </div>
          </div>

          {/* KYC Details Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <ShieldCheck className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Identification & KYC</h2>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">ID Proof Type</span>
                <span className="font-bold text-slate-800 text-sm">{member.idProofType}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Document Reference</span>
                <span className="font-mono font-bold text-slate-800 text-sm">
                  {member.idProofNumberMasked}
                </span>
                <p className="text-[10px] text-slate-400 mt-0.5">Masked for tenant privacy and security</p>
              </div>
            </div>
          </div>

          {/* Emergency Contact Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Phone className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Emergency Contact</h2>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Contact Person</span>
                <span className="font-bold text-slate-800 text-sm">{member.emergencyContactName}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Relationship</span>
                <span className="font-medium text-slate-700">{member.emergencyContactRelation}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Emergency Mobile</span>
                <span className="font-bold text-slate-800 text-sm">{member.emergencyContactPhone}</span>
              </div>
            </div>
          </div>

          {/* Financial Summary Card */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <CreditCard className="w-5 h-5 text-indigo-600" />
              <h2 className="text-sm font-bold text-slate-900">Financial Ledger</h2>
            </div>

            {/* Financial Metrics Summary */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 block uppercase font-medium">Total Payments Received</span>
                <span className="font-bold text-emerald-700 text-sm mt-0.5 block">
                  ₹{(paymentSummary?.totalPaymentsReceived ?? 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                <span className="text-[10px] text-slate-400 block uppercase font-medium">Last Payment Date</span>
                <span className="font-bold text-slate-800 text-sm mt-0.5 block">
                  {paymentSummary?.lastPaymentDate
                    ? new Date(paymentSummary.lastPaymentDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'None'}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-slate-500 italic bg-slate-50/70 p-2.5 rounded-lg border border-slate-100">
              ℹ️ Outstanding rent details are available in Rent Management.
            </p>

            {/* Recent Payment History */}
            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
              <span className="text-[11px] font-bold text-slate-700 block">Recent Payment History</span>
              {payments.length > 0 ? (
                <div className="space-y-2">
                  {payments.slice(0, 5).map((p: any) => (
                    <div
                      key={p.id}
                      className={`p-3 rounded-xl border flex items-center justify-between transition-colors ${
                        p.isReversed
                          ? 'bg-rose-50/40 border-rose-100'
                          : 'bg-slate-50/80 border-slate-100'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-bold ${
                              p.isReversed ? 'text-slate-400 line-through' : 'text-slate-900'
                            }`}
                          >
                            ₹{Number(p.amount).toLocaleString('en-IN')}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                              p.isReversed
                                ? 'bg-rose-100 text-rose-700 border-rose-200'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            {p.isReversed ? 'REVERSED' : 'SUCCESS'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                          <span>{p.paymentMethod}</span>
                          <span>•</span>
                          <span>{p.paymentDate?.split('T')[0]}</span>
                          {p.transactionReference && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-[10px] text-slate-400">
                                Ref: {p.transactionReference}
                              </span>
                            </>
                          )}
                        </div>
                        {p.isReversed && (
                          <p className="text-[10px] text-rose-600 font-medium pt-0.5">
                            Reversed {p.reversedAt ? `on ${p.reversedAt.split('T')[0]}` : ''}
                            {p.reversalReason ? ` (${p.reversalReason})` : ''}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 italic">No payments recorded yet for this member.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Status Transition Dialog */}
      <MemberStatusDialog
        isOpen={isStatusDialogOpen}
        onClose={() => setIsStatusDialogOpen(false)}
        member={member}
        onSuccess={handleStatusSuccess}
      />

      {/* Account Lifecycle Dialog */}
      {isAccountDialogOpen && member && (
        <MemberAccountDialog
          isOpen={isAccountDialogOpen}
          member={member as any}
          onClose={() => setIsAccountDialogOpen(false)}
          onSuccess={(msg) => {
            setToastMessage(msg);
            fetchProfile();
            setTimeout(() => setToastMessage(null), 5000);
          }}
        />
      )}
    </div>
  );
};
