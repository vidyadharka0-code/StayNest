import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import {
  AssignmentStatus,
  ComplaintPriority,
  ComplaintStatus,
  NotificationType,
  UserRole,
} from "@prisma/client";
import { AuthenticatedUser } from "../types/express.js";
import {
  CreateMemberComplaintInput,
  MemberRentQuery,
  MemberPaymentQuery,
  MemberComplaintQuery,
} from "../validators/memberPortal.validators.js";
import { getPaymentReceiptPdfBuffer } from "./payment.service.js";
import { getTodayISTString } from "./announcement.service.js";

/**
 * Helper to mask identification numbers (e.g. 123456789012 -> XXXXXXXX9012)
 */
function maskIdProof(idNumber?: string | null): string {
  if (!idNumber) return "Not Provided";
  const str = idNumber.trim();
  if (str.length <= 4) return "XXXX";
  const maskedLength = Math.max(0, str.length - 4);
  return "X".repeat(maskedLength) + str.slice(-4);
}

/**
 * Server-side resolver to safely map an authenticated User to their Member record
 * Strictly rejects access if no member profile matches the authenticated identity.
 */
export async function getMemberForUser(user: AuthenticatedUser) {
  const member = await prisma.member.findFirst({
    where: {
      OR: [
        { phone: user.phone },
        ...(user.email ? [{ email: user.email }] : []),
      ],
    },
    include: {
      assignments: {
        where: { status: AssignmentStatus.ACTIVE },
        include: {
          bed: {
            include: {
              room: {
                include: { floor: true, roomType: true },
              },
            },
          },
        },
      },
    },
  });

  if (!member) {
    throw new AppError(
      "Member profile not found for this account. Please contact PG management.",
      404,
      undefined,
      "MEMBER_PROFILE_NOT_FOUND"
    );
  }

  return member;
}

/**
 * Aggregates all live dashboard overview metrics for the authenticated member
 */
export async function getMemberDashboard(user: AuthenticatedUser) {
  const member = await getMemberForUser(user);
  const activeAssignment = member.assignments?.[0];

  // 1. Current Room & Bed Details
  const roomDetails = activeAssignment
    ? {
        hasAssignment: true,
        assignmentId: activeAssignment.id,
        propertyName: "StayNest – Bengaluru",
        startDate: activeAssignment.startDate.toISOString().split("T")[0],
        floorName: activeAssignment.bed.room.floor.name,
        floorNumber: activeAssignment.bed.room.floor.floorNumber,
        roomNumber: activeAssignment.bed.room.roomNumber,
        bedNumber: activeAssignment.bed.bedNumber,
        sharingType: activeAssignment.bed.room.roomType.sharingType,
        agreedMonthlyRent: Number(activeAssignment.agreedMonthlyRent),
        rentDueDay: activeAssignment.rentDueDay,
        status: activeAssignment.status,
      }
    : {
        hasAssignment: false,
        propertyName: "StayNest – Bengaluru",
        floorName: "Unassigned",
        floorNumber: 0,
        roomNumber: "None",
        bedNumber: "None",
        agreedMonthlyRent: 0,
        rentDueDay: 5,
        status: "NONE",
      };

  // 2. Current Month Rent Summary
  const currentMonthStr = getTodayISTString().slice(0, 7); // e.g. "2026-11"
  const currentRent = await prisma.rentRecord.findFirst({
    where: {
      memberId: member.id,
      billingPeriod: currentMonthStr,
    },
  });

  const latestRentRecord = currentRent || (await prisma.rentRecord.findFirst({
    where: { memberId: member.id },
    orderBy: { billingPeriod: "desc" },
  }));

  const rentSummary = latestRentRecord
    ? {
        hasRecord: true,
        hasCurrentMonthRecord: Boolean(currentRent),
        currentMonth: currentMonthStr,
        rentRecordId: latestRentRecord.id,
        billingPeriod: latestRentRecord.billingPeriod,
        dueDate: latestRentRecord.dueDate.toISOString().split("T")[0],
        totalDue: Number(latestRentRecord.totalDue),
        amountPaid: Number(latestRentRecord.amountPaid),
        outstandingBalance: Math.max(
          0,
          Number((Number(latestRentRecord.totalDue) - Number(latestRentRecord.amountPaid)).toFixed(2))
        ),
        status: latestRentRecord.status,
      }
    : {
        hasRecord: false,
        hasCurrentMonthRecord: false,
        currentMonth: currentMonthStr,
        billingPeriod: currentMonthStr,
        dueDate: `${currentMonthStr}-05`,
        totalDue: roomDetails.agreedMonthlyRent,
        amountPaid: 0,
        outstandingBalance: roomDetails.agreedMonthlyRent,
        status: "PENDING",
      };

  // 3. Payment Activity (Recent 5 payments + backwards-compatible latestPayment)
  const recentPaymentsList = await prisma.payment.findMany({
    where: {
      memberId: member.id,
    },
    orderBy: [{ paymentDate: "desc" }, { id: "desc" }],
    take: 5,
    include: {
      rentRecord: { select: { billingPeriod: true } },
    },
  });

  const latestPayment =
    recentPaymentsList.find((p: any) => !p.isReversed) || recentPaymentsList[0];

  const paymentSummary = latestPayment
    ? {
        hasPayment: true,
        paymentId: latestPayment.id,
        amount: Number(latestPayment.amount),
        paymentMethod: latestPayment.paymentMethod,
        transactionReference: latestPayment.transactionReference || "Direct Receipt",
        paymentDate: latestPayment.paymentDate.toISOString().split("T")[0],
        billingPeriod: latestPayment.rentRecord?.billingPeriod || "N/A",
      }
    : {
        hasPayment: false,
        amount: 0,
        paymentDate: null,
      };

  const formattedRecentPayments = recentPaymentsList.map((p: any) => ({
    id: p.id,
    amount: Number(p.amount),
    paymentMethod: p.paymentMethod,
    transactionReference: p.transactionReference || "Direct Receipt",
    paymentDate: p.paymentDate.toISOString().split("T")[0],
    billingPeriod: p.rentRecord?.billingPeriod || "N/A",
    isReversed: Boolean(p.isReversed),
    status: p.isReversed ? "REVERSED" : "SUCCESS",
    hasReceipt: !p.isReversed,
  }));

  // 4. Complaint Metrics & Recent Complaints
  const [totalComplaints, openComplaints, inProgressComplaints, resolvedComplaints, recentComplaintsList] =
    await Promise.all([
      prisma.complaint.count({ where: { memberId: member.id } }),
      prisma.complaint.count({
        where: { memberId: member.id, status: ComplaintStatus.OPEN },
      }),
      prisma.complaint.count({
        where: { memberId: member.id, status: ComplaintStatus.IN_PROGRESS },
      }),
      prisma.complaint.count({
        where: {
          memberId: member.id,
          status: { in: [ComplaintStatus.RESOLVED, ComplaintStatus.CLOSED] },
        },
      }),
      prisma.complaint.findMany({
        where: { memberId: member.id },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: {
          room: { select: { roomNumber: true } },
          updates: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: {
              author: { select: { name: true, role: true } },
            },
          },
        },
      }),
    ]);

  // 5. Active Community Announcements (Top 3 active, strictly excluding archived & deactivated)
  const todayISTStr = getTodayISTString();
  const todayISTDate = new Date(`${todayISTStr}T00:00:00.000Z`);
  const announcementWhere: any = {
    isArchived: false,
    isDeactivated: false,
    OR: [
      { expiresAt: null },
      { expiresAt: { gte: todayISTDate } },
    ],
  };
  const activeAnnouncements = await prisma.announcement.findMany({
    where: announcementWhere,
    orderBy: { createdAt: "desc" },
    take: 3,
    select: {
      id: true,
      title: true,
      content: true,
      priority: true,
      createdAt: true,
      expiresAt: true,
    },
  });

  // 6. Notifications (Recent 5 notifications + unread count)
  const [unreadNotificationsCount, recentNotificationsList] = await Promise.all([
    prisma.notification.count({
      where: { userId: user.id, isRead: false },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        message: true,
        type: true,
        isRead: true,
        actionUrl: true,
        createdAt: true,
      },
    }),
  ]);

  return {
    member: {
      id: member.id,
      fullName: member.fullName,
      phone: member.phone,
      email: member.email,
      status: member.status,
    },
    room: roomDetails,
    rent: rentSummary,
    payment: paymentSummary,
    recentPayments: formattedRecentPayments,
    complaints: {
      total: totalComplaints,
      open: openComplaints,
      inProgress: inProgressComplaints,
      resolved: resolvedComplaints,
    },
    recentComplaints: recentComplaintsList.map((c) => ({
      id: c.id,
      category: c.category,
      title: c.title,
      description: c.description,
      priority: c.priority,
      status: c.status,
      roomNumber: c.room.roomNumber,
      createdAt: c.createdAt.toISOString(),
      latestUpdate: c.updates?.[0]
        ? {
            comment: c.updates[0].comment,
            authorName: c.updates[0].author.name,
            authorRole: c.updates[0].author.role,
            createdAt: c.updates[0].createdAt.toISOString(),
          }
        : null,
    })),
    announcements: activeAnnouncements.map((a) => ({
      id: a.id,
      title: a.title,
      content: a.content.replace(/\n?<!-- STAYNEST_ORIGINAL_EXPIRES: \d{4}-\d{2}-\d{2} -->/, "").trim(),
      priority: a.priority,
      createdAt: a.createdAt.toISOString(),
      expiresAt: a.expiresAt ? a.expiresAt.toISOString().split("T")[0] : null,
    })),
    recentNotifications: recentNotificationsList.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.isRead,
      actionUrl: n.actionUrl,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadNotificationsCount,
  };
}

/**
 * Returns sanitized member profile with masked KYC
 */
export async function getMemberProfile(user: AuthenticatedUser) {
  const member = await getMemberForUser(user);
  const activeAssignment = member.assignments?.[0];

  return {
    id: member.id,
    fullName: member.fullName,
    phone: member.phone,
    email: member.email,
    status: member.status,
    idProofType: member.idProofType,
    idProofNumberMasked: maskIdProof(member.idProofNumber),
    emergencyContactName: member.emergencyContactName,
    emergencyContactRelation: member.emergencyContactRelation,
    emergencyContactPhone: member.emergencyContactPhone,
    joiningDate: activeAssignment
      ? activeAssignment.startDate.toISOString().split("T")[0]
      : member.createdAt.toISOString().split("T")[0],
    currentRoom: activeAssignment
      ? {
          floorName: activeAssignment.bed.room.floor.name,
          floorNumber: activeAssignment.bed.room.floor.floorNumber,
          roomNumber: activeAssignment.bed.room.roomNumber,
          bedNumber: activeAssignment.bed.bedNumber,
          sharingType: activeAssignment.bed.room.roomType.sharingType,
          agreedMonthlyRent: Number(activeAssignment.agreedMonthlyRent),
        }
      : null,
  };
}

/**
 * Returns paginated rent records strictly belonging to the authenticated member
 */
export async function getMemberRentRecords(user: AuthenticatedUser, query: MemberRentQuery) {
  const member = await getMemberForUser(user);

  const where: any = { memberId: member.id };
  if (query.billingMonth) {
    where.billingPeriod = query.billingMonth;
  }
  if (query.status) {
    where.status = query.status;
  }

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const [total, records] = await Promise.all([
    prisma.rentRecord.count({ where }),
    prisma.rentRecord.findMany({
      where,
      skip,
      take: limit,
      orderBy: { billingPeriod: "desc" },
    }),
  ]);

  return {
    records: records.map((r) => {
      const totalDue = Number(r.totalDue);
      const amountPaid = Number(r.amountPaid);
      return {
        id: r.id,
        billingPeriod: r.billingPeriod,
        dueDate: r.dueDate.toISOString().split("T")[0],
        baseRent: Number(r.baseRent),
        penaltyAmount: Number(r.penaltyAmount),
        discountAmount: Number(r.discountAmount),
        totalDue,
        amountPaid,
        outstandingBalance: Math.max(0, Number((totalDue - amountPaid).toFixed(2))),
        status: r.status,
        createdAt: r.createdAt.toISOString(),
      };
    }),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Returns payment history strictly belonging to the authenticated member
 */
export async function getMemberPayments(user: AuthenticatedUser, query: MemberPaymentQuery) {
  const member = await getMemberForUser(user);

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const where = { memberId: member.id };

  const [total, payments] = await Promise.all([
    prisma.payment.count({ where }),
    prisma.payment.findMany({
      where,
      skip,
      take: limit,
      orderBy: [{ paymentDate: "desc" }, { id: "desc" }],
      include: {
        rentRecord: {
          select: {
            billingPeriod: true,
            totalDue: true,
            amountPaid: true,
          },
        },
      },
    }),
  ]);

  return {
    records: payments.map((p: any) => ({
      id: p.id,
      amount: Number(p.amount),
      paymentMethod: p.paymentMethod,
      transactionReference: p.transactionReference,
      paymentDate: p.paymentDate.toISOString().split("T")[0],
      billingPeriod: p.rentRecord?.billingPeriod || "N/A",
      notes: p.notes,
      isReversed: Boolean(p.isReversed),
      reversedAt: p.reversedAt ? p.reversedAt.toISOString().split("T")[0] : null,
      reversalReason: p.reversalReason,
      hasReceipt: !p.isReversed,
      createdAt: p.createdAt.toISOString(),
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Downloads official PDF receipt strictly enforcing payment ownership
 */
export async function getMemberReceiptPdf(user: AuthenticatedUser, paymentId: number) {
  const member = await getMemberForUser(user);

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    select: { id: true, memberId: true, isReversed: true },
  });

  if (!payment || payment.memberId !== member.id) {
    throw new AppError("Payment receipt not found", 404, { paymentId }, "PAYMENT_NOT_FOUND");
  }

  return getPaymentReceiptPdfBuffer(paymentId);
}

/**
 * Returns complaints submitted by the authenticated member
 */
export async function getMemberComplaints(user: AuthenticatedUser, query: MemberComplaintQuery) {
  const member = await getMemberForUser(user);

  const where: any = { memberId: member.id };
  if (query.category) {
    where.category = query.category;
  }
  if (query.status) {
    where.status = query.status;
  }

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const [total, complaints] = await Promise.all([
    prisma.complaint.count({ where }),
    prisma.complaint.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        room: { select: { roomNumber: true } },
        updates: {
          orderBy: { createdAt: "desc" },
          take: 1,
          include: {
            author: { select: { name: true, role: true } },
          },
        },
      },
    }),
  ]);

  return {
    records: complaints.map((c) => ({
      id: c.id,
      category: c.category,
      title: c.title,
      description: c.description,
      priority: c.priority,
      status: c.status,
      roomNumber: c.room.roomNumber,
      resolvedAt: c.resolvedAt ? c.resolvedAt.toISOString() : null,
      createdAt: c.createdAt.toISOString(),
      latestUpdate: c.updates?.[0]
        ? {
            comment: c.updates[0].comment,
            createdAt: c.updates[0].createdAt.toISOString(),
            authorRole: c.updates[0].author.role,
          }
        : null,
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Retrieves full details of a specific complaint owned by the member
 */
export async function getMemberComplaintById(user: AuthenticatedUser, complaintId: number) {
  const member = await getMemberForUser(user);

  const complaint = await prisma.complaint.findUnique({
    where: { id: complaintId },
    include: {
      room: { select: { roomNumber: true } },
      updates: {
        orderBy: { createdAt: "asc" },
        include: {
          author: { select: { name: true, role: true } },
        },
      },
    },
  });

  if (!complaint || complaint.memberId !== member.id) {
    throw new AppError("Complaint not found", 404, { complaintId }, "COMPLAINT_NOT_FOUND");
  }

  return {
    id: complaint.id,
    category: complaint.category,
    title: complaint.title,
    description: complaint.description,
    priority: complaint.priority,
    status: complaint.status,
    roomNumber: complaint.room.roomNumber,
    resolvedAt: complaint.resolvedAt ? complaint.resolvedAt.toISOString() : null,
    createdAt: complaint.createdAt.toISOString(),
    updates: complaint.updates.map((u) => ({
      id: u.id,
      comment: u.comment,
      statusTransition: u.statusTransition,
      createdAt: u.createdAt.toISOString(),
      author: {
        name: u.author.name,
        role: u.author.role,
      },
    })),
  };
}

/**
 * Creates a new complaint for the authenticated member bound to their active room
 */
export async function createMemberComplaint(
  user: AuthenticatedUser,
  input: CreateMemberComplaintInput
) {
  const member = await getMemberForUser(user);
  const activeAssignment = member.assignments?.[0];

  if (!activeAssignment) {
    throw new AppError(
      "You must have an active room assignment to submit a maintenance complaint.",
      400,
      undefined,
      "NO_ACTIVE_ASSIGNMENT"
    );
  }

  const complaint = await prisma.$transaction(async (tx) => {
    // 1. Create complaint record
    const created = await tx.complaint.create({
      data: {
        memberId: member.id,
        roomId: activeAssignment.bed.roomId,
        category: input.category,
        title: input.title,
        description: input.description,
        priority: ComplaintPriority.MEDIUM,
        status: ComplaintStatus.OPEN,
      },
      include: {
        room: { select: { roomNumber: true } },
      },
    });

    // 2. Insert initial timeline update
    await tx.complaintUpdate.create({
      data: {
        complaintId: created.id,
        authorUserId: user.id,
        comment: "Complaint submitted by resident via Member Portal.",
        statusTransition: ComplaintStatus.OPEN,
      },
    });

    // 3. Dispatch alert notification to active owners and staff
    const adminUsers = await tx.user.findMany({
      where: {
        role: { in: [UserRole.OWNER, UserRole.MANAGER, UserRole.STAFF] },
        isActive: true,
      },
      select: { id: true },
    });

    for (const admin of adminUsers) {
      await tx.notification.create({
        data: {
          userId: admin.id,
          title: `New Resident Complaint: ${created.title}`,
          message: `${member.fullName} (Room ${created.room.roomNumber}) submitted a ${created.category} ticket.`,
          type: NotificationType.NEW_COMPLAINT,
          actionUrl: `/complaints/${created.id}`,
        },
      });
    }

    return created;
  });

  return {
    id: complaint.id,
    category: complaint.category,
    title: complaint.title,
    description: complaint.description,
    priority: complaint.priority,
    status: complaint.status,
    roomNumber: complaint.room.roomNumber,
    createdAt: complaint.createdAt.toISOString(),
  };
}
