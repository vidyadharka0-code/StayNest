import { prisma } from "../config/prisma.js";
import { BedStatus, AssignmentStatus } from "@prisma/client";
import { AppError } from "../utils/appError.js";
import { BedOccupantDto } from "./room.service.js";

export interface BedDetailWithRoomDto {
  id: number;
  bedNumber: string;
  bedCode: string;
  status: BedStatus;
  room: {
    id: number;
    roomNumber: string;
    capacity: number;
    roomCategory: string;
    configuredMonthlyRent: number;
  };
  floor: {
    id: number;
    floorNumber: number;
    name: string;
  };
  currentOccupant: (BedOccupantDto & {
    securityDeposit: number;
    rentDueDay: number;
  }) | null;
}

export async function getBedById(bedId: number): Promise<BedDetailWithRoomDto> {
  const bed = await prisma.bed.findUnique({
    where: { id: bedId },
    include: {
      room: {
        include: {
          floor: true,
          roomType: true,
        },
      },
      assignments: {
        where: { status: AssignmentStatus.ACTIVE },
        include: {
          member: {
            select: {
              id: true,
              fullName: true,
              phone: true,
            },
          },
        },
      },
    },
  });

  if (!bed) {
    throw new AppError("Bed not found", 404, undefined, "BED_NOT_FOUND");
  }

  const activeAssignment = bed.assignments[0];
  const currentOccupant = activeAssignment
    ? {
        memberId: activeAssignment.member.id,
        fullName: activeAssignment.member.fullName,
        phone: activeAssignment.member.phone,
        joiningDate: activeAssignment.startDate.toISOString().split("T")[0],
        agreedMonthlyRent: Number(activeAssignment.agreedMonthlyRent),
        securityDeposit: Number(activeAssignment.securityDeposit),
        rentDueDay: activeAssignment.rentDueDay,
        assignmentStatus: activeAssignment.status,
        assignmentId: activeAssignment.id,
      }
    : null;

  return {
    id: bed.id,
    bedNumber: bed.bedNumber,
    bedCode: bed.bedCode,
    status: bed.status,
    room: {
      id: bed.room.id,
      roomNumber: bed.room.roomNumber,
      capacity: bed.room.capacity,
      roomCategory: bed.room.roomType.name,
      configuredMonthlyRent: Number(bed.room.roomType.defaultMonthlyRent),
    },
    floor: {
      id: bed.room.floor.id,
      floorNumber: bed.room.floor.floorNumber,
      name: bed.room.floor.name,
    },
    currentOccupant,
  };
}
