import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { roomService } from '../services/room.service';
import { RoomDetailDto, BedDetailDto } from '../types/inventory.types';
import { BedGrid } from '../components/inventory/BedGrid';
import { BedStatusLegend } from '../components/inventory/BedStatusLegend';
import { AssignMemberDialog } from '../components/assignments/AssignMemberDialog';
import { OccupantDetailsDialog } from '../components/assignments/OccupantDetailsDialog';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorState } from '../components/common/ErrorState';
import { 
  ArrowLeft, 
  CheckCircle2, 
} from 'lucide-react';

export const RoomDetailsPage: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const navigate = useNavigate();

  const [room, setRoom] = useState<RoomDetailDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Selected bed for dialogs
  const [selectedBed, setSelectedBed] = useState<BedDetailDto | null>(null);
  const [isAssignDialogOpen, setIsAssignDialogOpen] = useState(false);
  const [isOccupantDialogOpen, setIsOccupantDialogOpen] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchRoom = async () => {
    if (!roomId) return;
    try {
      setIsLoading(true);
      setErrorMessage(null);
      const res = await roomService.getRoomById(Number(roomId));
      setRoom(res.data.room);
    } catch (err: any) {
      setErrorMessage(
        err.response?.data?.message || err.message || 'Failed to load room details'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRoom();
  }, [roomId]);

  const handleBedClick = (bed: BedDetailDto) => {
    setSelectedBed(bed);
    if (bed.status === 'AVAILABLE') {
      setIsAssignDialogOpen(true);
    } else if (bed.status === 'OCCUPIED') {
      setIsOccupantDialogOpen(true);
    }
  };

  const handleAllocationSuccess = () => {
    setToastMessage('Bed allocation successfully confirmed!');
    fetchRoom();
    setTimeout(() => setToastMessage(null), 4000);
  };

  const handleMoveOutSuccess = () => {
    setToastMessage('Member move-out successfully processed!');
    fetchRoom();
    setTimeout(() => setToastMessage(null), 4000);
  };

  if (isLoading) {
    return (
      <div className="py-20 text-center">
        <LoadingSpinner size="lg" message="Loading room and bed inventory..." />
      </div>
    );
  }

  if (errorMessage || !room) {
    return (
      <div className="max-w-xl mx-auto py-10">
        <ErrorState
          title="Room Not Found"
          message={errorMessage || 'The requested room could not be found.'}
          onRetry={fetchRoom}
        />
        <div className="mt-4 text-center">
          <Link
            to="/floors"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Property Inventory</span>
          </Link>
        </div>
      </div>
    );
  }

  const isFourSharing = room.capacity === 4;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 p-4 rounded-xl bg-emerald-600 text-white shadow-xl flex items-center gap-2.5 text-xs font-semibold animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-4 h-4 text-emerald-200" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Breadcrumb Navigation & Top Action */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(`/floors/${room.floor.id}`)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Floor {room.floor.floorNumber}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span>StayNest PG</span>
          <span>•</span>
          <span>Floor {room.floor.floorNumber}</span>
          <span>•</span>
          <span className="font-bold text-slate-800">Room {room.roomNumber}</span>
        </div>
      </div>

      {/* Room Overview Card */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Room {room.roomNumber}
              </span>
              <span
                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                  isFourSharing
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'bg-sky-50 text-sky-700 border border-sky-200'
                }`}
              >
                {room.roomType.name}
              </span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-medium">
                Floor {room.floor.floorNumber}
              </span>
            </div>

            <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-3">
              <span>Standard Rent: <strong className="text-slate-800">₹{room.configuredMonthlyRent.toLocaleString('en-IN')}</strong> / member / month</span>
              <span>•</span>
              <span>Capacity: <strong className="text-slate-800">{room.capacity} Beds</strong></span>
            </p>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3 text-center">
            <div className="bg-slate-50 border border-slate-200/80 p-3 rounded-xl min-w-[90px]">
              <span className="block text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                Total Beds
              </span>
              <span className="text-xl font-extrabold text-slate-800">{room.totalBeds}</span>
            </div>
            <div className="bg-emerald-50 border border-emerald-200/80 p-3 rounded-xl min-w-[90px]">
              <span className="block text-[10px] font-semibold text-emerald-600 uppercase tracking-wider">
                Available
              </span>
              <span className="text-xl font-extrabold text-emerald-700">{room.availableBeds}</span>
            </div>
            <div className="bg-rose-50 border border-rose-200/80 p-3 rounded-xl min-w-[90px]">
              <span className="block text-[10px] font-semibold text-rose-600 uppercase tracking-wider">
                Occupied
              </span>
              <span className="text-xl font-extrabold text-rose-700">{room.occupiedBeds}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Bed Matrix Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              3D Bed Layout & Inventory
            </h2>
            <p className="text-xs text-slate-500">
              Select an available bed to allocate a member, or click an occupied bed to view occupant details & move-out.
            </p>
          </div>
          <BedStatusLegend />
        </div>

        {/* 3D Isometric Bed Grid */}
        <div className="bg-slate-50/70 rounded-2xl border border-slate-200 p-6 sm:p-8">
          <BedGrid
            beds={room.beds}
            onSelectBed={handleBedClick}
            selectedBedId={selectedBed?.id}
          />
        </div>
      </div>

      {/* Dialog 1: Assign Member */}
      {selectedBed && (
        <AssignMemberDialog
          isOpen={isAssignDialogOpen}
          onClose={() => {
            setIsAssignDialogOpen(false);
            setSelectedBed(null);
          }}
          bed={selectedBed}
          room={room}
          onSuccess={handleAllocationSuccess}
        />
      )}

      {/* Dialog 2: Occupant Details */}
      {selectedBed && (
        <OccupantDetailsDialog
          isOpen={isOccupantDialogOpen}
          onClose={() => {
            setIsOccupantDialogOpen(false);
            setSelectedBed(null);
          }}
          bed={selectedBed}
          room={room}
          onSuccess={handleMoveOutSuccess}
        />
      )}
    </div>
  );
};
