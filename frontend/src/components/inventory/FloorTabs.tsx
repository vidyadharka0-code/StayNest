import React from 'react';
import { FloorSummaryDto } from '../../types/inventory.types';
import { Layers } from 'lucide-react';

interface FloorTabsProps {
  floors: FloorSummaryDto[];
  selectedFloorId: number;
  onSelectFloor: (floorId: number) => void;
}

export const FloorTabs: React.FC<FloorTabsProps> = ({
  floors,
  selectedFloorId,
  onSelectFloor,
}) => {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
      {floors.map((floor) => {
        const isSelected = floor.id === selectedFloorId;
        return (
          <button
            key={floor.id}
            type="button"
            onClick={() => onSelectFloor(floor.id)}
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 ${
              isSelected
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20 font-semibold'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <Layers className={`w-4 h-4 ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`} />
            <span>Floor {floor.floorNumber}</span>
            <span
              className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                isSelected
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {floor.occupancyPercentage}%
            </span>
          </button>
        );
      })}
    </div>
  );
};
