import prismaPkg from "../generated/prisma/index.js";

const { PrismaClient, NotificationType } = prismaPkg;

const prisma = new PrismaClient();

export const notificationTypes = Object.values(NotificationType);

const whereForUser = (userId, unreadOnly = false) => ({
  recipientUserId: userId,
  ...(unreadOnly ? { isRead: false } : {}),
});

export const findManyByUser = ({ userId, unreadOnly, skip, take }) =>
  prisma.notification.findMany({
    where: whereForUser(userId, unreadOnly),
    orderBy: { createdAt: "desc" },
    skip,
    take,
  });

export const countByUser = ({ userId, unreadOnly }) =>
  prisma.notification.count({ where: whereForUser(userId, unreadOnly) });

export const countUnreadByUser = (userId) =>
  prisma.notification.count({ where: whereForUser(userId, true) });

// Every lookup includes recipientUserId, so a user can never reach another user's rows.
export const findByIdForUser = (id, userId) =>
  prisma.notification.findFirst({ where: { id, recipientUserId: userId } });

export const markAsRead = (id, userId) =>
  prisma.notification.updateMany({
    where: { id, recipientUserId: userId, isRead: false },
    data: { isRead: true, readAt: new Date() },
  });

export const markAllAsRead = (userId) =>
  prisma.notification.updateMany({
    where: whereForUser(userId, true),
    data: { isRead: true, readAt: new Date() },
  });

export const deleteByIdForUser = (id, userId) =>
  prisma.notification.deleteMany({ where: { id, recipientUserId: userId } });

// skipDuplicates + unique dedupeKey = a retried event does not create duplicates
export const createMany = (data) =>
  prisma.notification.createMany({ data, skipDuplicates: true });