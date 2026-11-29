import { prisma } from "../config/prisma.js";
import { MemberStatus, AssignmentStatus, Prisma } from "@prisma/client";
import { AppError } from "../utils/appError.js";
import {
  CreateMemberInput,
  UpdateMemberInput,
  ListMembersQuery,
} from "../validators/member.validators.js";
import { sendMemberInvitation } from "./accountActivation.service.js";

export function normalizePhone(phone: string): string {
  const cleaned = phone.replace(/[\s\-\(\)]/g, "");
  if (/^[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  if (/^0[6-9]\d{9}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function normalizeEmail(email?: string | null): string | null {
  if (!email || !email.trim()) return null;
  return email.trim().toLowerCase();
}

export function maskIdProof(idProofNumber: string): string {
  if (!idProofNumber) return "";
  const trimmed = idProofNumber.trim();
  if (trimmed.length <= 4) return trimmed;
  const maskedSection = "X".repeat(Math.max(0, trimmed.length - 4));
  return `${maskedSection}${trimmed.slice(-4)}`;
}

export interface ActiveAssignmentDto {
  assignmentId: number;
  bedId: number;
  bedNumber: string;
  bedCode: string;
  roomId: number;
  roomNumber: string;
  floorNumber: number;
  agreedMonthlyRent: number;
  startDate: string;
  status: string;
}

export interface MemberListItemDto {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  status: MemberStatus;
  createdAt: string;
  currentAssignment: ActiveAssignmentDto | null;
  accountStatus?: string | null;
  userId?: number | null;
}

export interface MemberProfileDto {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  idProofType: string;
  idProofNumberMasked: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactPhone: string;
  status: MemberStatus;
  createdAt: string;
  updatedAt: string;
  accountStatus?: string | null;
  userId?: number | null;
  devPreviewUrl?: string;
  currentAssignment: (ActiveAssignmentDto & {
    securityDeposit: number;
    rentDueDay: number;
    roomCategory: string;
  }) | null;
  assignmentHistory: {
    assignmentId: number;
    bedId: number;
    bedCode: string;
    roomNumber: string;
    floorNumber: number;
    startDate: string;
    endDate: string | null;
    agreedMonthlyRent: number;
    status: string;
  }[];
}

export async function registerMember(data: CreateMemberInput): Promise<Omit<MemberProfileDto, "assignmentHistory">> {
  const phone = normalizePhone(data.phone);
  const email = normalizeEmail(data.email);

  // 1. Check duplicate phone
  const existingByPhone = await prisma.member.findUnique({
    where: { phone },
  });
  if (existingByPhone) {
    throw new AppError(
      "A member with this phone number already exists.",
      409,
      { field: "phone" },
      "DUPLICATE_PHONE"
    );
  }

  // 2. Check duplicate email if provided
  if (email) {
    const existingByEmail = await prisma.member.findFirst({
      where: { email },
    });
    if (existingByEmail) {
      throw new AppError(
        "A member with this email address already exists.",
        409,
        { field: "email" },
        "DUPLICATE_EMAIL"
      );
    }
  }

  // 3. Create member in database (initial status: ACTIVE, no bed assigned yet)
  const member = await prisma.member.create({
    data: {
      fullName: data.fullName.trim(),
      phone,
      email,
      idProofType: data.idProofType || "Aadhaar",
      idProofNumber: data.idProofNumber.trim(),
      emergencyContactName: data.emergencyContactName.trim(),
      emergencyContactRelation: data.emergencyContactRelation.trim(),
      emergencyContactPhone: normalizePhone(data.emergencyContactPhone),
      status: MemberStatus.ACTIVE,
    },
  });

  // 4. Automatically provision user account and dispatch activation invitation if email exists
  let invitationResult: any = null;
  if (member.email) {
    try {
      invitationResult = await sendMemberInvitation(member.id);
    } catch (err) {
      console.warn(`[registerMember] Could not automatically send invitation for member ${member.id}:`, err);
    }
  }

  return {
    id: member.id,
    fullName: member.fullName,
    phone: member.phone,
    email: member.email,
    idProofType: member.idProofType,
    idProofNumberMasked: maskIdProof(member.idProofNumber),
    emergencyContactName: member.emergencyContactName,
    emergencyContactRelation: member.emergencyContactRelation,
    emergencyContactPhone: member.emergencyContactPhone,
    status: member.status,
    accountStatus: invitationResult ? "PENDING_ACTIVATION" : null,
    devPreviewUrl: invitationResult?.devPreviewUrl,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
    currentAssignment: null,
  };
}

export async function getMembersList(query: ListMembersQuery): Promise<{
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  members: MemberListItemDto[];
}> {
  const { page, limit, search, status, floorNumber, roomId, roomNumber, sortBy, sortOrder } = query;
  const skip = (page - 1) * limit;

  const where: Prisma.MemberWhereInput = {};

  if (status) {
    where.status = status;
  }

  if (search) {
    where.OR = [
      { fullName: { contains: search } },
      { phone: { contains: search } },
    ];
  }

  if (floorNumber || roomId || roomNumber) {
    where.assignments = {
      some: {
        status: AssignmentStatus.ACTIVE,
        bed: {
          room: {
            ...(floorNumber ? { floor: { floorNumber } } : {}),
            ...(roomId ? { id: roomId } : {}),
            ...(roomNumber ? { roomNumber } : {}),
          },
        },
      },
    };
  }

  const orderBy: Prisma.MemberOrderByWithRelationInput =
    sortBy === "name" ? { fullName: sortOrder } : { createdAt: sortOrder };

  const [total, members] = await Promise.all([
    prisma.member.count({ where }),
    prisma.member.findMany({
      where,
      skip,
      take: limit,
      orderBy,
      include: {
        user: {
          select: {
            id: true,
            accountStatus: true,
          },
        },
        assignments: {
          where: { status: AssignmentStatus.ACTIVE },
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
      },
    }),
  ]);

  const items: MemberListItemDto[] = members.map((m) => {
    const active = m.assignments[0];
    const currentAssignment: ActiveAssignmentDto | null = active
      ? {
          assignmentId: active.id,
          bedId: active.bed.id,
          bedNumber: active.bed.bedNumber,
          bedCode: active.bed.bedCode,
          roomId: active.bed.room.id,
          roomNumber: active.bed.room.roomNumber,
          floorNumber: active.bed.room.floor.floorNumber,
          agreedMonthlyRent: Number(active.agreedMonthlyRent),
          startDate: active.startDate.toISOString().split("T")[0],
          status: active.status,
        }
      : null;

    return {
      id: m.id,
      fullName: m.fullName,
      phone: m.phone,
      email: m.email,
      status: m.status,
      accountStatus: m.user?.accountStatus ?? null,
      userId: m.user?.id ?? null,
      createdAt: m.createdAt.toISOString(),
      currentAssignment,
    };
  });

  return {
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit) || 1,
    members: items,
  };
}

export async function getMemberProfile(memberId: number): Promise<MemberProfileDto> {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      user: {
        select: {
          id: true,
          accountStatus: true,
        },
      },
      assignments: {
        orderBy: { startDate: "desc" },
        include: {
          bed: {
            include: {
              room: {
                include: {
                  floor: true,
                  roomType: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!member) {
    throw new AppError("Member not found", 404, undefined, "MEMBER_NOT_FOUND");
  }

  const activeAssignment = member.assignments.find((a) => a.status === AssignmentStatus.ACTIVE);
  const currentAssignment = activeAssignment
    ? {
        assignmentId: activeAssignment.id,
        bedId: activeAssignment.bed.id,
        bedNumber: activeAssignment.bed.bedNumber,
        bedCode: activeAssignment.bed.bedCode,
        roomId: activeAssignment.bed.room.id,
        roomNumber: activeAssignment.bed.room.roomNumber,
        floorNumber: activeAssignment.bed.room.floor.floorNumber,
        roomCategory: activeAssignment.bed.room.roomType.name,
        agreedMonthlyRent: Number(activeAssignment.agreedMonthlyRent),
        securityDeposit: Number(activeAssignment.securityDeposit),
        rentDueDay: activeAssignment.rentDueDay,
        startDate: activeAssignment.startDate.toISOString().split("T")[0],
        status: activeAssignment.status,
      }
    : null;

  const assignmentHistory = member.assignments.map((a) => ({
    assignmentId: a.id,
    bedId: a.bed.id,
    bedCode: a.bed.bedCode,
    roomNumber: a.bed.room.roomNumber,
    floorNumber: a.bed.room.floor.floorNumber,
    startDate: a.startDate.toISOString().split("T")[0],
    endDate: a.endDate ? a.endDate.toISOString().split("T")[0] : null,
    agreedMonthlyRent: Number(a.agreedMonthlyRent),
    status: a.status,
  }));

  return {
    id: member.id,
    fullName: member.fullName,
    phone: member.phone,
    email: member.email,
    idProofType: member.idProofType,
    idProofNumberMasked: maskIdProof(member.idProofNumber),
    emergencyContactName: member.emergencyContactName,
    emergencyContactRelation: member.emergencyContactRelation,
    emergencyContactPhone: member.emergencyContactPhone,
    status: member.status,
    accountStatus: member.user?.accountStatus ?? null,
    userId: member.user?.id ?? null,
    createdAt: member.createdAt.toISOString(),
    updatedAt: member.updatedAt.toISOString(),
    currentAssignment,
    assignmentHistory,
  };
}

export async function updateMember(
  memberId: number,
  data: UpdateMemberInput
): Promise<Omit<MemberProfileDto, "assignmentHistory">> {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      assignments: {
        where: { status: AssignmentStatus.ACTIVE },
        include: {
          bed: {
            include: {
              room: {
                include: {
                  floor: true,
                  roomType: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!member) {
    throw new AppError("Member not found", 404, undefined, "MEMBER_NOT_FOUND");
  }

  // Enforce KYC immutability (defense in depth)
  if ((data as any).idProofType !== undefined || (data as any).idProofNumber !== undefined) {
    throw new AppError(
      "KYC identification document fields are immutable and cannot be updated via profile updates.",
      400,
      { fields: ["idProofType", "idProofNumber"] },
      "IMMUTABLE_KYC_FIELD"
    );
  }

  // Handle phone uniqueness if changed
  let updatedPhone: string | undefined = undefined;
  if (data.phone) {
    const normalized = normalizePhone(data.phone);
    if (normalized !== member.phone) {
      const duplicate = await prisma.member.findUnique({
        where: { phone: normalized },
      });
      if (duplicate && duplicate.id !== memberId) {
        throw new AppError(
          "A member with this phone number already exists.",
          409,
          { field: "phone" },
          "DUPLICATE_PHONE"
        );
      }
      updatedPhone = normalized;
    }
  }

  // Handle email uniqueness if changed
  let updatedEmail: string | null | undefined = undefined;
  if (data.email !== undefined) {
    const normalized = normalizeEmail(data.email);
    if (normalized !== member.email) {
      if (normalized) {
        const duplicate = await prisma.member.findFirst({
          where: { email: normalized },
        });
        if (duplicate && duplicate.id !== memberId) {
          throw new AppError(
            "A member with this email address already exists.",
            409,
            { field: "email" },
            "DUPLICATE_EMAIL"
          );
        }
      }
      updatedEmail = normalized;
    }
  }

  const updated = await prisma.member.update({
    where: { id: memberId },
    data: {
      ...(data.fullName ? { fullName: data.fullName.trim() } : {}),
      ...(updatedPhone ? { phone: updatedPhone } : {}),
      ...(updatedEmail !== undefined ? { email: updatedEmail } : {}),
      ...(data.emergencyContactName ? { emergencyContactName: data.emergencyContactName.trim() } : {}),
      ...(data.emergencyContactRelation ? { emergencyContactRelation: data.emergencyContactRelation.trim() } : {}),
      ...(data.emergencyContactPhone ? { emergencyContactPhone: normalizePhone(data.emergencyContactPhone) } : {}),
    },
    include: {
      user: {
        select: {
          id: true,
          accountStatus: true,
        },
      },
    },
  });

  const active = member.assignments[0];
  const currentAssignment = active
    ? {
        assignmentId: active.id,
        bedId: active.bed.id,
        bedNumber: active.bed.bedNumber,
        bedCode: active.bed.bedCode,
        roomId: active.bed.room.id,
        roomNumber: active.bed.room.roomNumber,
        floorNumber: active.bed.room.floor.floorNumber,
        roomCategory: active.bed.room.roomType.name,
        agreedMonthlyRent: Number(active.agreedMonthlyRent),
        securityDeposit: Number(active.securityDeposit),
        rentDueDay: active.rentDueDay,
        startDate: active.startDate.toISOString().split("T")[0],
        status: active.status,
      }
    : null;

  return {
    id: updated.id,
    fullName: updated.fullName,
    phone: updated.phone,
    email: updated.email,
    idProofType: updated.idProofType,
    idProofNumberMasked: maskIdProof(updated.idProofNumber),
    emergencyContactName: updated.emergencyContactName,
    emergencyContactRelation: updated.emergencyContactRelation,
    emergencyContactPhone: updated.emergencyContactPhone,
    status: updated.status,
    accountStatus: updated.user?.accountStatus ?? null,
    userId: updated.user?.id ?? null,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
    currentAssignment,
  };
}

export async function updateMemberStatus(
  memberId: number,
  status: MemberStatus
): Promise<Omit<MemberProfileDto, "assignmentHistory">> {
  const member = await prisma.member.findUnique({
    where: { id: memberId },
    include: {
      assignments: {
        where: { status: AssignmentStatus.ACTIVE },
        include: {
          bed: {
            include: {
              room: {
                include: {
                  floor: true,
                  roomType: true,
                },
              },
            },
          },
        },
      },
    },
  });

  if (!member) {
    throw new AppError("Member not found", 404, undefined, "MEMBER_NOT_FOUND");
  }

  // Safety rule: Cannot deactivate a member with an active bed assignment
  if (status === MemberStatus.INACTIVE && member.assignments.length > 0) {
    throw new AppError(
      "Cannot deactivate a member with an active bed assignment. Please terminate or reassign the bed assignment before deactivating the member.",
      400,
      { activeAssignmentId: member.assignments[0].id },
      "ACTIVE_ASSIGNMENT_EXISTS"
    );
  }

  const updated = await prisma.member.update({
    where: { id: memberId },
    data: { status },
  });

  const active = member.assignments[0];
  const currentAssignment = active
    ? {
        assignmentId: active.id,
        bedId: active.bed.id,
        bedNumber: active.bed.bedNumber,
        bedCode: active.bed.bedCode,
        roomId: active.bed.room.id,
        roomNumber: active.bed.room.roomNumber,
        floorNumber: active.bed.room.floor.floorNumber,
        roomCategory: active.bed.room.roomType.name,
        agreedMonthlyRent: Number(active.agreedMonthlyRent),
        securityDeposit: Number(active.securityDeposit),
        rentDueDay: active.rentDueDay,
        startDate: active.startDate.toISOString().split("T")[0],
        status: active.status,
      }
    : null;

  return {
    id: updated.id,
    fullName: updated.fullName,
    phone: updated.phone,
    email: updated.email,
    idProofType: updated.idProofType,
    idProofNumberMasked: maskIdProof(updated.idProofNumber),
    emergencyContactName: updated.emergencyContactName,
    emergencyContactRelation: updated.emergencyContactRelation,
    emergencyContactPhone: updated.emergencyContactPhone,
    status: updated.status,
    createdAt: updated.createdAt.toISOString(),
    updatedAt: updated.updatedAt.toISOString(),
    currentAssignment,
  };
}
