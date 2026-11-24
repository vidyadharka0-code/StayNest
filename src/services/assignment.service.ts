import { prisma } from "../config/prisma.js";
import { BedStatus, AssignmentStatus, MemberStatus } from "@prisma/client";
import { AppError } from "../utils/appError.js";
import { maskIdProof } from "./member.service.js";
import {
  CreateAssignmentInput,
  ReassignBedInput,
  MoveOutInput,
} from "../validators/assignment.validators.js";

function formatAssignmentResponse(assignment: any) {
  return {
    id: assignment.id,
    status: assignment.status,
    startDate: assignment.startDate.toISOString().split("T")[0],
    endDate: assignment.endDate ? assignment.endDate.toISOString().split("T")[0] : null,
    agreedMonthlyRent: Number(assignment.agreedMonthlyRent),
    securityDeposit: Number(assignment.securityDeposit),
    rentDueDay: assignment.rentDueDay,
    notes: assignment.notes,
    createdAt: assignment.createdAt.toISOString(),
    updatedAt: assignment.updatedAt.toISOString(),
    member: {
      id: assignment.member.id,
      fullName: assignment.member.fullName,
      phone: assignment.member.phone,
      email: assignment.member.email,
      status: assignment.member.status,
      idProofType: assignment.member.idProofType,
      idProofNumberMasked: maskIdProof(assignment.member.idProofNumber),
      emergencyContactName: assignment.member.emergencyContactName,
      emergencyContactPhone: assignment.member.emergencyContactPhone,
    },
    bed: {
      id: assignment.bed.id,
      bedNumber: assignment.bed.bedNumber,
      bedCode: assignment.bed.bedCode,
      status: assignment.bed.status,
    },
    room: {
      id: assignment.bed.room.id,
      roomNumber: assignment.bed.room.roomNumber,
      capacity: assignment.bed.room.capacity,
      roomCategory: assignment.bed.room.roomType.name,
      configuredMonthlyRent: Number(assignment.bed.room.roomType.defaultMonthlyRent),
    },
    floor: {
      id: assignment.bed.room.floor.id,
      floorNumber: assignment.bed.room.floor.floorNumber,
      name: assignment.bed.room.floor.name,
    },
  };
}

export async function allocateBed(data: CreateAssignmentInput) {
  const startDateStr = data.startDate || data.joiningDate!;
  const parsedStartDate = new Date(`${startDateStr}T00:00:00.000Z`);

  return await prisma.$transaction(async (tx) => {
    // 1. Verify Member existence and ACTIVE status
    const member = await tx.member.findUnique({
      where: { id: data.memberId },
    });
    if (!member) {
      throw new AppError("Member not found", 404, undefined, "MEMBER_NOT_FOUND");
    }
    if (member.status !== MemberStatus.ACTIVE) {
      throw new AppError(
        "Inactive members cannot receive bed assignments.",
        400,
        { memberStatus: member.status },
        "MEMBER_INACTIVE"
      );
    }

    // 2. Verify Member has no existing ACTIVE assignment
    const existingMemberAssignment = await tx.bedAssignment.findFirst({
      where: { memberId: data.memberId, status: AssignmentStatus.ACTIVE },
    });
    if (existingMemberAssignment) {
      throw new AppError(
        "Member already has an active bed assignment.",
        409,
        { activeAssignmentId: existingMemberAssignment.id },
        "MEMBER_ALREADY_ASSIGNED"
      );
    }

    // 3. Pessimistic Row Lock on Bed (Tier 1 Concurrency Defense)
    const lockedBeds: any[] = await tx.$queryRaw`
      SELECT id, room_id, status FROM beds 
      WHERE id = ${data.bedId} FOR UPDATE
    `;
    if (!lockedBeds || lockedBeds.length === 0) {
      throw new AppError("Bed not found", 404, undefined, "BED_NOT_FOUND");
    }
    const lockedBed = lockedBeds[0];

    if (lockedBed.status === BedStatus.OCCUPIED) {
      throw new AppError(
        "Target bed is already occupied.",
        409,
        { bedId: data.bedId },
        "BED_ALREADY_OCCUPIED"
      );
    }
    if (lockedBed.status === BedStatus.MAINTENANCE) {
      throw new AppError(
        "Target bed is currently under maintenance.",
        400,
        { bedId: data.bedId, status: lockedBed.status },
        "INVALID_BED_STATUS"
      );
    }
    if (lockedBed.status !== BedStatus.AVAILABLE) {
      throw new AppError(
        "Target bed is not available for assignment.",
        400,
        { bedId: data.bedId, status: lockedBed.status },
        "INVALID_BED_STATUS"
      );
    }

    // Also check if an active assignment row exists for this bed in bed_assignments
    const existingBedAssignment = await tx.bedAssignment.findFirst({
      where: { bedId: data.bedId, status: AssignmentStatus.ACTIVE },
    });
    if (existingBedAssignment) {
      throw new AppError(
        "Target bed is already occupied.",
        409,
        { bedId: data.bedId },
        "BED_ALREADY_OCCUPIED"
      );
    }

    // 4. Create ACTIVE assignment (Tier 2 DB uniqueness uq_active_bed and uq_active_member enforcers)
    let assignment;
    try {
      assignment = await tx.bedAssignment.create({
        data: {
          bedId: data.bedId,
          memberId: data.memberId,
          startDate: parsedStartDate,
          agreedMonthlyRent: data.agreedMonthlyRent,
          securityDeposit: data.securityDeposit || 0.0,
          rentDueDay: data.rentDueDay || 5,
          status: AssignmentStatus.ACTIVE,
          notes: data.notes || null,
        },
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
          member: true,
        },
      });
    } catch (err: any) {
      if (err.code === "P2002") {
        const target = (err.meta?.target as string) || "";
        if (target.includes("bed") || target.includes("uq_active_bed")) {
          throw new AppError(
            "Target bed is already occupied.",
            409,
            { bedId: data.bedId },
            "BED_ALREADY_OCCUPIED"
          );
        }
        if (target.includes("member") || target.includes("uq_active_member")) {
          throw new AppError(
            "Member already has an active bed assignment.",
            409,
            { memberId: data.memberId },
            "MEMBER_ALREADY_ASSIGNED"
          );
        }
      }
      throw err;
    }

    // 5. Update Bed status to OCCUPIED
    await tx.bed.update({
      where: { id: data.bedId },
      data: { status: BedStatus.OCCUPIED },
    });

    return formatAssignmentResponse(assignment);
  });
}

export async function getAssignmentById(assignmentId: number) {
  const assignment = await prisma.bedAssignment.findUnique({
    where: { id: assignmentId },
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
      member: true,
    },
  });

  if (!assignment) {
    throw new AppError("Assignment not found", 404, undefined, "ASSIGNMENT_NOT_FOUND");
  }

  return formatAssignmentResponse(assignment);
}

export async function reassignBed(assignmentId: number, data: ReassignBedInput) {
  const effectiveDateStr = data.effectiveDate || data.reassignmentDate!;
  const parsedEffectiveDate = new Date(`${effectiveDateStr}T00:00:00.000Z`);

  return await prisma.$transaction(async (tx) => {
    // 1. Fetch current assignment
    const currentAssignment = await tx.bedAssignment.findUnique({
      where: { id: assignmentId },
      include: {
        bed: {
          include: {
            room: true,
          },
        },
        member: true,
      },
    });

    if (!currentAssignment) {
      throw new AppError("Assignment not found", 404, undefined, "ASSIGNMENT_NOT_FOUND");
    }

    if (currentAssignment.status !== AssignmentStatus.ACTIVE) {
      throw new AppError(
        "Only ACTIVE assignments can be reassigned.",
        400,
        { currentStatus: currentAssignment.status },
        "ASSIGNMENT_NOT_ACTIVE"
      );
    }

    // 2. Verify Member is still ACTIVE
    if (currentAssignment.member.status !== MemberStatus.ACTIVE) {
      throw new AppError(
        "Cannot reassign an inactive member.",
        400,
        { memberStatus: currentAssignment.member.status },
        "MEMBER_INACTIVE"
      );
    }

    // 3. Prevent reassignment to the exact same bed
    if (currentAssignment.bedId === data.newBedId) {
      throw new AppError(
        "Cannot reassign member to the same bed.",
        400,
        { bedId: data.newBedId },
        "SAME_BED_REASSIGNMENT"
      );
    }

    // 4. Lock both beds in deterministic numeric order to prevent MySQL InnoDB deadlocks
    const firstLockId = Math.min(currentAssignment.bedId, data.newBedId);
    const secondLockId = Math.max(currentAssignment.bedId, data.newBedId);
    const lockedBeds: any[] = await tx.$queryRaw`
      SELECT id, room_id, status FROM beds 
      WHERE id IN (${firstLockId}, ${secondLockId}) 
      ORDER BY id ASC FOR UPDATE
    `;

    const targetBedLocked = lockedBeds.find((b: any) => b.id === data.newBedId);
    if (!targetBedLocked) {
      throw new AppError("Target bed not found", 404, undefined, "BED_NOT_FOUND");
    }

    if (targetBedLocked.status === BedStatus.OCCUPIED) {
      throw new AppError(
        "Target bed is already occupied.",
        409,
        { bedId: data.newBedId },
        "BED_ALREADY_OCCUPIED"
      );
    }
    if (targetBedLocked.status !== BedStatus.AVAILABLE) {
      throw new AppError(
        "Target bed is not available for assignment.",
        400,
        { bedId: data.newBedId, status: targetBedLocked.status },
        "INVALID_BED_STATUS"
      );
    }

    // Check active assignment on new bed
    const existingTargetAssignment = await tx.bedAssignment.findFirst({
      where: { bedId: data.newBedId, status: AssignmentStatus.ACTIVE },
    });
    if (existingTargetAssignment) {
      throw new AppError(
        "Target bed is already occupied.",
        409,
        { bedId: data.newBedId },
        "BED_ALREADY_OCCUPIED"
      );
    }

    // 5. Terminate the previous assignment (preserving history)
    await tx.bedAssignment.update({
      where: { id: currentAssignment.id },
      data: {
        status: AssignmentStatus.TERMINATED,
        endDate: parsedEffectiveDate,
        notes: currentAssignment.notes
          ? `${currentAssignment.notes}\n[Reassigned to bed ID ${data.newBedId} on ${effectiveDateStr}]`
          : `[Reassigned to bed ID ${data.newBedId} on ${effectiveDateStr}]`,
      },
    });

    // 6. Free the previous bed
    await tx.bed.update({
      where: { id: currentAssignment.bedId },
      data: { status: BedStatus.AVAILABLE },
    });

    // 7. Create new ACTIVE assignment for the member
    const agreedRent =
      data.newAgreedRent !== undefined
        ? data.newAgreedRent
        : Number(currentAssignment.agreedMonthlyRent);

    let newAssignment;
    try {
      newAssignment = await tx.bedAssignment.create({
        data: {
          bedId: data.newBedId,
          memberId: currentAssignment.memberId,
          startDate: parsedEffectiveDate,
          agreedMonthlyRent: agreedRent,
          securityDeposit: currentAssignment.securityDeposit,
          rentDueDay: currentAssignment.rentDueDay,
          status: AssignmentStatus.ACTIVE,
          notes: data.notes || `Reassigned from bed ${currentAssignment.bed.bedCode}`,
        },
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
          member: true,
        },
      });
    } catch (err: any) {
      if (err.code === "P2002") {
        throw new AppError(
          "Target bed is already occupied.",
          409,
          { bedId: data.newBedId },
          "BED_ALREADY_OCCUPIED"
        );
      }
      throw err;
    }

    // 8. Mark the new bed as OCCUPIED
    await tx.bed.update({
      where: { id: data.newBedId },
      data: { status: BedStatus.OCCUPIED },
    });

    return {
      previousAssignment: {
        id: currentAssignment.id,
        bedId: currentAssignment.bedId,
        bedCode: currentAssignment.bed.bedCode,
        status: AssignmentStatus.TERMINATED,
        endDate: effectiveDateStr,
      },
      newAssignment: formatAssignmentResponse(newAssignment),
    };
  });
}

export async function moveOutMember(assignmentId: number, data: MoveOutInput) {
  const moveOutDateStr = data.moveOutDate || data.endDate!;
  const parsedMoveOutDate = new Date(`${moveOutDateStr}T00:00:00.000Z`);

  return await prisma.$transaction(async (tx) => {
    // 1. Fetch assignment
    const assignment = await tx.bedAssignment.findUnique({
      where: { id: assignmentId },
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
        member: true,
      },
    });

    if (!assignment) {
      throw new AppError("Assignment not found", 404, undefined, "ASSIGNMENT_NOT_FOUND");
    }

    if (assignment.status !== AssignmentStatus.ACTIVE) {
      throw new AppError(
        "Assignment is already terminated or completed.",
        400,
        { currentStatus: assignment.status },
        "ASSIGNMENT_ALREADY_TERMINATED"
      );
    }

    // 2. Pessimistic lock on bed
    await tx.$queryRaw`SELECT id FROM beds WHERE id = ${assignment.bedId} FOR UPDATE`;

    // 3. Mark assignment as TERMINATED
    const updatedAssignment = await tx.bedAssignment.update({
      where: { id: assignment.id },
      data: {
        status: AssignmentStatus.TERMINATED,
        endDate: parsedMoveOutDate,
        notes: data.notes
          ? (assignment.notes ? `${assignment.notes}\n[Move-out: ${data.notes}]` : `[Move-out: ${data.notes}]`)
          : assignment.notes,
      },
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
        member: true,
      },
    });

    // 4. Mark bed as AVAILABLE
    await tx.bed.update({
      where: { id: assignment.bedId },
      data: { status: BedStatus.AVAILABLE },
    });

    return {
      assignment: formatAssignmentResponse(updatedAssignment),
      freedBed: {
        id: assignment.bedId,
        bedCode: assignment.bed.bedCode,
        status: BedStatus.AVAILABLE,
      },
    };
  });
}
