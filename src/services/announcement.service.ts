import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { Prisma, AnnouncementPriority, NotificationType, UserRole } from "@prisma/client";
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
  status: "ACTIVE" | "EXPIRED";
  isExpired: boolean;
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

  const isExpired = expiresAtStr !== null && expiresAtStr < todayISTStr;

  // Strip any internal metadata marker from content so it is never exposed in API or UI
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
    status: isExpired ? "EXPIRED" : "ACTIVE",
    isExpired,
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
 * Create a new announcement and dispatch notifications to active users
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
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, role: true },
        },
      },
    });

    // Create notifications for all active users
    const activeUsers = await tx.user.findMany({
      where: { isActive: true },
      select: { id: true, role: true },
    });

    for (const u of activeUsers) {
      const actionUrl = u.role === UserRole.OWNER ? "/announcements" : "/member/announcements";

      await tx.notification.create({
        data: {
          userId: u.id,
          title: `Announcement: ${created.title}`,
          message:
            created.content.length > 100
              ? `${created.content.substring(0, 97)}...`
              : created.content,
          type:
            created.priority === AnnouncementPriority.CRITICAL
              ? NotificationType.MAINTENANCE_ALERT
              : NotificationType.GENERAL,
          actionUrl,
        },
      });
    }

    return created;
  });

  return formatAnnouncement(announcement);
}

/**
 * List announcements for owner management with search, filters, pagination, and summary metrics
 */
export async function listAnnouncements(query: ListAnnouncementsQuery) {
  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const today = getTodayDateIST();

  const where: Prisma.AnnouncementWhereInput = {};

  if (query.priority) {
    where.priority = query.priority;
  }

  if (query.status === "ACTIVE") {
    where.OR = [
      { expiresAt: null },
      { expiresAt: { gte: today } },
    ];
  } else if (query.status === "EXPIRED") {
    where.expiresAt = { lt: today };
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

  const [total, records, activeCount, expiredCount, criticalCount] = await Promise.all([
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
        OR: [{ expiresAt: null }, { expiresAt: { gte: today } }],
      },
    }),
    prisma.announcement.count({
      where: {
        expiresAt: { lt: today },
      },
    }),
    prisma.announcement.count({
      where: {
        priority: AnnouncementPriority.CRITICAL,
        OR: [{ expiresAt: null }, { expiresAt: { gte: today } }],
      },
    }),
  ]);

  return {
    records: records.map(formatAnnouncement),
    metrics: {
      total: activeCount + expiredCount,
      activeCount,
      expiredCount,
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
 */
export async function getAnnouncementFeed() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const records = await prisma.announcement.findMany({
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
    data.expiresAt = input.expiresAt
      ? new Date(`${input.expiresAt}T00:00:00.000Z`)
      : null;
    // If owner explicitly sets a new expiration date, clear any stale preserved marker
    if (existing.content.match(ORIGINAL_EXPIRES_REGEX)) {
      data.content = (input.content ?? existing.content).replace(ORIGINAL_EXPIRES_REGEX, "").trim();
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
 * Deactivate or reactivate an announcement by updating expiration date
 * Safely preserves configured future expiration date across deactivate/reactivate cycles.
 */
export async function updateAnnouncementStatus(
  id: number,
  isActive: boolean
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
    // If the announcement currently has a future expiration date, preserve it in content comment metadata
    let newContent = existing.content;
    const existingDateStr = existing.expiresAt
      ? existing.expiresAt.toISOString().split("T")[0]
      : null;

    if (existingDateStr && existingDateStr >= todayISTStr) {
      if (!ORIGINAL_EXPIRES_REGEX.test(newContent)) {
        newContent = `${newContent.trim()}\n<!-- STAYNEST_ORIGINAL_EXPIRES: ${existingDateStr} -->`;
      }
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        content: newContent,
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
    // Check if original expiration date was preserved in metadata
    const match = existing.content.match(ORIGINAL_EXPIRES_REGEX);
    let newExpiresAt: Date | null = null;
    let newContent = existing.content;

    if (match) {
      const origDateStr = match[1];
      newContent = existing.content.replace(ORIGINAL_EXPIRES_REGEX, "").trim();

      // If the preserved date is still today or in the future, restore it!
      if (origDateStr >= todayISTStr) {
        newExpiresAt = new Date(`${origDateStr}T00:00:00.000Z`);
      } else {
        newExpiresAt = null;
      }
    } else {
      newExpiresAt = null;
    }

    const updated = await prisma.announcement.update({
      where: { id },
      data: {
        content: newContent,
        expiresAt: newExpiresAt,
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
 * Delete an announcement
 */
export async function deleteAnnouncement(id: number): Promise<void> {
  const existing = await prisma.announcement.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("Announcement not found", 404, { id }, "ANNOUNCEMENT_NOT_FOUND");
  }

  await prisma.announcement.delete({
    where: { id },
  });
}
