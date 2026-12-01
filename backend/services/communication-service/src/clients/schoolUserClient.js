import { prisma } from "../config/prisma.js";

/** A parent's own child, with the class teacher. null if the child is not linked to this parent. */
export async function getChildForParent(parentKeycloakId, studentId) {
  const rows = await prisma.$queryRaw`
    SELECT
      s.id               AS "studentId",
      su."fullName"      AS "studentName",
      s."schoolId"       AS "schoolId",
      s."classId"        AS "classId",
      c."className"      AS "className",
      tu.id              AS "teacherUserId",
      tu."fullName"      AS "teacherName",
      pu.id              AS "parentUserId",
      pu."fullName"      AS "parentName"
    FROM school_user.students s
    JOIN school_user.users su      ON su.id = s."userId"
    JOIN school_user.parents p     ON p.id = s."parentId"
    JOIN school_user.users pu      ON pu.id = p."userId"
    LEFT JOIN school_user.classes c  ON c.id = s."classId"
    LEFT JOIN school_user.teachers t ON t.id = c."classTeacherId"
    LEFT JOIN school_user.users tu   ON tu.id = t."userId"
    WHERE pu."keycloakId" = ${parentKeycloakId}
      AND s.id = ${studentId}
      AND s."isActive" = true
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** A student in this teacher's class. null if the teacher is not that class's teacher. */
export async function getStudentForTeacher(teacherKeycloakId, studentId) {
  const rows = await prisma.$queryRaw`
    SELECT
      s.id               AS "studentId",
      su."fullName"      AS "studentName",
      s."schoolId"       AS "schoolId",
      s."classId"        AS "classId",
      c."className"      AS "className",
      tu.id              AS "teacherUserId",
      tu."fullName"      AS "teacherName",
      pu.id              AS "parentUserId",
      pu."fullName"      AS "parentName"
    FROM school_user.students s
    JOIN school_user.users su      ON su.id = s."userId"
    JOIN school_user.classes c     ON c.id = s."classId"
    JOIN school_user.teachers t    ON t.id = c."classTeacherId"
    JOIN school_user.users tu      ON tu.id = t."userId"
    LEFT JOIN school_user.parents p ON p.id = s."parentId"
    LEFT JOIN school_user.users pu  ON pu.id = p."userId"
    WHERE tu."keycloakId" = ${teacherKeycloakId}
      AND s.id = ${studentId}
      AND s."isActive" = true
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** The school_user row of the logged-in user (found by Keycloak id). */
export async function getUserByKeycloakId(keycloakId) {
  const rows = await prisma.$queryRaw`
    SELECT id, "fullName", role::text AS role
    FROM school_user.users
    WHERE "keycloakId" = ${keycloakId}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

/** Get an active class assigned to the logged-in teacher. */
export async function getCommunityClassForTeacher(classId, keycloakId) {
  const rows = await prisma.$queryRaw`
    SELECT
      c.id AS "classId",
      c."schoolId" AS "schoolId",
      c."className" AS "className",
      c."gradeLevel" AS "gradeLevel",
      c."academicYear" AS "academicYear",
      tu."fullName" AS "teacherName"
    FROM school_user.classes c
    JOIN school_user.teachers t
      ON t.id = c."classTeacherId"
    JOIN school_user.users tu
      ON tu.id = t."userId"
    WHERE c.id = ${classId}
      AND tu."keycloakId" = ${keycloakId}
      AND c."isActive" = true
      AND t."isActive" = true
      AND tu."isActive" = true
    LIMIT 1
  `;
  return rows[0] ?? null;
}
/** Get an active class if the logged-in parent has an active linked student in it. */
export async function getCommunityClassForParent(classId, keycloakId) {
  const rows = await prisma.$queryRaw`
    SELECT
      c.id AS "classId",
      c."schoolId" AS "schoolId",
      c."className" AS "className",
      c."gradeLevel" AS "gradeLevel",
      c."academicYear" AS "academicYear",
      tu."fullName" AS "teacherName"
    FROM school_user.classes c
    LEFT JOIN school_user.teachers t
      ON t.id = c."classTeacherId"
    LEFT JOIN school_user.users tu
      ON tu.id = t."userId"
    WHERE c.id = ${classId}
      AND c."isActive" = true
      AND EXISTS (
        SELECT 1
        FROM school_user.students s
        JOIN school_user.parents p
          ON p.id = s."parentId"
        JOIN school_user.users pu
          ON pu.id = p."userId"
        WHERE s."classId" = c.id
          AND s."isActive" = true
          AND p."isActive" = true
          AND pu."isActive" = true
          AND pu."keycloakId" = ${keycloakId}
      )
    LIMIT 1
  `;
  return rows[0] ?? null;
}
/** Get active students and their linked active parents in a class. */
export async function getCommunityMembers(classId) {
  return await prisma.$queryRaw`
    SELECT
      pu.id AS "parentUserId",
      pu."fullName" AS "parentName",
      s.id AS "studentId",
      su."fullName" AS "studentName"
    FROM school_user.students s
    JOIN school_user.users su
      ON su.id = s."userId"
    JOIN school_user.parents p
      ON p.id = s."parentId"
    JOIN school_user.users pu
      ON pu.id = p."userId"
    WHERE s."classId" = ${classId}
      AND s."isActive" = true
      AND su."isActive" = true
      AND p."isActive" = true
      AND pu."isActive" = true
    ORDER BY pu."fullName", su."fullName"
  `;
}
