import { getTeacherClasses, getParentContext } from "../clients/schoolUser.client.js";

export async function getUserClassIds(user) {
  // Local testing without Keycloak: use the fake class from .env
  if (process.env.AUTH_DISABLED === "true") {
    return user.classId ? [user.classId] : [];
  }

  if (user.role === "TEACHER") {
    const classes = await getTeacherClasses(user);
    return classes.map((cls) => cls.classId).filter(Boolean);
  }

  if (user.role === "PARENT") {
    const ctx = await getParentContext(user);
    return ctx?.classIds ?? [];
  }

  return [];
}
