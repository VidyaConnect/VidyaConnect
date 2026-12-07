import prisma from "../config/prisma.js";

const NOTIFICATION_URL =
  process.env.NOTIFICATION_SERVICE_URL || "http://notification-service:3007";
const SERVICE_KEY = process.env.INTERNAL_SERVICE_KEY;

// Sends events to the notification service.
// It never throws: a notification problem must not break the main action.
async function sendEvents(notifications) {
  if (!SERVICE_KEY || notifications.length === 0) return;

  try {
    const res = await fetch(`${NOTIFICATION_URL}/api/notifications/events`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-service-key": SERVICE_KEY,
      },
      body: JSON.stringify({
        notifications: notifications.map((n) => ({
          sourceService: "school-user-service",
          ...n,
        })),
      }),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      console.error("Notification service rejected the event:", res.status);
    }
  } catch (e) {
    console.error("Could not send notification:", e.message);
  }
}

// Receiver = the student's class teacher.
// If there is no class teacher, the school admins of that school get it.
export async function notifyLinkRequestCreated({ requestId, schoolId, studentId }) {
  try {
    let recipients = [];

    if (studentId) {
      const student = await prisma.student.findUnique({
        where: { id: studentId },
        select: {
          class: {
            select: {
              classTeacher: {
                select: { user: { select: { keycloakId: true, isActive: true } } },
              },
            },
          },
        },
      });

      const teacherUser = student?.class?.classTeacher?.user;
      if (teacherUser?.isActive) recipients = [teacherUser.keycloakId];
    }

    if (recipients.length === 0 && schoolId) {
      const admins = await prisma.user.findMany({
        where: { schoolId, role: "SCHOOL_ADMIN", isActive: true },
        select: { keycloakId: true },
      });
      recipients = admins.map((a) => a.keycloakId);
    }

    await sendEvents(
      recipients.map((keycloakId) => ({
        recipientUserId: keycloakId,
        schoolId: schoolId ?? null,
        type: "LINK_REQUEST",
        eventType: "LINK_REQUEST_SUBMITTED",
        title: "New child link request",
        message: "A parent has asked to link a child. Please review the request.",
        entityType: "link_request",
        entityId: requestId,
        dedupeKey: `LINK_REQUEST_SUBMITTED:${requestId}:${keycloakId}`,
      }))
    );
  } catch (e) {
    console.error("Link request notification failed:", e.message);
  }
}