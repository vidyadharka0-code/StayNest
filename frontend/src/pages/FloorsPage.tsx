import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { floorService } from '../services/floor.service';
import { FloorSummaryDto, FloorRoomsResponse } from '../types/inventory.types';
import { FloorTabs } from '../components/inventory/FloorTabs';
import { FloorSummary } from '../components/inventory/FloorSummary';
import { RoomCard } from '../components/inventory/RoomCard';
import { BedStatusLegend } from '../components/inventory/BedStatusLegend';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorState } from '../components/common/ErrorState';
import { Building2, MapPin, Layers, DoorOpen, Bed } from 'lucide-react';

export const FloorsPage: React.FC = () => {
  const { floorId } = useParams<{ floorId?: string }>();
  const navigate = useNavigate();

  const [floors, setFloors] = useState<FloorSummaryDto[]>([]);
  const [selectedFloorId, setSelectedFloorId] = useState<number | null>(null);
  const [floorRooms, setFloorRooms] = useState<FloorRoomsResponse | null>(null);

  const [isLoadingFloors, setIsLoadingFloors] = useState(true);
  const [isLoadingRooms, setIsLoadingRooms] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 1. Initial Load: Fetch all floors summary
  useEffect(() => {
    let isMounted = true;
    const fetchFloors = async () => {
      try {
        setIsLoadingFloors(true);
        setErrorMessage(null);
        const res = await floorService.getAllFloors();
        if (isMounted) {
          const loadedFloors = res.data.floors;
          setFloors(loadedFloors);

          // Determine initial floor selection from URL param or default to first floor
          if (loadedFloors.length > 0) {
            let targetId = loadedFloors[0].id;
            if (floorId) {
              const matched = loadedFloors.find((f) => f.id === Number(floorId));
              if (matched) targetId = matched.id;
            }
            setSelectedFloorId(targetId);
          }
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(
            err.response?.data?.message || err.message || 'Failed to load property floors'
          );
        }
      } finally {
        if (isMounted) setIsLoadingFloors(false);
      }
    };

    fetchFloors();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. React to floorId URL param changes
  useEffect(() => {
    if (floorId && floors.length > 0) {
      const parsedId = Number(floorId);
      if (floors.some((f) => f.id === parsedId)) {
        setSelectedFloorId(parsedId);
      }
    }
  }, [floorId, floors]);

  // 3. Fetch rooms whenever selectedFloorId changes
  useEffect(() => {
    if (!selectedFloorId) return;

    let isMounted = true;
    const fetchRooms = async () => {
      try {
        setIsLoadingRooms(true);
        const res = await floorService.getFloorRooms(selectedFloorId);
        if (isMounted) {
          setFloorRooms(res.data);
        }
      } catch (err: any) {
        if (isMounted) {
          setErrorMessage(
            err.response?.data?.message || err.message || 'Failed to load rooms for selected floor'
          );
        }
      } finally {
        if (isMounted) setIsLoadingRooms(false);
      }
    };

    fetchRooms();

    return () => {
      isMounted = false;
    };
  }, [selectedFloorId]);

  const handleSelectFloor = (targetFloorId: number) => {
    setSelectedFloorId(targetFloorId);
    navigate(`/floors/${targetFloorId}`);
  };

  if (isLoadingFloors) {
    return (
      <div className="py-20 text-center">
        <LoadingSpinner size="lg" message="Loading property floor inventory..." />
      </div>
    );
  }

  if (errorMessage && floors.length === 0) {
    return (
      <ErrorState
        title="Failed to Load Inventory"
        message={errorMessage}
        onRetry={() => window.location.reload()}
      />
    );
  }

  const currentFloorSummary = floors.find((f) => f.id === selectedFloorId);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Property Inventory Header */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                Inventory Management
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Property Inventory
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
              <Building2 className="w-4 h-4 text-slate-400" />
              <span className="font-semibold text-slate-700">StayNest PG</span>
              <span>•</span>
              <MapPin className="w-3.5 h-3.5 text-rose-500" />
              <span>Bengaluru, Karnataka</span>
            </div>
          </div>

          {/* Quick Facility Badges */}
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span className="font-bold text-slate-800">4</span>
              <span className="text-slate-500">Floors</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <DoorOpen className="w-4 h-4 text-emerald-600" />
              <span className="font-bold text-slate-800">36</span>
              <span className="text-slate-500">Rooms</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
              <Bed className="w-4 h-4 text-blue-600" />
              <span className="font-bold text-slate-800">128</span>
              <span className="text-slate-500">Beds</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Floor Tabs & Legend */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <FloorTabs
          floors={floors}
          selectedFloorId={selectedFloorId || floors[0]?.id || 1}
          onSelectFloor={handleSelectFloor}
        />
        <BedStatusLegend />
      </div>

      {/* Selected Floor KPI Summary */}
      {currentFloorSummary && <FloorSummary floor={currentFloorSummary} />}

      {/* Rooms Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Floor {currentFloorSummary?.floorNumber} Rooms
            </h2>
            <p className="text-xs text-slate-500">
              Showing all 9 rooms for Floor {currentFloorSummary?.floorNumber}
            </p>
          </div>
        </div>

        {isLoadingRooms ? (
          <div className="py-16 text-center">
            <LoadingSpinner size="md" message="Loading floor rooms..." />
          </div>
        ) : errorMessage ? (
          <ErrorState
            title="Unable to load floor rooms"
            message={errorMessage}
            onRetry={() => {
              if (selectedFloorId) handleSelectFloor(selectedFloorId);
            }}
          />
        ) : !floorRooms || floorRooms.rooms.length === 0 ? (
          <div className="p-8 text-center bg-white rounded-xl border border-slate-200 text-slate-500 text-xs">
            No rooms found for this floor.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {floorRooms.rooms.map((room) => (
              <RoomCard key={room.id} room={room} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
