import React, { useState, useEffect } from 'react';
import { BedDetailDto, RoomDetailDto, BedDetailWithRoomDto } from '../../types/inventory.types';
import { bedService } from '../../services/bed.service';
import { MoveOutDialog } from './MoveOutDialog';
import { LoadingSpinner } from '../common/LoadingSpinner';
import { 
  X, 
  Phone, 
  Calendar, 
  IndianRupee, 
  ShieldCheck, 
  LogOut, 
  Bed, 
  AlertCircle 
} from 'lucide-react';

interface OccupantDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  bed: BedDetailDto;
  room: RoomDetailDto;
  onSuccess: () => void;
}

export const OccupantDetailsDialog: React.FC<OccupantDetailsDialogProps> = ({
  isOpen,
  onClose,
  bed,
  room,
  onSuccess,
}) => {
  const [bedDetail, setBedDetail] = useState<BedDetailWithRoomDto | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMoveOutOpen, setIsMoveOutOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;
    const fetchLatestBedDetail = async () => {
      try {
        setIsLoading(true);
        setErrorMessage(null);
        const res = await bedService.getBedById(bed.id);
        if (isMounted) {
          setBedDetail(res.data.bed);
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(
            err.response?.data?.message || err.message || 'Failed to fetch occupant details'
          );
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchLatestBedDetail();

    return () => {
      isMounted = false;
    };
  }, [isOpen, bed.id]);

  if (!isOpen) return null;

  const occupant = bedDetail?.currentOccupant || bed.currentOccupant;

  const handleMoveOutSuccess = () => {
    setIsMoveOutOpen(false);
    onSuccess();
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-40 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                <Bed className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold tracking-tight">Occupant Details</h2>
                <p className="text-xs text-slate-400">
                  StayNest PG • Room {room.roomNumber} • Bed {bed.bedNumber} ({bed.bedCode})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Body Content */}
          <div className="p-6">
            {isLoading ? (
              <div className="py-8 text-center">
                <LoadingSpinner size="md" message="Loading occupant details..." />
              </div>
            ) : errorMessage ? (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
                <span>{errorMessage}</span>
              </div>
            ) : !occupant ? (
              <div className="p-6 text-center text-slate-500 text-xs">
                No active occupant record found for this bed.
              </div>
            ) : (
              <div className="space-y-5">
                {/* Member Profile Card */}
                <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white font-extrabold flex items-center justify-center text-lg shadow-sm">
                      {occupant.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-slate-900">{occupant.fullName}</h3>
                      <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span>{occupant.phone || 'Phone not recorded'}</span>
                      </div>
                    </div>
                  </div>

                  <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {occupant.assignmentStatus || 'ACTIVE'}
                  </span>
                </div>

                {/* Assignment Terms Grid */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/70">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Joining Date
                    </span>
                    <span className="font-bold text-slate-800 text-sm">{occupant.joiningDate}</span>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/70">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                      <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
                      Agreed Monthly Rent
                    </span>
                    <span className="font-bold text-emerald-700 text-sm">
                      ₹{occupant.agreedMonthlyRent.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/70">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                      Security Deposit
                    </span>
                    <span className="font-bold text-slate-800 text-sm">
                      ₹{(occupant.securityDeposit ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="p-3 rounded-lg border border-slate-100 bg-slate-50/70">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 mb-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Rent Due Day
                    </span>
                    <span className="font-bold text-slate-800 text-sm">
                      {occupant.rentDueDay ? `${occupant.rentDueDay}th of month` : '5th of month'}
                    </span>
                  </div>
                </div>

                {/* Location Reference */}
                <div className="text-[11px] text-slate-500 flex items-center justify-between px-2 pt-2 border-t border-slate-100">
                  <span>Room {room.roomNumber} ({room.roomType.name})</span>
                  <span>Assignment #{occupant.assignmentId}</span>
                </div>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 transition-colors"
            >
              Close
            </button>

            {occupant && (
              <button
                type="button"
                onClick={() => setIsMoveOutOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 shadow-sm transition-all focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <LogOut className="w-4 h-4" />
                <span>Move Out Member</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Nested Move Out Confirmation Dialog */}
      {occupant && (
        <MoveOutDialog
          isOpen={isMoveOutOpen}
          onClose={() => setIsMoveOutOpen(false)}
          assignmentId={occupant.assignmentId}
          memberName={occupant.fullName}
          roomNumber={room.roomNumber}
          bedCode={bed.bedCode}
          onSuccess={handleMoveOutSuccess}
        />
      )}
    </>
  );
};
