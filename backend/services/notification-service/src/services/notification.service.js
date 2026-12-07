import * as repo from "../repositories/notification.repository.js";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const MAX_BATCH = 500;
const EVENT_TYPE_RE = /^[A-Z][A-Z0-9_]*$/;

// shared/middleware/errorHandler.js reads err.status
function httpError(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Only these fields are ever sent to clients.
function toDto(n) {
  return {
    id: n.id,
    type: n.type,
    eventType: n.eventType,
    title: n.title,
    message: n.message,
    entityType: n.entityType,
    entityId: n.entityId,
    schoolId: n.schoolId,
    metadata: n.metadata,
    isRead: n.isRead,
    readAt: n.readAt,
    createdAt: n.createdAt,
  };
}

function parsePagination(query) {
  let page = parseInt(query.page, 10);
  let limit = parseInt(query.limit, 10);
  if (!Number.isInteger(page) || page < 1) page = 1;
  if (!Number.isInteger(limit) || limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;
  return { page, limit, skip: (page - 1) * limit };
}

export async function listForUser(userId, query = {}) {
  const unreadOnly = query.unread === "true";
  const { page, limit, skip } = parsePagination(query);

  const [rows, total] = await Promise.all([
    repo.findManyByUser({ userId, unreadOnly, skip, take: limit }),
    repo.countByUser({ userId, unreadOnly }),
  ]);

  return {
    items: rows.map(toDto),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getUnreadCount(userId) {
  return { unreadCount: await repo.countUnreadByUser(userId) };
}

export async function getById(id, userId) {
  const notification = await repo.findByIdForUser(id, userId);
  if (!notification) throw httpError("Notification not found", 404);
  return toDto(notification);
}

export async function markAsRead(id, userId) {
  const existing = await repo.findByIdForUser(id, userId);
  if (!existing) throw httpError("Notification not found", 404);

  if (!existing.isRead) {
    await repo.markAsRead(id, userId);
  }
  return toDto(await repo.findByIdForUser(id, userId));
}

export async function markAllAsRead(userId) {
  const result = await repo.markAllAsRead(userId);
  return { updatedCount: result.count };
}

export async function remove(id, userId) {
  const result = await repo.deleteByIdForUser(id, userId);
  if (result.count === 0) throw httpError("Notification not found", 404);
}

const isText = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const isOptional = (v, max) =>
  v === undefined || v === null || (typeof v === "string" && v.length <= max);

// Validates events sent by other services and keeps ONLY the allowed fields,
// so a caller can never set isRead, readAt, id, etc.
function cleanEvents(body) {
  const list = body?.notifications;
  if (!Array.isArray(list) || list.length === 0) {
    throw httpError('Body must contain a non-empty "notifications" array', 400);
  }
  if (list.length > MAX_BATCH) {
    throw httpError(`A maximum of ${MAX_BATCH} notifications is allowed per request`, 400);
  }

  const problems = [];
  const cleaned = list.map((n, i) => {
    const p = [];
    if (!n || typeof n !== "object") {
      problems.push(`notifications[${i}]: must be an object`);
      return null;
    }
    if (!isText(n.recipientUserId, 100)) p.push("recipientUserId is required");
    if (!repo.notificationTypes.includes(n.type)) {
      p.push(`type must be one of: ${repo.notificationTypes.join(", ")}`);
    }
    if (!isText(n.eventType, 100) || !EVENT_TYPE_RE.test(n.eventType)) {
      p.push("eventType must be UPPER_SNAKE_CASE");
    }
    if (!isText(n.title, 200)) p.push("title is required (max 200 chars)");
    if (!isText(n.message, 2000)) p.push("message is required (max 2000 chars)");
    if (!isText(n.sourceService, 50)) p.push("sourceService is required (max 50 chars)");
    for (const f of ["schoolId", "entityType", "entityId", "dedupeKey"]) {
      if (!isOptional(n[f], 200)) p.push(`${f} must be a string (max 200 chars)`);
    }
    if (n.metadata != null && (typeof n.metadata !== "object" || Array.isArray(n.metadata))) {
      p.push("metadata must be an object");
    }
    if (p.length) {
      problems.push(`notifications[${i}]: ${p.join("; ")}`);
      return null;
    }

    return {
      recipientUserId: n.recipientUserId,
      schoolId: n.schoolId || null,
      type: n.type,
      eventType: n.eventType,
      title: n.title.trim(),
      message: n.message.trim(),
      entityType: n.entityType || null,
      entityId: n.entityId || null,
      metadata: n.metadata ?? undefined,
      sourceService: n.sourceService,
      dedupeKey: n.dedupeKey || null,
    };
  });

  if (problems.length) {
    throw httpError(`Validation failed - ${problems.slice(0, 5).join(" | ")}`, 400);
  }
  return cleaned;
}

// Called by other backend services through POST /api/notifications/events
export async function receiveEvents(body) {
  const items = cleanEvents(body);
  const result = await repo.createMany(items);
  return { received: items.length, created: result.count };
}