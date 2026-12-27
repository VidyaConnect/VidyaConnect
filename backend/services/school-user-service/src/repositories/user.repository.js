import prisma from "../config/prisma.js";

export const findUserByKeycloakId = async (keycloakId, schoolId = undefined) => {
  return prisma.user.findFirst({
    where: {
      keycloakId,
      ...(schoolId && { schoolId }),
    },
    include: {
      school: true,
      student: true,
      teacher: true,
      parent: true,
    },
  });
};

export const findClassByTeacherId = async (teacherId) => {
  return prisma.class.findUnique({ where: { classTeacherId: teacherId } });
};

export const findUserByEmail = async (email) => {
  return prisma.user.findUnique({ where: { email } });
};

export const createParentUser = async ({ keycloakId, fullName, email, phone }) => {
  // Nested create: the User and the Parent row are saved together in one transaction
  return prisma.user.create({
    data: {
      keycloakId,
      fullName,
      email,
      phone,
      role: 'PARENT', // always set on the server, never taken from the request
      parent: { create: {} },
    },
  });
};

export const createSchoolAdminUser = async ({ keycloakId, fullName, email, phone }) => {
  return prisma.user.create({
    data: {
      keycloakId,
      fullName,
      email,
      phone,
      role: 'SCHOOL_ADMIN', // always set on the server, never taken from the request
    },
  });
};

export async function findClassesByTeacherKeycloakId(keycloakId) {
  const teachesHere = { teacher: { user: { keycloakId } } };
  return prisma.class.findMany({
    where: { isActive: true, teaching: { some: teachesHere } },
    include: {
      teaching: { where: teachesHere, select: { subject: true }, orderBy: { subject: "asc" } },
    },
    orderBy: [{ gradeLevel: "asc" }, { className: "asc" }],
  });
}

export async function findClassWithStudentsForTeacher(classId, keycloakId) {
  return prisma.class.findFirst({
    where: { id: classId, isActive: true, teaching: { some: { teacher: { user: { keycloakId } } } } },
    include: {
      students: {
        where: { isActive: true },
        include: { user: { select: { fullName: true } } },
        orderBy: { user: { fullName: "asc" } },
      },
    },
  });
}