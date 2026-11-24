import { prisma } from "../config/prisma.js";
import { BedStatus } from "@prisma/client";
import { AppError } from "../utils/appError.js";

export interface FloorSummaryDto {
  id: number;
  floorNumber: number;
  name: string;
  totalRooms: number;
  totalBeds: number;
  availableBeds: number;
  occupiedBeds: number;
  occupancyPercentage: number;
}

export interface FloorRoomsDto {
  floor: {
    id: number;
    floorNumber: number;
    name: string;
  };
  totalRooms: number;
  rooms: {
    id: number;
    roomNumber: string;
    floorId: number;
    floorNumber: number;
    roomTypeId: number;
    roomCategory: string;
    sharingCapacity: number;
    configuredMonthlyRent: number;
    totalBeds: number;
    availableBeds: number;
    occupiedBeds: number;
    occupancyPercentage: number;
  }[];
}

export async function getAllFloors(): Promise<FloorSummaryDto[]> {
  const floors = await prisma.floor.findMany({
    orderBy: { floorNumber: "asc" },
    include: {
      rooms: {
        include: {
          beds: {
            select: { id: true, status: true },
          },
        },
      },
    },
  });

  return floors.map((floor) => {
    const totalRooms = floor.rooms.length;
    let totalBeds = 0;
    let availableBeds = 0;
    let occupiedBeds = 0;

    for (const room of floor.rooms) {
      totalBeds += room.beds.length;
      for (const bed of room.beds) {
        if (bed.status === BedStatus.AVAILABLE) {
          availableBeds++;
        } else if (bed.status === BedStatus.OCCUPIED) {
          occupiedBeds++;
        }
      }
    }

    const occupancyPercentage =
      totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

    return {
      id: floor.id,
      floorNumber: floor.floorNumber,
      name: floor.name,
      totalRooms,
      totalBeds,
      availableBeds,
      occupiedBeds,
      occupancyPercentage,
    };
  });
}

export async function getFloorRooms(floorId: number): Promise<FloorRoomsDto> {
  const floor = await prisma.floor.findUnique({
    where: { id: floorId },
    include: {
      rooms: {
        orderBy: { roomNumber: "asc" },
        include: {
          roomType: true,
          beds: {
            select: { id: true, status: true },
          },
        },
      },
    },
  });

  if (!floor) {
    throw new AppError("Floor not found", 404, undefined, "FLOOR_NOT_FOUND");
  }

  const rooms = floor.rooms.map((room) => {
    const totalBeds = room.beds.length;
    let availableBeds = 0;
    let occupiedBeds = 0;

    for (const bed of room.beds) {
      if (bed.status === BedStatus.AVAILABLE) {
        availableBeds++;
      } else if (bed.status === BedStatus.OCCUPIED) {
        occupiedBeds++;
      }
    }

    const occupancyPercentage =
      totalBeds > 0 ? Number(((occupiedBeds / totalBeds) * 100).toFixed(1)) : 0;

    return {
      id: room.id,
      roomNumber: room.roomNumber,
      floorId: floor.id,
      floorNumber: floor.floorNumber,
      roomTypeId: room.roomTypeId,
      roomCategory: room.roomType.name,
      sharingCapacity: room.capacity,
      configuredMonthlyRent: Number(room.roomType.defaultMonthlyRent),
      totalBeds,
      availableBeds,
      occupiedBeds,
      occupancyPercentage,
    };
  });

  return {
    floor: {
      id: floor.id,
      floorNumber: floor.floorNumber,
      name: floor.name,
    },
    totalRooms: rooms.length,
    rooms,
  };
}
