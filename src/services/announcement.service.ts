import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import {
  Prisma,
  AnnouncementPriority,
  NotificationType,
  UserRole,
  MemberStatus,
  AssignmentStatus,
} from "@prisma/client";
import {
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
  ListAnnouncementsQuery,
} from "../validators/announcement.validators.js";

const ORIGINAL_EXPIRES_REGEX = /\n?<!-- STAYNEST_ORIGINAL_EXPIRES: (\d{4}-\d{2}-\d{2}) -->/;

export function getTodayISTString(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function getTodayDateIST(): Date {
  const istStr = getTodayISTString();
  return new Date(`${istStr}T00:00:00.000Z`);
}

export interface FormattedAnnouncement {
  id: number;
  propertyId: number;
  authorUserId: number;
  title: string;
  content: string;
  priority: AnnouncementPriority;
  expiresAt: string | null;
  originalExpiresAt: string | null;
  status: "ACTIVE" | "EXPIRED" | "ARCHIVED";
  isActive: boolean;
  isExpired: boolean;
  isDeactivated: boolean;
  isArchived: boolean;
  lifecycleStatus: "ACTIVE" | "EXPIRED" | "DEACTIVATED" | "ARCHIVED";
  createdAt: string;
  updatedAt: string;
  author?: {
    id: number;
    name: string;
    email: string;
    role: string;
  };
}

export function formatAnnouncement(announcement: any): FormattedAnnouncement {
  const todayISTStr = getTodayISTString();
  const expiresAtStr = announcement.expiresAt
    ? announcement.expiresAt.toISOString().split("T")[0]
    : null;
  const originalExpiresAtStr = announcement.originalExpiresAt
    ? announcement.originalExpiresAt.toISOString().split("T")[0]
    : null;

  const isArchived = Boolean(announcement.isArchived);
  const isDeactivated = Boolean(announcement.isDeactivated);
  const isExpired = !isDeactivated && expiresAtStr !== null && expiresAtStr < todayISTStr;
  const isActive = !isArchived && !isDeactivated && !isExpired;

  // Determine backward-compatible status string
  let status: "ACTIVE" | "EXPIRED" | "ARCHIVED" = "ACTIVE";
  if (isArchived) {
    status = "ARCHIVED";
  } else if (isDeactivated || isExpired) {
    status = "EXPIRED";
  }

  // Strip any legacy internal metadata marker from content
  const cleanContent = announcement.content
    ? announcement.content.replace(ORIGINAL_EXPIRES_REGEX, "").trim()
    : "";

  return {
    id: announcement.id,
    propertyId: announcement.propertyId,
    authorUserId: announcement.authorUserId,
    title: announcement.title,
    content: cleanContent,
    priority: announcement.priority,
    expiresAt: expiresAtStr,
    originalExpiresAt: originalExpiresAtStr,
    status,
    isActive,
    isExpired: isExpired || isDeactivated,
    isDeactivated,
    isArchived,
    lifecycleStatus: isArchived
      ? "ARCHIVED"
      : isDeactivated
      ? "DEACTIVATED"
      : isExpired
      ? "EXPIRED"
      : "ACTIVE",
    createdAt: announcement.createdAt.toISOString(),
    updatedAt: announcement.updatedAt.toISOString(),
    author: announcement.author
      ? {
          id: announcement.author.id,
          name: announcement.author.name,
          email: announcement.author.email,
          role: announcement.author.role,
        }
      : undefined,
  };
}

/**
 * Create a new announcement and dispatch notifications strictly to active residents with active bed assignments
 * DEF-7G-03: Exclude owners and non-resident accounts; ensure atomic transaction.
 */
export async function createAnnouncement(
  input: CreateAnnouncementInput,
  authorUserId: number
): Promise<FormattedAnnouncement> {
  const propertyId = input.propertyId || 1;

  // Verify property exists
  const property = await prisma.property.findUnique({
    where: { id: propertyId },
  });
  if (!property) {
    throw new AppError("Property not found", 404, { propertyId }, "PROPERTY_NOT_FOUND");
  }

  const expiresAt = input.expiresAt ? new Date(`${input.expiresAt}T00:00:00.000Z`) : null;

  const announcement = await prisma.$transaction(async (tx) => {
    const created = await tx.announcement.create({
      data: {
        propertyId,
        authorUserId,
        title: input.title,
        content: input.content,
        priority: input.priority || AnnouncementPriority.NORMAL,
        expiresAt,
        isDeactivated: false,
        isArchived: false,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    // DEF-7G-03: Find active members who hold a current active bed assignment
    const activeMembers = await tx.member.findMany({
      where: {
        status: MemberStatus.ACTIVE,
        assignments: {
          some: {
            status: AssignmentStatus.ACTIVE,
          },
        },
      },
      select: {
        phone: true,
        email: true,
      },
    });

    const activePhones = activeMembers.map((m) => m.phone).filter(Boolean);
    const activeEmails = activeMembers.map((m) => m.email).filter(Boolean) as string[];

    // Query active users with role MEMBER matching active resident credentials
    const recipientUsers =
      activePhones.length > 0 || activeEmails.length > 0
        ? await tx.user.findMany({
            where: {
              isActive: true,
              role: UserRole.MEMBER,
              OR: [
                ...(activePhones.length > 0 ? [{ phone: { in: activePhones } }] : []),
                ...(activeEmails.length > 0 ? [{ email: { in: activeEmails } }] : []),
              ],
            },
            select: { id: true },
          })
        : [];

    // Deduplicate recipient user IDs
    const uniqueUserIds = Array.from(new Set(recipientUsers.map((u) => u.id)));

    for (const userId of uniqueUserIds) {
      await tx.notification.create({
        data: {
          userId,
          title: `Announcement: ${created.title}`,
          message:
            created.content.length > 100
              ? `${created.content.substring(0, 97)}...`
              : created.content,
          type:
            created.priority === AnnouncementPriority.CRITICAL
              ? NotificationType.MAINTENANCE_ALERT
              : NotificationType.GENERAL,
          actionUrl: "/member/announcements",
        },
      });
    }

    return created;
  });

  return formatAnnouncement(announcement);
}

/**
 * List announcements for owner management with search, filters, pagination, and summary metrics
 * DEF-7G-01 & DEF-7G-02: Support ARCHIVED and DEACTIVATED filters and metrics
 */
export async function listAnnouncements(query: ListAnnouncementsQuery) {
  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const today = getTodayDateIST();

  const where: Prisma.AnnouncementWhereInput = {};

  if (query.status === "ARCHIVED") {
    where.isArchived = true;
  } else {
    // By default, exclude archived announcements unless explicitly filtering by ARCHIVED
    where.isArchived = false;

    if (query.status === "ACTIVE") {
      where.isDeactivated = false;
      where.OR = [
        { expiresAt: null },
        { expiresAt: { gte: today } },
      ];
    } else if (query.status === "EXPIRED") {
      where.isDeactivated = false;
      where.expiresAt = { lt: today };
    } else if (query.status === "DEACTIVATED") {
      where.isDeactivated = true;
    }
  }

  if (query.priority) {
    where.priority = query.priority;
  }

  if (query.search && query.search.trim()) {
    const s = query.search.trim();
    where.AND = [
      {
        OR: [
          { title: { contains: s } },
          { content: { contains: s } },
        ],
      },
    ];
  }

  const [total, records, activeCount, expiredCount, deactivatedCount, archivedCount, criticalCount] =
    await Promise.all([
      prisma.announcement.count({ where }),
      prisma.announcement.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ createdAt: "desc" }],
        include: {
          author: {
            select: { id: true, name: true, email: true, role: true },
          },
        },
      }),
      prisma.announcement.count({
        where: {
          isArchived: false,
          isDeactivated: false,
          OR: [{ expiresAt: null }, { expiresAt: { gte: today } }],
        },
      }),
      prisma.announcement.count({
        where: {
          isArchived: false,
          isDeactivated: false,
          expiresAt: { lt: today },
        },
      }),
      prisma.announcement.count({
        where: {
          isArchived: false,
          isDeactivated: true,
        },
      }),
      prisma.announcement.count({
        where: {
          isArchived: true,
        },
      }),
      prisma.announcement.count({
        where: {
          isArchived: false,
          priority: AnnouncementPriority.CRITICAL,
          OR: [{ expiresAt: null }, { expiresAt: { gte: today } }],
        },
      }),
    ]);

  return {
    records: records.map(formatAnnouncement),
    metrics: {
      total: activeCount + expiredCount + deactivatedCount,
      activeCount,
      expiredCount,
      deactivatedCount,
      archivedCount,
      criticalCount,
    },
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

/**
 * Member-facing announcement feed: ordered newest first
 * DEF-7G-04: Resident members (MEMBER role) receive strictly active, non-expired, unarchived announcements directly from DB query.
 */
export async function getAnnouncementFeed(propertyId?: number, userRole?: UserRole) {
  const today = getTodayDateIST();

  const where: Prisma.AnnouncementWhereInput = {};
  if (propertyId) {
    where.propertyId = propertyId;
  }

  if (userRole === UserRole.MEMBER) {
    where.isArchived = false;
    where.isDeactivated = false;
    where.OR = [
      { expiresAt: null },
      { expiresAt: { gte: today } },
    ];
  } else {
    // Non-member roles (Staff/Owner) viewing feed exclude archived notices
    where.isArchived = false;
  }

  const records = await prisma.announcement.findMany({
    where,
    orderBy: [
      { createdAt: "desc" },
    ],
    include: {
      author: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });

  return {
    records: records.map(formatAnnouncement),
  };
}

/**
 * Get single announcement by ID
 */
export async function getAnnouncementById(id: number): Promise<FormattedAnnouncement> {
  const announcement = await prisma.announcement.findUnique({
    where: { id },
    include: {
      author: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });

  if (!announcement) {
    throw new AppError("Announcement not found", 404, { id }, "ANNOUNCEMENT_NOT_FOUND");
  }

  return formatAnnouncement(announcement);
}

/**
 * Update an announcement
 * DEF-7G-02: Structured field preservation; edits to body do not affect expiration metadata.
 */
export async function updateAnnouncement(
  id: number,
  input: UpdateAnnouncementInput
): Promise<FormattedAnnouncement> {
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("Announcement not found", 404, { id }, "ANNOUNCEMENT_NOT_FOUND");
  }

  const data: Prisma.AnnouncementUpdateInput = {};
  if (input.title !== undefined) data.title = input.title;
  if (input.content !== undefined) data.content = input.content;
  if (input.priority !== undefined) data.priority = input.priority;
  if (input.expiresAt !== undefined) {
    const newExpires = input.expiresAt
      ? new Date(`${input.expiresAt}T00:00:00.000Z`)
      : null;
    data.expiresAt = newExpires;
    // If announcement is currently deactivated, also update originalExpiresAt
    if (existing.isDeactivated) {
      data.originalExpiresAt = newExpires;
    }
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data,
    include: {
      author: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });

  return formatAnnouncement(updated);
}

/**
 * Deactivate or reactivate an announcement
 * DEF-7G-02 & DEF-7G-05:
 * - Uses structured originalExpiresAt and isDeactivated columns.
 * - Restores valid future original expiration date upon reactivation.
 * - Requires explicit new expiration date if original date passed or announcement naturally expired.
 * - Never silently creates an indefinite active announcement from an expired notice.
 */
export async function updateAnnouncementStatus(
  id: number,
  isActive: boolean,
  newExpiresAt?: string
): Promise<FormattedAnnouncement> {
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("Announcement not found", 404, { id }, "ANNOUNCEMENT_NOT_FOUND");
  }

  const todayISTStr = getTodayISTString();
  const yesterday = new Date(Date.now() - 86400000);

  if (!isActive) {
    // DEACTIVATE:
    // If the announcement currently has a future expiration date, preserve it in originalExpiresAt
    let originalExpiresAt = existing.originalExpiresAt;
    const existingDateStr = existing.expiresAt
      ? existing.expiresAt.toISOString().split("T")[0]
      : null;

    if (existingDateStr && existingDateStr >= todayISTStr) {
      originalExpiresAt = existing.expiresAt;
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        isDeactivated: true,
        originalExpiresAt,
        expiresAt: yesterday,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    return formatAnnouncement(updated);
  } else {
    // REACTIVATE:
    let targetExpiresAt: Date | null = null;

    if (newExpiresAt) {
      if (newExpiresAt < todayISTStr) {
        throw new AppError(
          "New expiration date must be today or in the future",
          400,
          { newExpiresAt },
          "INVALID_EXPIRATION_DATE"
        );
      }
      targetExpiresAt = new Date(`${newExpiresAt}T00:00:00.000Z`);
    } else {
      // No new expiration date provided:
      if (existing.isDeactivated) {
        // Manually deactivated announcement
        if (existing.originalExpiresAt) {
          const origDateStr = existing.originalExpiresAt.toISOString().split("T")[0];
          if (origDateStr >= todayISTStr) {
            // Preserved original date is still valid in future
            targetExpiresAt = existing.originalExpiresAt;
          } else {
            // Original expiration date has elapsed
            throw new AppError(
              "The original expiration date has passed. Please select a new future expiration date to reactivate this announcement.",
              400,
              { originalExpiresAt: origDateStr },
              "EXPIRATION_DATE_REQUIRED"
            );
          }
        } else {
          // Announcement had no original expiration date (indefinite announcement)
          targetExpiresAt = null;
        }
      } else {
        // Naturally expired announcement: require explicit new expiration date
        const existingExpiresAtStr = existing.expiresAt
          ? existing.expiresAt.toISOString().split("T")[0]
          : null;

        if (existingExpiresAtStr && existingExpiresAtStr < todayISTStr) {
          throw new AppError(
            "This announcement has naturally expired. Please provide a new future expiration date to reactivate it.",
            400,
            { expiresAt: existingExpiresAtStr },
            "NEW_EXPIRATION_DATE_REQUIRED"
          );
        }
      }
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        isDeactivated: false,
        expiresAt: targetExpiresAt,
        originalExpiresAt: null,
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    return formatAnnouncement(updated);
  }
}

/**
 * Archive an announcement (soft delete to preserve published audit history)
 * DEF-7G-01: Keeps published record and notification history intact
 */
export async function archiveAnnouncement(id: number): Promise<FormattedAnnouncement> {
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("Announcement not found", 404, { id }, "ANNOUNCEMENT_NOT_FOUND");
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: {
      isArchived: true,
    },
    include: {
      author: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });

  return formatAnnouncement(updated);
}

/**
 * Restore an archived announcement
 * DEF-7G-01: Returns announcement to active owner view
 */
export async function restoreAnnouncement(id: number): Promise<FormattedAnnouncement> {
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("Announcement not found", 404, { id }, "ANNOUNCEMENT_NOT_FOUND");
  }

  const updated = await prisma.announcement.update({
    where: { id },
    data: {
      isArchived: false,
    },
    include: {
      author: {
        select: { id: true, name: true, email: true, role: true },
      },
    },
  });

  return formatAnnouncement(updated);
}

/**
 * Delete an announcement:
 * DEF-7G-01: Published announcements must never be physically deleted.
 * They are archived instead to preserve audit history and avoid orphaning notifications.
 */
export async function deleteAnnouncement(id: number): Promise<{ id: number; action: "archived" | "deleted" }> {
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("Announcement not found", 404, { id }, "ANNOUNCEMENT_NOT_FOUND");
  }

  // Published announcement: soft-archive to guarantee communication history is preserved
  await prisma.announcement.update({
    where: { id },
    data: { isArchived: true },
  });

  return { id, action: "archived" };
}
