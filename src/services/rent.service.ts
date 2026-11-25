import { prisma } from "../config/prisma.js";
import { RentStatus, MemberStatus, AssignmentStatus, Prisma } from "@prisma/client";
import { AppError } from "../utils/appError.js";
import { maskIdProof } from "./member.service.js";
import {
  GenerateRentInput,
  ListRentParams,
  RentSummaryParams,
} from "../validators/rent.validators.js";

export const DEFAULT_RENT_DUE_DAY = 5;

/**
 * Format a year and month into the standard billing period representation "YYYY-MM"
 */
export function formatBillingPeriod(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/**
 * Parse standard billing period "YYYY-MM" into numerical year and month
 */
export function parseBillingPeriod(period: string): { year: number; month: number } {
  const [y, m] = period.split("-").map(Number);
  return { year: y, month: m };
}

/**
 * Construct exact UTC midnight Date for database Date columns
 */
export function createDateOnly(year: number, month: number, day: number): Date {
  const yStr = String(year);
  const mStr = String(month).padStart(2, "0");
  const dStr = String(day).padStart(2, "0");
  return new Date(`${yStr}-${mStr}-${dStr}T00:00:00.000Z`);
}

/**
 * Returns today's calendar date at UTC midnight based on local PG time
 */
export function getTodayDate(): Date {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  const localDate = new Date(now.getTime() - offsetMs);
  const dateStr = localDate.toISOString().split("T")[0];
  return new Date(`${dateStr}T00:00:00.000Z`);
}

/**
 * Updates eligible PENDING rent records whose due dates have passed to OVERDUE.
 * Never modifies PAID or PARTIALLY_PAID records.
 */
export async function updateOverdueRentRecords(): Promise<number> {
  const today = getTodayDate();
  const result = await prisma.rentRecord.updateMany({
    where: {
      status: RentStatus.PENDING,
      dueDate: {
        lt: today,
      },
    },
    data: {
      status: RentStatus.OVERDUE,
    },
  });
  return result.count;
}

/**
 * Formats a RentRecord entity into a safe client-facing DTO
 */
export function formatRentRecordResponse(record: any) {
  const { year, month } = parseBillingPeriod(record.billingPeriod);

  return {
    id: record.id,
    memberId: record.memberId,
    bedAssignmentId: record.bedAssignmentId,
    billingPeriod: record.billingPeriod,
    billingMonth: month,
    billingYear: year,
    dueDate: record.dueDate.toISOString().split("T")[0],
    baseRent: Number(record.baseRent),
    penaltyAmount: Number(record.penaltyAmount),
    discountAmount: Number(record.discountAmount),
    totalDue: Number(record.totalDue),
    amountDue: Number(record.totalDue), // Alias for API convenience
    amountPaid: Number(record.amountPaid),
    status: record.status,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    member: record.member
      ? {
          id: record.member.id,
          fullName: record.member.fullName,
          phone: record.member.phone,
          email: record.member.email,
          status: record.member.status,
          ...(record.member.idProofNumber
            ? {
                idProofType: record.member.idProofType,
                idProofNumberMasked: maskIdProof(record.member.idProofNumber),
              }
            : {}),
        }
      : undefined,
    bedAssignment: record.bedAssignment
      ? {
          id: record.bedAssignment.id,
          agreedMonthlyRent: Number(record.bedAssignment.agreedMonthlyRent),
          rentDueDay: record.bedAssignment.rentDueDay,
          status: record.bedAssignment.status,
          bed: record.bedAssignment.bed
            ? {
                id: record.bedAssignment.bed.id,
                bedNumber: record.bedAssignment.bed.bedNumber,
                bedCode: record.bedAssignment.bed.bedCode,
                status: record.bedAssignment.bed.status,
                room: record.bedAssignment.bed.room
                  ? {
                      id: record.bedAssignment.bed.room.id,
                      roomNumber: record.bedAssignment.bed.room.roomNumber,
                      floor: record.bedAssignment.bed.room.floor
                        ? {
                            id: record.bedAssignment.bed.room.floor.id,
                            floorNumber: record.bedAssignment.bed.room.floor.floorNumber,
                            name: record.bedAssignment.bed.room.floor.name,
                          }
                        : undefined,
                    }
                  : undefined,
              }
            : undefined,
        }
      : undefined,
    payments: Array.isArray(record.payments)
      ? record.payments.map((p: any) => ({
          id: p.id,
          amount: Number(p.amount),
          paymentDate:
            p.paymentDate instanceof Date
              ? p.paymentDate.toISOString().split("T")[0]
              : String(p.paymentDate),
          paymentMethod: p.paymentMethod,
          transactionReference: p.transactionReference || null,
          createdAt: p.createdAt
            ? p.createdAt instanceof Date
              ? p.createdAt.toISOString()
              : String(p.createdAt)
            : undefined,
        }))
      : [],
  };
}

/**
 * Generate monthly rent records for all eligible members for a given billing month and year.
 * Concurrency-safe and idempotent.
 */
export async function generateMonthlyRent(input: GenerateRentInput) {
  const { billingMonth, billingYear, dueDay = DEFAULT_RENT_DUE_DAY } = input;
  const billingPeriod = formatBillingPeriod(billingYear, billingMonth);
  const monthStart = createDateOnly(billingYear, billingMonth, 1);
  const dueDate = createDateOnly(billingYear, billingMonth, dueDay);
  const today = getTodayDate();

  // If the due date is already in the past, status is OVERDUE, otherwise PENDING
  const initialStatus = dueDate < today ? RentStatus.OVERDUE : RentStatus.PENDING;

  // 1. Fetch all ACTIVE members
  const activeMembers = await prisma.member.findMany({
    where: {
      status: MemberStatus.ACTIVE,
    },
    include: {
      assignments: {
        where: {
          startDate: {
            lte: monthStart, // Assignment must cover the first day of the month
          },
          OR: [
            { endDate: null },
            { endDate: { gte: monthStart } },
          ],
        },
        orderBy: {
          id: "desc",
        },
      },
    },
  });

  // 2. Fetch existing rent records for this billingPeriod to avoid redundant inserts
  const existingRecords = await prisma.rentRecord.findMany({
    where: {
      billingPeriod,
    },
    select: {
      memberId: true,
    },
  });
  const alreadyBilledMemberIds = new Set(existingRecords.map((r) => r.memberId));

  let generatedCount = 0;
  let skippedCount = 0;
  let failedCount = 0;
  const skippedDetails: Array<{ memberId: number; memberName: string; reason: string }> = [];

  for (const member of activeMembers) {
    // Check if member already has a rent record for this period
    if (alreadyBilledMemberIds.has(member.id)) {
      skippedCount++;
      skippedDetails.push({
        memberId: member.id,
        memberName: member.fullName,
        reason: "RENT_ALREADY_EXISTS",
      });
      continue;
    }

    // Check if member has an eligible assignment covering the first day of the month
    // Prefer an ACTIVE assignment if multiple exist
    const eligibleAssignment =
      member.assignments.find((a) => a.status === AssignmentStatus.ACTIVE) ||
      member.assignments[0];

    if (!eligibleAssignment) {
      // Member joined after first day of month or has no valid assignment covering monthStart
      skippedCount++;
      skippedDetails.push({
        memberId: member.id,
        memberName: member.fullName,
        reason: "JOINED_AFTER_FIRST_OF_MONTH_OR_NO_ASSIGNMENT",
      });
      continue;
    }

    // Attempt creation with optimistic insert; catch P2002 for race conditions
    try {
      await prisma.rentRecord.create({
        data: {
          memberId: member.id,
          bedAssignmentId: eligibleAssignment.id,
          billingPeriod,
          dueDate,
          baseRent: eligibleAssignment.agreedMonthlyRent,
          penaltyAmount: 0.0,
          discountAmount: 0.0,
          totalDue: eligibleAssignment.agreedMonthlyRent,
          amountPaid: 0.0,
          status: initialStatus,
        },
      });
      generatedCount++;
      alreadyBilledMemberIds.add(member.id);
    } catch (err: any) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        // Unique constraint violation (memberId, billingPeriod) caught from concurrent request
        skippedCount++;
        skippedDetails.push({
          memberId: member.id,
          memberName: member.fullName,
          reason: "RENT_ALREADY_EXISTS_CONCURRENT",
        });
      } else {
        failedCount++;
      }
    }
  }

  return {
    billingMonth,
    billingYear,
    generatedCount,
    skippedCount,
    failedCount,
    skippedDetails,
  };
}

/**
 * List rent records with filtering and pagination
 */
export async function listRentRecords(params: ListRentParams) {
  // Update overdue records prior to listing
  await updateOverdueRentRecords();

  const where: Prisma.RentRecordWhereInput = {};

  if (params.billingMonth && params.billingYear) {
    where.billingPeriod = formatBillingPeriod(params.billingYear, params.billingMonth);
  } else if (params.billingYear) {
    where.billingPeriod = { startsWith: `${params.billingYear}-` };
  } else if (params.billingMonth) {
    where.billingPeriod = { endsWith: `-${String(params.billingMonth).padStart(2, "0")}` };
  }

  if (params.status) {
    where.status = params.status;
  }

  if (params.search) {
    const searchTerm = params.search.trim();
    where.member = {
      is: {
        OR: [
          { fullName: { contains: searchTerm } },
          { phone: { contains: searchTerm } },
        ],
      },
    };
  }

  if (params.roomId || params.floorId) {
    where.bedAssignment = {
      is: {
        bed: {
          is: {
            ...(params.roomId ? { roomId: params.roomId } : {}),
            ...(params.floorId ? { room: { is: { floorId: params.floorId } } } : {}),
          },
        },
      },
    };
  }

  const page = params.page || 1;
  const limit = params.limit || 10;
  const skip = (page - 1) * limit;

  const [total, records] = await Promise.all([
    prisma.rentRecord.count({ where }),
    prisma.rentRecord.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ dueDate: "desc" }, { id: "desc" }],
      include: {
        member: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            email: true,
            status: true,
          },
        },
        bedAssignment: {
          include: {
            bed: {
              include: {
                room: {
                  include: {
                    floor: true,
                  },
                },
              },
            },
          },
        },
        payments: {
          select: {
            id: true,
            amount: true,
            paymentDate: true,
            paymentMethod: true,
            transactionReference: true,
            createdAt: true,
          },
        },
      },
    }),
  ]);

  return {
    records: records.map(formatRentRecordResponse),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Retrieve a single rent record by ID with relations
 */
export async function getRentRecordById(rentId: number) {
  // Update overdue records prior to retrieval
  await updateOverdueRentRecords();

  const record = await prisma.rentRecord.findUnique({
    where: { id: rentId },
    include: {
      member: true,
      bedAssignment: {
        include: {
          bed: {
            include: {
              room: {
                include: {
                  floor: true,
                },
              },
            },
          },
        },
      },
      payments: {
        select: {
          id: true,
          amount: true,
          paymentDate: true,
          paymentMethod: true,
          transactionReference: true,
          createdAt: true,
        },
      },
    },
  });

  if (!record) {
    throw new AppError("Rent record not found", 404, { rentId }, "RENT_RECORD_NOT_FOUND");
  }

  return formatRentRecordResponse(record);
}

/**
 * Get rent summary metrics (generated, pending, overdue, paid) for a billing period
 */
export async function getRentSummary(params: RentSummaryParams) {
  // Update overdue records prior to aggregation
  await updateOverdueRentRecords();

  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60000;
  const localNow = new Date(now.getTime() - offsetMs);
  const currentYear = localNow.getFullYear();
  const currentMonth = localNow.getMonth() + 1;

  const billingYear = params.billingYear || currentYear;
  const billingMonth = params.billingMonth || currentMonth;
  const billingPeriod = formatBillingPeriod(billingYear, billingMonth);

  const [statusGroups, totalCount] = await Promise.all([
    prisma.rentRecord.groupBy({
      by: ["status"],
      where: { billingPeriod },
      _sum: {
        totalDue: true,
        amountPaid: true,
      },
      _count: {
        id: true,
      },
    }),
    prisma.rentRecord.count({
      where: { billingPeriod },
    }),
  ]);

  let totalRentGenerated = 0;
  let pendingRentAmount = 0;
  let overdueRentAmount = 0;
  let paidAmount = 0;
  let pendingRecordCount = 0;
  let overdueRecordCount = 0;
  let paidRecordCount = 0;
  let partiallyPaidRecordCount = 0;

  for (const group of statusGroups) {
    const due = Number(group._sum.totalDue || 0);
    const paid = Number(group._sum.amountPaid || 0);
    const count = group._count.id;

    totalRentGenerated += due;
    paidAmount += paid;

    switch (group.status) {
      case RentStatus.PENDING:
        pendingRentAmount += due;
        pendingRecordCount += count;
        break;
      case RentStatus.OVERDUE:
        overdueRentAmount += due;
        overdueRecordCount += count;
        break;
      case RentStatus.PAID:
        paidRecordCount += count;
        break;
      case RentStatus.PARTIALLY_PAID:
        partiallyPaidRecordCount += count;
        break;
    }
  }

  return {
    billingMonth,
    billingYear,
    billingPeriod,
    totalRentGenerated,
    billedMembersCount: totalCount,
    pendingRentAmount,
    overdueRentAmount,
    paidAmount,
    pendingRecordCount,
    overdueRecordCount,
    paidRecordCount,
    partiallyPaidRecordCount,
  };
}
