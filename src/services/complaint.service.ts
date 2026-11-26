import { prisma } from "../config/prisma.js";
import {
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  NotificationType,
  Prisma,
} from "@prisma/client";
import { AppError } from "../utils/appError.js";
import { maskIdProof } from "./member.service.js";
import {
  CreateComplaintInput,
  UpdateComplaintStatusInput,
  AddComplaintUpdateInput,
  ListComplaintsParams,
} from "../validators/complaint.validators.js";

const MAINTENANCE_CATEGORIES: ComplaintCategory[] = [
  ComplaintCategory.PLUMBING,
  ComplaintCategory.ELECTRICAL,
  ComplaintCategory.WIFI,
  ComplaintCategory.CLEANING,
  ComplaintCategory.CARPENTRY,
];

/**
 * Formats a complaint record into a safe, clean response DTO
 */
export function formatComplaintResponse(complaint: any) {
  return {
    id: complaint.id,
    title: complaint.title,
    description: complaint.description,
    category: complaint.category,
    priority: complaint.priority,
    status: complaint.status,
    resolvedAt: complaint.resolvedAt ? complaint.resolvedAt.toISOString() : null,
    createdAt: complaint.createdAt.toISOString(),
    updatedAt: complaint.updatedAt.toISOString(),
    memberId: complaint.memberId,
    roomId: complaint.roomId,
    member: complaint.member
      ? {
          id: complaint.member.id,
          fullName: complaint.member.fullName,
          phone: complaint.member.phone,
          email: complaint.member.email,
          ...(complaint.member.idProofNumber
            ? { idProofNumberMasked: maskIdProof(complaint.member.idProofNumber) }
            : {}),
        }
      : undefined,
    room: complaint.room
      ? {
          id: complaint.room.id,
          roomNumber: complaint.room.roomNumber,
          floorId: complaint.room.floorId,
          floorNumber: complaint.room.floor?.floorNumber,
        }
      : undefined,
    updates: complaint.updates
      ? complaint.updates.map((u: any) => ({
          id: u.id,
          comment: u.comment,
          statusTransition: u.statusTransition,
          createdAt: u.createdAt.toISOString(),
          author: u.author
            ? {
                id: u.author.id,
                name: u.author.name,
                email: u.author.email,
                role: u.author.role,
              }
            : undefined,
        }))
      : undefined,
    _count: complaint._count,
  };
}

/**
 * List complaints with optional filtering and pagination
 */
export async function listComplaints(params: ListComplaintsParams) {
  const where: Prisma.ComplaintWhereInput = {};

  if (params.status) {
    where.status = params.status;
  }

  if (params.priority) {
    where.priority = params.priority;
  }

  if (params.category) {
    where.category = params.category;
  }

  if (params.roomId) {
    where.roomId = params.roomId;
  }

  if (params.memberId) {
    where.memberId = params.memberId;
  }

  if (params.isMaintenance) {
    where.category = { in: MAINTENANCE_CATEGORIES };
  }

  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { title: { contains: q } },
      { description: { contains: q } },
      { member: { fullName: { contains: q } } },
      { room: { roomNumber: { contains: q } } },
    ];
  }

  const page = params.page || 1;
  const limit = params.limit || 10;
  const skip = (page - 1) * limit;

  const [total, records] = await Promise.all([
    prisma.complaint.count({ where }),
    prisma.complaint.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      include: {
        member: true,
        room: {
          include: {
            floor: true,
          },
        },
        _count: {
          select: { updates: true },
        },
      },
    }),
  ]);

  const formattedRecords = records.map(formatComplaintResponse);
  const totalPages = Math.ceil(total / limit);

  return {
    complaints: formattedRecords,
    records: formattedRecords,
    total,
    page,
    limit,
    totalPages,
    pagination: {
      total,
      page,
      limit,
      totalPages,
    },
  };
}

/**
 * Aggregates complaint status and priority metrics
 */
export async function getComplaintSummary() {
  const [
    total,
    open,
    inProgress,
    resolved,
    closed,
    urgent,
    high,
    maintenanceCount,
  ] = await Promise.all([
    prisma.complaint.count(),
    prisma.complaint.count({ where: { status: ComplaintStatus.OPEN } }),
    prisma.complaint.count({ where: { status: ComplaintStatus.IN_PROGRESS } }),
    prisma.complaint.count({ where: { status: ComplaintStatus.RESOLVED } }),
    prisma.complaint.count({ where: { status: ComplaintStatus.CLOSED } }),
    prisma.complaint.count({
      where: {
        priority: ComplaintPriority.URGENT,
        status: { in: [ComplaintStatus.OPEN, ComplaintStatus.IN_PROGRESS] },
      },
    }),
    prisma.complaint.count({
      where: {
        priority: ComplaintPriority.HIGH,
        status: { in: [ComplaintStatus.OPEN, ComplaintStatus.IN_PROGRESS] },
      },
    }),
    prisma.complaint.count({
      where: {
        category: { in: MAINTENANCE_CATEGORIES },
        status: { in: [ComplaintStatus.OPEN, ComplaintStatus.IN_PROGRESS] },
      },
    }),
  ]);

  return {
    total,
    open,
    inProgress,
    resolved,
    closed,
    urgent,
    high,
    activeComplaints: open + inProgress,
    maintenanceCount,
  };
}

/**
 * Retrieve full details of a specific complaint
 */
export async function getComplaintById(complaintId: number) {
  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: {
      member: true,
      room: {
        include: {
          floor: true,
        },
      },
      updates: {
        orderBy: { createdAt: "asc" },
        include: {
          author: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
            },
          },
        },
      },
    },
  });

  if (!complaint) {
    throw new AppError("Complaint not found", 404, { complaintId }, "COMPLAINT_NOT_FOUND");
  }

  return formatComplaintResponse(complaint);
}

/**
 * Register a new complaint ticket
 */
export async function createComplaint(
  input: CreateComplaintInput,
  authorUserId: number
) {
  // 1. Verify Member exists
  const member = await prisma.member.findUnique({
    where: { id: input.memberId },
  });
  if (!member) {
    throw new AppError("Member not found", 404, { memberId: input.memberId }, "MEMBER_NOT_FOUND");
  }

  // 2. Verify Room exists
  const room = await prisma.room.findUnique({
    where: { id: input.roomId },
  });
  if (!room) {
    throw new AppError("Room not found", 404, { roomId: input.roomId }, "ROOM_NOT_FOUND");
  }

  // 3. Create Complaint & initial update log within transaction
  const result = await prisma.$transaction(async (tx) => {
    const complaint = await tx.complaint.create({
      data: {
        memberId: input.memberId,
        roomId: input.roomId,
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category,
        priority: input.priority,
        status: ComplaintStatus.OPEN,
      },
      include: {
        member: true,
        room: {
          include: {
            floor: true,
          },
        },
      },
    });

    // Create initial update entry
    await tx.complaintUpdate.create({
      data: {
        complaintId: complaint.id,
        authorUserId,
        comment: `Complaint ticket opened: ${input.title.trim()}`,
        statusTransition: ComplaintStatus.OPEN,
      },
    });

    // Notify active owners
    const owners = await tx.user.findMany({
      where: { role: "OWNER", isActive: true },
      select: { id: true },
    });

    for (const owner of owners) {
      await tx.notification.create({
        data: {
          userId: owner.id,
          title: `New Complaint: ${complaint.title}`,
          message: `${member.fullName} in Room ${room.roomNumber} logged a new ${complaint.category} complaint.`,
          type: NotificationType.NEW_COMPLAINT,
          actionUrl: `/complaints/${complaint.id}`,
        },
      });
    }

    return complaint;
  });

  return formatComplaintResponse(result);
}

/**
 * Update complaint status with transition log
 */
export async function updateComplaintStatus(
  complaintId: number,
  input: UpdateComplaintStatusInput,
  authorUserId: number
) {
  const existing = await prisma.complaint.findUnique({
    where: { id: complaintId },
  });

  if (!existing) {
    throw new AppError("Complaint not found", 404, { complaintId }, "COMPLAINT_NOT_FOUND");
  }

  const isResolvedOrClosed =
    input.status === ComplaintStatus.RESOLVED || input.status === ComplaintStatus.CLOSED;
  const resolvedAt = isResolvedOrClosed ? new Date() : null;

  const commentText =
    input.comment && input.comment.trim()
      ? input.comment.trim()
      : `Status changed from ${existing.status} to ${input.status}`;

  const updated = await prisma.$transaction(async (tx) => {
    const comp = await tx.complaint.update({
      where: { id: complaintId },
      data: {
        status: input.status,
        resolvedAt,
      },
      include: {
        member: true,
        room: {
          include: {
            floor: true,
          },
        },
        updates: {
          orderBy: { createdAt: "asc" },
          include: {
            author: true,
          },
        },
      },
    });

    await tx.complaintUpdate.create({
      data: {
        complaintId,
        authorUserId,
        comment: commentText,
        statusTransition: input.status,
      },
    });

    return comp;
  });

  return getComplaintById(complaintId);
}

/**
 * Add a comment or investigation note to a complaint
 */
export async function addComplaintUpdate(
  complaintId: number,
  input: AddComplaintUpdateInput,
  authorUserId: number
) {
  const existing = await prisma.complaint.findUnique({
    where: { id: complaintId },
  });

  if (!existing) {
    throw new AppError("Complaint not found", 404, { complaintId }, "COMPLAINT_NOT_FOUND");
  }

  const result = await prisma.$transaction(async (tx) => {
    // If statusTransition is specified and different, update parent
    if (input.statusTransition && input.statusTransition !== existing.status) {
      const isResolvedOrClosed =
        input.statusTransition === ComplaintStatus.RESOLVED ||
        input.statusTransition === ComplaintStatus.CLOSED;
      await tx.complaint.update({
        where: { id: complaintId },
        data: {
          status: input.statusTransition,
          resolvedAt: isResolvedOrClosed ? new Date() : null,
        },
      });
    }

    const update = await tx.complaintUpdate.create({
      data: {
        complaintId,
        authorUserId,
        comment: input.comment.trim(),
        statusTransition: input.statusTransition || null,
      },
      include: {
        author: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    return update;
  });

  return {
    id: result.id,
    comment: result.comment,
    statusTransition: result.statusTransition,
    createdAt: result.createdAt.toISOString(),
    author: result.author,
  };
}
