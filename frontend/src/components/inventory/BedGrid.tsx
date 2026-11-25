import React from 'react';
import { BedDetailDto } from '../../types/inventory.types';
import { IsometricBed } from './IsometricBed';

interface BedGridProps {
  beds: BedDetailDto[];
  onSelectBed: (bed: BedDetailDto) => void;
  selectedBedId?: number | null;
}

export const BedGrid: React.FC<BedGridProps> = ({
  beds,
  onSelectBed,
  selectedBedId,
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
      {beds.map((bed) => {
        return (
          <IsometricBed
            key={bed.id}
            id={bed.id}
            bedCode={bed.bedCode}
            status={bed.status}
            label={bed.bedNumber}
            occupantName={bed.currentOccupant?.fullName}
            agreedRent={bed.currentOccupant?.agreedMonthlyRent}
            selected={selectedBedId === bed.id}
            onClick={() => onSelectBed(bed)}
            size="md"
          />
        );
      })}
    </div>
  );
};
