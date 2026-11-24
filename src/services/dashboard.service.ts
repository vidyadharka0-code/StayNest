import { prisma } from "../config/prisma.js";
import { BedStatus, AssignmentStatus, RentStatus, ComplaintStatus } from "@prisma/client";

export interface DashboardSummaryDto {
  totalFloors: number;
  totalRooms: number;
  totalBeds: number;
  occupiedBeds: number;
  availableBeds: number;
  maintenanceBeds: number;
  occupancyPercentage: number;
  fourSharingRooms: number;
  threeSharingRooms: number;
  fourSharingBeds: number;
  threeSharingBeds: number;
  expectedMonthlyRent: number;
  rentCollected: number;
  pendingRent: number;
  openComplaints: number;
  inventory: {
    totalFloors: number;
    totalRooms: number;
    totalBeds: number;
    occupiedBeds: number;
    availableBeds: number;
    maintenanceBeds: number;
    occupancyPercentage: number;
    fourSharingRooms: number;
    threeSharingRooms: number;
    fourSharingBeds: number;
    threeSharingBeds: number;
  };
  financials: {
    expectedMonthlyRent: number;
    rentCollected: number;
    pendingRent: number;
  };
  complaints: {
    openComplaints: number;
  };
}

export async function getDashboardSummary(): Promise<DashboardSummaryDto> {
  const [
    floorCount,
    roomCount,
    bedCount,
    occupiedBedCount,
    availableBedCount,
    maintenanceBedCount,
    fourSharingRoomCount,
    threeSharingRoomCount,
    activeAssignmentsAggregate,
    paymentsAggregate,
    pendingRentRecords,
    openComplaintsCount,
  ] = await Promise.all([
    prisma.floor.count(),
    prisma.room.count(),
    prisma.bed.count(),
    prisma.bed.count({ where: { status: BedStatus.OCCUPIED } }),
    prisma.bed.count({ where: { status: BedStatus.AVAILABLE } }),
    prisma.bed.count({ where: { status: BedStatus.MAINTENANCE } }),
    prisma.room.count({ where: { capacity: 4 } }),
    prisma.room.count({ where: { capacity: 3 } }),
    prisma.bedAssignment.aggregate({
      _sum: { agreedMonthlyRent: true },
      where: { status: AssignmentStatus.ACTIVE },
    }),
    prisma.payment.aggregate({
      _sum: { amount: true },
      where: { isReversed: false },
    }),
    prisma.rentRecord.findMany({
      where: {
        status: { in: [RentStatus.PENDING, RentStatus.PARTIALLY_PAID, RentStatus.OVERDUE] },
      },
      select: { totalDue: true, amountPaid: true },
    }),
    prisma.complaint.count({
      where: { status: { in: [ComplaintStatus.OPEN, ComplaintStatus.IN_PROGRESS] } },
    }),
  ]);

  const occupancyPercentage =
    bedCount > 0 ? Number(((occupiedBedCount / bedCount) * 100).toFixed(1)) : 0;
  const expectedMonthlyRent = Number(activeAssignmentsAggregate._sum.agreedMonthlyRent || 0);
  const rentCollected = Number(paymentsAggregate._sum.amount || 0);
  const pendingRent = pendingRentRecords.reduce(
    (acc, curr) => acc + (Number(curr.totalDue) - Number(curr.amountPaid)),
    0
  );
  const fourSharingBeds = fourSharingRoomCount * 4;
  const threeSharingBeds = threeSharingRoomCount * 3;

  return {
    totalFloors: floorCount,
    totalRooms: roomCount,
    totalBeds: bedCount,
    occupiedBeds: occupiedBedCount,
    availableBeds: availableBedCount,
    maintenanceBeds: maintenanceBedCount,
    occupancyPercentage,
    fourSharingRooms: fourSharingRoomCount,
    threeSharingRooms: threeSharingRoomCount,
    fourSharingBeds,
    threeSharingBeds,
    expectedMonthlyRent,
    rentCollected,
    pendingRent,
    openComplaints: openComplaintsCount,
    inventory: {
      totalFloors: floorCount,
      totalRooms: roomCount,
      totalBeds: bedCount,
      occupiedBeds: occupiedBedCount,
      availableBeds: availableBedCount,
      maintenanceBeds: maintenanceBedCount,
      occupancyPercentage,
      fourSharingRooms: fourSharingRoomCount,
      threeSharingRooms: threeSharingRoomCount,
      fourSharingBeds,
      threeSharingBeds,
    },
    financials: {
      expectedMonthlyRent,
      rentCollected,
      pendingRent,
    },
    complaints: {
      openComplaints: openComplaintsCount,
    },
  };
}
