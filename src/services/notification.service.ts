import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/appError.js";
import { ListNotificationsParams } from "../validators/notification.validators.js";

/**
 * List notifications for the authenticated user
 */
export async function listUserNotifications(
  userId: number,
  params: ListNotificationsParams
) {
  const where: any = { userId };

  if (params.isRead !== undefined) {
    where.isRead = params.isRead;
  }

  const page = params.page || 1;
  const limit = params.limit || 20;
  const skip = (page - 1) * limit;

  const [total, unreadCount, notifications] = await Promise.all([
    prisma.notification.count({ where }),
    prisma.notification.count({ where: { userId, isRead: false } }),
    prisma.notification.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return {
    records: notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.isRead,
      actionUrl: n.actionUrl,
      createdAt: n.createdAt.toISOString(),
    })),
    unreadCount,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

/**
 * Mark a single notification as read
 */
export async function markNotificationAsRead(notificationId: number, userId: number) {
  const notification = await prisma.notification.findUnique({
    where: { id: notificationId },
  });

  if (!notification || notification.userId !== userId) {
    throw new AppError("Notification not found", 404, { notificationId }, "NOTIFICATION_NOT_FOUND");
  }

  const updated = await prisma.notification.update({
    where: { id: notificationId },
    data: { isRead: true },
  });

  return {
    id: updated.id,
    isRead: updated.isRead,
  };
}

/**
 * Mark all notifications as read for current user
 */
export async function markAllNotificationsAsRead(userId: number) {
  const result = await prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });

  return {
    markedCount: result.count,
  };
}
