import React, { useState, useEffect } from 'react';
import { BedDetailDto, RoomDetailDto } from '../../types/inventory.types';
import { MemberListItemDto } from '../../types/assignment.types';
import { memberService } from '../../services/member.service';
import { assignmentService } from '../../services/assignment.service';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { 
  X, 
  UserCheck, 
  Calendar, 
  IndianRupee, 
  ShieldCheck, 
  AlertCircle, 
  CheckCircle2, 
  Search,
  FileText
} from 'lucide-react';

interface AssignMemberDialogProps {
  isOpen: boolean;
  onClose: () => void;
  bed: BedDetailDto;
  room: RoomDetailDto;
  onSuccess: () => void;
}

export const AssignMemberDialog: React.FC<AssignMemberDialogProps> = ({
  isOpen,
  onClose,
  bed,
  room,
  onSuccess,
}) => {
  const [members, setMembers] = useState<MemberListItemDto[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);

  const todayStr = new Date().toISOString().split('T')[0];
  const [joiningDate, setJoiningDate] = useState(todayStr);
  const [agreedRent, setAgreedRent] = useState<number>(room.configuredMonthlyRent);
  const [securityDeposit, setSecurityDeposit] = useState<number>(room.configuredMonthlyRent * 2);
  const [rentDueDay, setRentDueDay] = useState<number>(5);
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchEligibleMembers = async () => {
      try {
        setIsLoadingMembers(true);
        setErrorMessage(null);
        // Fetch active members
        const res = await memberService.getMembers({ status: 'ACTIVE', limit: 100 });
        if (isMounted) {
          // Filter out members who already have an active bed assignment
          const unassigned = res.data.members.filter(
            (m) => m.status === 'ACTIVE' && !m.currentAssignment
          );
          setMembers(unassigned);
          if (unassigned.length > 0) {
            setSelectedMemberId(unassigned[0].id);
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(
            err.response?.data?.message || err.message || 'Failed to load eligible members'
          );
        }
      } finally {
        if (isMounted) setIsLoadingMembers(false);
      }
    };

    fetchEligibleMembers();
    // Reset defaults
    setAgreedRent(room.configuredMonthlyRent);
    setSecurityDeposit(room.configuredMonthlyRent * 2);
    setJoiningDate(todayStr);
    setRentDueDay(5);
    setNotes('');

    return () => {
      isMounted = false;
    };
  }, [isOpen, room.configuredMonthlyRent, todayStr]);

  if (!isOpen) return null;

  const filteredMembers = members.filter(
    (m) =>
      m.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.phone.includes(searchTerm)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMemberId) {
      setErrorMessage('Please select an eligible member to allocate.');
      return;
    }

    if (agreedRent <= 0) {
      setErrorMessage('Agreed monthly rent must be greater than 0.');
      return;
    }

    if (rentDueDay < 1 || rentDueDay > 31) {
      setErrorMessage('Rent due day must be between 1 and 31.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMessage(null);

      await assignmentService.createAssignment({
        memberId: selectedMemberId,
        bedId: bed.id,
        startDate: joiningDate,
        agreedMonthlyRent: Number(agreedRent),
        securityDeposit: Number(securityDeposit) || 0,
        rentDueDay: Number(rentDueDay) || 5,
        notes: notes.trim() || undefined,
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('[AssignMemberDialog Error]:', err?.response?.data || err?.message || err);
      const serverMsg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        err.message ||
        'Failed to allocate bed to member.';
      setErrorMessage(serverMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="relative bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Assign Member to Bed</h2>
              <p className="text-xs text-slate-400">
                StayNest PG • Floor {room.floor.floorNumber} • Room {room.roomNumber}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Target Bed Context Banner */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 grid grid-cols-3 gap-2 text-center text-xs">
          <div>
            <span className="text-slate-500 block text-[11px]">Selected Bed</span>
            <span className="font-bold text-slate-800 text-sm">
              Bed {bed.bedNumber} ({bed.bedCode})
            </span>
          </div>
          <div className="border-x border-slate-200">
            <span className="text-slate-500 block text-[11px]">Room Category</span>
            <span className="font-bold text-indigo-700 text-sm">{room.roomType.name}</span>
          </div>
          <div>
            <span className="text-slate-500 block text-[11px]">Default Rent</span>
            <span className="font-bold text-slate-800 text-sm">
              ₹{room.configuredMonthlyRent.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Error Alert Box */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 mt-0.5 flex-shrink-0" />
            <span className="font-medium">{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form noValidate onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Member Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Select Member <span className="text-rose-500">*</span>
            </label>

            {isLoadingMembers ? (
              <div className="py-4 text-center">
                <LoadingSpinner size="sm" message="Loading eligible members..." />
              </div>
            ) : members.length === 0 ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs text-center space-y-1">
                <p className="font-bold">No unassigned active members found.</p>
                <p className="text-[11px] text-amber-700">
                  All active members already have bed allocations, or no members are registered yet.
                  Please register a new member first before assigning.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search by member name or phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <select
                  value={selectedMemberId || ''}
                  onChange={(e) => setSelectedMemberId(Number(e.target.value))}
                  required
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {filteredMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.fullName} ({m.phone})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-500">
                  {members.length} unassigned active member{members.length > 1 ? 's' : ''} eligible for allocation.
                </p>
              </div>
            )}
          </div>

          {/* Allocation Terms Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Joining Date */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Joining Date *</span>
              </label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            {/* Agreed Monthly Rent */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
                <span>Agreed Monthly Rent (₹) *</span>
              </label>
              <input
                type="number"
                min="1"
                step="50"
                required
                value={agreedRent}
                onChange={(e) => setAgreedRent(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            {/* Security Deposit */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                <span>Security Deposit (₹)</span>
              </label>
              <input
                type="number"
                min="0"
                step="100"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>

            {/* Rent Due Day */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Monthly Rent Due Day (1-31)</span>
              </label>
              <input
                type="number"
                min="1"
                max="31"
                value={rentDueDay}
                onChange={(e) => setRentDueDay(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>Notes (Optional)</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              placeholder="Any special remarks or conditions for this allocation..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          {/* Dialog Action Buttons */}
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
              disabled={isSubmitting || members.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <LoadingSpinner size="sm" />
                  <span>Allocating...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Confirm Allocation</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
