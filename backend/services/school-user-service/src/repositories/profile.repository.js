import prisma from "../config/prisma.js";

const profileInclude = {
  school: true,

  parent: {
    include: {
      students: {
        where: {
          student: {
            is: {
              isActive: true,
            },
          },
        },
        include: {
          student: {
            include: {
              user: true,
              class: true,
            },
          },
        },
      },

      linkRequests: {
        where: {
          status: "APPROVED",
        },
        select: {
          studentId: true,
          relationship: true,
        },
      },
    },
  },

  teacher: {
    include: {
      classTeacherOf: {
        include: {
          _count: {
            select: {
              students: true,
            },
          },
        },
      },
    },
  },
};

// Preserve the student structure expected by the existing profile mapper.
function normalizeProfileUser(user) {
  if (!user?.parent) return user;

  return {
    ...user,
    parent: {
      ...user.parent,
      students: user.parent.students.map((link) => ({
        ...link.student,
        relationship: link.relationship,
        isPrimary: link.isPrimary,
      })),
    },
  };
}

export const findProfileUserByKeycloakId = async (keycloakId) => {
  const user = await prisma.user.findUnique({
    where: { keycloakId },
    include: profileInclude,
  });

  return normalizeProfileUser(user);
};

export const updateUserProfile = async (keycloakId, data) => {
  const user = await prisma.user.update({
    where: { keycloakId },
    data,
    include: profileInclude,
  });

  return normalizeProfileUser(user);
};

export const countSchools = () => prisma.school.count();

export const findUserByEmail = (email) =>
  prisma.user.findUnique({
    where: { email },
  });