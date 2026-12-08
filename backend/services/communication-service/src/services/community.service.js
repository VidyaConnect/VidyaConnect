import { prisma } from "../config/prisma.js";
import {
  getCommunityClassForTeacher,
  getCommunityClassForParent,
  getCommunityMembers,
  getUserByKeycloakId,
} from "../clients/schoolUserClient.js";
import { httpError } from "../utils/httpError.js";
function normalizeRole(role) {
  return String(role || "").toUpperCase();
}
async function getAuthorizedClass(user, classId) {
  const role = normalizeRole(user.role);
  let classInfo = null;
  if (role === "TEACHER") {
    classInfo = await getCommunityClassForTeacher(classId, user.userId);
  } else if (role === "PARENT") {
    classInfo = await getCommunityClassForParent(classId, user.userId);
  } else {
    throw httpError(403, "You are not allowed to access this community");
  }
  if (!classInfo) {
    throw httpError(403, "You do not have access to this class community");
  }
  return classInfo;
}
async function getParentRecipientSummary(classId) {
  const members = await getCommunityMembers(classId);
  const parentIds = new Set();
  const studentIds = new Set();
  for (const member of members) {
    parentIds.add(member.parentUserId);
    studentIds.add(member.studentId);
  }
  return {
    members,
    recipientCount: parentIds.size,
    studentCount: studentIds.size,
  };
}
/** Get class information for an authorized teacher or parent. */
export async function getCommunityClass(user, classId) {
  const classInfo = await getAuthorizedClass(user, classId);
  const summary = await getParentRecipientSummary(classId);
  return {
    classId: classInfo.classId,
    schoolId: classInfo.schoolId,
    name: classInfo.className,
    gradeLevel: classInfo.gradeLevel,
    academicYear: classInfo.academicYear,
    teacherName: classInfo.teacherName,
    memberCount: summary.recipientCount,
    studentCount: summary.studentCount,
  };
}
/** Get active linked parents and their active students in a class. */
export async function listCommunityMembers(user, classId) {
  await getAuthorizedClass(user, classId);
  const members = await getCommunityMembers(classId);
  return members.map((member) => ({
    id: member.studentId,
    parentId: member.parentUserId,
    parentName: member.parentName,
    studentName: member.studentName,
  }));
}
/** List messages. Read statistics are returned only to teachers. */
export async function listCommunityMessages(user, classId) {
  const classInfo = await getAuthorizedClass(user, classId);
  const me = await getUserByKeycloakId(user.userId);
  if (!me) {
    throw httpError(403, "Your user account could not be found");
  }
  const isTeacher = normalizeRole(user.role) === "TEACHER";
  const messages = await prisma.classCommunityMessage.findMany({
    where: {
      classId: classInfo.classId,
      schoolId: classInfo.schoolId,
    },
    orderBy: {
      createdAt: "asc",
    },
  });
  if (!isTeacher) {
    return messages.map((message) => ({
      ...message,
      isMine: message.senderUserId === me.id,
      recipientCount: undefined,
      readCount: undefined,
      unreadCount: undefined,
    }));
  }
  const { recipientCount } = await getParentRecipientSummary(classId);
  return Promise.all(
    messages.map(async (message) => {
      const readCount = await prisma.classCommunityRead.count({
        where: { messageId: message.id },
      });
      return {
        ...message,
        isMine: message.senderUserId === me.id,
        recipientCount,
        readCount,
        unreadCount: Math.max(0, recipientCount - readCount),
      };
    })
  );
}
/** Publish a new class community message. */
export async function sendCommunityMessage(user, classId, body) {
  const classInfo = await getAuthorizedClass(user, classId);
  const text = typeof body === "string" ? body.trim() : "";
  if (!text) {
    throw httpError(400, "Message cannot be empty");
  }
  if (text.length > 10000) {
    throw httpError(400, "Message cannot exceed 10,000 characters");
  }
  const sender = await getUserByKeycloakId(user.userId);
  if (!sender) {
    throw httpError(403, "Your user account could not be found");
  }
  const role = normalizeRole(user.role);
  return prisma.classCommunityMessage.create({
    data: {
      schoolId: classInfo.schoolId,
      classId: classInfo.classId,
      senderUserId: sender.id,
      senderName: sender.fullName,
      senderRole: role,
      body: text,
    },
  });
}
/** Record that an authorized parent has read a particular message. */
export async function markCommunityMessageRead(user, classId, messageId) {
  if (normalizeRole(user.role) !== "PARENT") {
    throw httpError(403, "Only parents can mark community messages as read");
  }
  const classInfo = await getAuthorizedClass(user, classId);
  const parent = await getUserByKeycloakId(user.userId);
  if (!parent) {
    throw httpError(403, "Your user account could not be found");
  }
  const message = await prisma.classCommunityMessage.findFirst({
    where: {
      id: messageId,
      classId: classInfo.classId,
      schoolId: classInfo.schoolId,
    },
    select: {
      id: true,
      senderUserId: true,
    },
  });
  if (!message) {
    throw httpError(404, "Community message not found");
  }
  if (message.senderUserId === parent.id) {
    return { markedRead: false, reason: "own_message" };
  }
  await prisma.classCommunityRead.upsert({
    where: {
      messageId_parentUserId: {
        messageId,
        parentUserId: parent.id,
      },
    },
    create: {
      messageId,
      parentUserId: parent.id,
    },
    update: {},
  });
  return { markedRead: true };
}

/** Mark all messages from other community members as read for a parent. */
export async function markCommunityRead(user, classId) {
  if (normalizeRole(user.role) !== "PARENT") {
    throw httpError(403, "Only parents can mark community messages as read");
  }
  const classInfo = await getAuthorizedClass(user, classId);
  const parent = await getUserByKeycloakId(user.userId);
  if (!parent) {
    throw httpError(403, "Your user account could not be found");
  }

  const unreadMessages = await prisma.classCommunityMessage.findMany({
    where: {
      classId: classInfo.classId,
      schoolId: classInfo.schoolId,
      senderUserId: { not: parent.id },
      reads: { none: { parentUserId: parent.id } }
    },
    select: { id: true }
  });
  if (unreadMessages.length > 0) {
    await prisma.classCommunityRead.createMany({
      data: unreadMessages.map(({ id }) => ({
        messageId: id,
        parentUserId: parent.id
      })),
      skipDuplicates: true
    });
  }
  return { classId: classInfo.classId, markedRead: unreadMessages.length };
}

/** Return the number of unread community messages for a parent. */
export async function getCommunityUnreadCount(user, classId) {
  if (normalizeRole(user.role) !== "PARENT") {
    throw httpError(403, "Only parents can view community unread counts");
  }
  const classInfo = await getAuthorizedClass(user, classId);
  const parent = await getUserByKeycloakId(user.userId);
  if (!parent) {
    throw httpError(403, "Your user account could not be found");
  }
  const unreadCount = await prisma.classCommunityMessage.count({
    where: {
      classId: classInfo.classId,
      schoolId: classInfo.schoolId,
      senderUserId: { not: parent.id },
      reads: { none: { parentUserId: parent.id } }
    }
  });
  return { classId: classInfo.classId, unreadCount };
}

/** Get the parent names and linked student names for a message. Teacher only. */
export async function getCommunityMessageReaders(user, classId, messageId) {
  if (normalizeRole(user.role) !== "TEACHER") {
    throw httpError(403, "Only teachers can view message read details");
  }
  const classInfo = await getAuthorizedClass(user, classId);
  const message = await prisma.classCommunityMessage.findFirst({
    where: {
      id: messageId,
      classId: classInfo.classId,
      schoolId: classInfo.schoolId,
    },
    select: { id: true },
  });
  if (!message) {
    throw httpError(404, "Community message not found");
  }
  return prisma.$queryRaw`
    SELECT
      pu.id AS "parentUserId",
      pu."fullName" AS "parentName",
      COALESCE(
        ARRAY_AGG(DISTINCT su."fullName")
          FILTER (WHERE su.id IS NOT NULL),
        ARRAY[]::text[]
      ) AS "studentNames",
      r."readAt" AS "readAt"
    FROM communication.class_community_reads r
    JOIN communication.class_community_messages m
      ON m.id = r."messageId"
    JOIN school_user.parents p
      ON p."userId" = r."parentUserId"
    JOIN school_user.users pu
      ON pu.id = p."userId"
    LEFT JOIN school_user.students s
      ON s."parentId" = p.id
      AND s."classId" = m."classId"
      AND s."isActive" = true
    LEFT JOIN school_user.users su
      ON su.id = s."userId"
      AND su."isActive" = true
    WHERE m.id = ${messageId}
      AND m."classId" = ${classInfo.classId}
      AND p."isActive" = true
      AND pu."isActive" = true
    GROUP BY pu.id, pu."fullName", r."readAt"
    ORDER BY pu."fullName"
  `;
}
