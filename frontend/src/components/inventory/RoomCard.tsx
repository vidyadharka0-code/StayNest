import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FloorRoomDto } from '../../types/inventory.types';
import { Bed, ChevronRight } from 'lucide-react';

interface RoomCardProps {
  room: FloorRoomDto;
}

export const RoomCard: React.FC<RoomCardProps> = ({ room }) => {
  const navigate = useNavigate();

  const isFourSharing = room.sharingCapacity === 4;
  const isFull = room.availableBeds === 0;

  // Generate bed dots / badges based on counts
  // Four sharing beds are labeled A, B, C, D; Three sharing are A, B, C
  const bedLetters = isFourSharing ? ['A', 'B', 'C', 'D'] : ['A', 'B', 'C'];

  return (
    <div
      onClick={() => navigate(`/rooms/${room.id}`)}
      className="group bg-white rounded-xl border border-slate-200/90 hover:border-indigo-400 p-5 shadow-sm hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      {/* Top Header */}
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                Room {room.roomNumber}
              </span>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold ${
                  isFourSharing
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'bg-sky-50 text-sky-700 border border-sky-200'
                }`}
              >
                {room.roomCategory}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              ₹{room.configuredMonthlyRent.toLocaleString('en-IN')} / member / mo
            </p>
          </div>

          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
              isFull
                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                : room.occupiedBeds === 0
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-700 border border-amber-200'
            }`}
          >
            {room.occupancyPercentage}% Full
          </span>
        </div>

        {/* Occupancy Counts */}
        <div className="mt-4 grid grid-cols-3 gap-2 py-2.5 px-3 rounded-lg bg-slate-50 border border-slate-100 text-center">
          <div>
            <span className="block text-[10px] font-medium text-slate-400 uppercase tracking-wider">
              Total
            </span>
            <span className="text-sm font-bold text-slate-800">{room.totalBeds}</span>
          </div>
          <div className="border-x border-slate-200">
            <span className="block text-[10px] font-medium text-emerald-600 uppercase tracking-wider">
              Avail
            </span>
            <span className="text-sm font-bold text-emerald-700">{room.availableBeds}</span>
          </div>
          <div>
            <span className="block text-[10px] font-medium text-rose-600 uppercase tracking-wider">
              Occ
            </span>
            <span className="text-sm font-bold text-rose-700">{room.occupiedBeds}</span>
          </div>
        </div>

        {/* Bed Status Grid Preview */}
        <div className="mt-4">
          <span className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
            Bed Layout
          </span>
          <div className={`grid ${isFourSharing ? 'grid-cols-4' : 'grid-cols-3'} gap-1.5`}>
            {bedLetters.map((letter, idx) => {
              // Occupied beds appear first up to room.occupiedBeds
              const isOccupied = idx < room.occupiedBeds;
              return (
                <div
                  key={letter}
                  className={`flex flex-col items-center justify-center p-1.5 rounded-lg border text-xs font-semibold ${
                    isOccupied
                      ? 'bg-rose-50 border-rose-200 text-rose-700'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}
                >
                  <Bed className="w-3.5 h-3.5 mb-0.5" />
                  <span className="text-[10px]">Bed {letter}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer: View Details Action */}
      <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-indigo-600 group-hover:text-indigo-700">
        <span>View Room & Beds</span>
        <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
      </div>
    </div>
  );
};
