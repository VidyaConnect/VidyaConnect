// Read-only announcement reach numbers for the School Admin reports page.
import prisma from "../config/prisma.js";
import { getSchoolIdForUser } from "../clients/schoolContext.client.js";

const MAX_ANNOUNCEMENTS = 8;

export async function getSchoolAnnouncementReach(user, authHeader) {
  const schoolId = user.schoolId || (await getSchoolIdForUser(user, authHeader));
  if (!schoolId) {
    const err = new Error("This account is not linked to a school");
    err.statusCode = 403;
    throw err;
  }

  // Audience = active teachers of the school + active parents of its students
  const [aud] = await prisma.$queryRaw`
    SELECT COUNT(*)::int AS n FROM (
      SELECT u.id FROM school_user.users u
      WHERE u."schoolId" = ${schoolId} AND u."isActive" = true AND u.role IN ('PARENT', 'TEACHER')
      UNION
      SELECT p."userId" FROM school_user.parents p
      JOIN school_user.students s ON s."parentId" = p.id
      JOIN school_user.users pu ON pu.id = p."userId"
      WHERE s."schoolId" = ${schoolId} AND pu."isActive" = true
    ) a
  `;
  const audience = aud?.n ?? 0;

  // Only this school's own announcements (system ones are excluded)
  const announcements = await prisma.announcement.findMany({
    where: { schoolId, type: "SCHOOL", status: "PUBLISHED", isRetracted: false },
    orderBy: { createdAt: "desc" },
    take: MAX_ANNOUNCEMENTS,
    select: { id: true, title: true },
  });

  const viewRows = announcements.length
    ? await prisma.announcementView.groupBy({
        by: ["announcementId"],
        where: {
          announcementId: { in: announcements.map((a) => a.id) },
          role: { in: ["PARENT", "TEACHER"] },
        },
        _count: { _all: true },
      })
    : [];
  const viewsById = new Map(viewRows.map((r) => [r.announcementId, r._count._all]));

  const items = announcements.map((a) => ({
    title: a.title,
    read:
      audience === 0
        ? 0
        : Math.min(100, Math.round(((viewsById.get(a.id) ?? 0) / audience) * 100)),
  }));

  return {
    audience,
    avgRead: items.length
      ? Math.round(items.reduce((sum, i) => sum + i.read, 0) / items.length)
      : null,
    announcements: items,
  };
}
