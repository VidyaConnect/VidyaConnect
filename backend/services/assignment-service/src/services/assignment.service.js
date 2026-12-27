import { getTeacherClasses } from "../clients/schoolUser.client.js";
import * as repository from "../repositories/assignment.repository.js";

const httpError = (message, status) => Object.assign(new Error(message), { status });
const MAX_ATTACHMENTS = 10;
const hasOwn = (value, key) => Object.prototype.hasOwnProperty.call(value, key);

async function getAssignedClasses(req) {
  const classes = await getTeacherClasses(req.user, req.headers.authorization);
  if (!classes.length || classes.some((klass) => !klass.classId || !klass.schoolId)) {
    throw httpError("Teacher has no assigned classes", 403);
  }
  return classes;
}

async function getAssignedClass(req, requestedClassId) {
  const classes = await getAssignedClasses(req);
  const classId = requestedClassId || (classes.length === 1 ? classes[0].classId : null);
  if (!classId) throw httpError("Choose one of your assigned classes", 400);
  const klass = classes.find((item) => item.classId === classId);
  if (!klass) throw httpError("Class is not assigned to this teacher", 403);
  return klass;
}

function assertTeachesSubject(klass, subject) {
  if (!klass.subjects.includes(subject.trim())) {
    throw httpError(`You are not assigned to teach ${subject.trim()} in ${klass.className}`, 403);
  }
}

function validateAssignmentInput(input, { partial = false } = {}) {
  const fields = ["title", "description", "subject"];
  for (const field of fields) {
    if (!partial || hasOwn(input, field)) {
      if (typeof input[field] !== "string" || !input[field].trim()) {
        throw httpError(`${field[0].toUpperCase()}${field.slice(1)} is required`, 400);
      }
    }
  }

  for (const field of ["publishAt", "dueAt"]) {
    if (partial && !hasOwn(input, field)) continue;
    if (typeof input[field] !== "string" || Number.isNaN(new Date(input[field]).getTime())) {
      throw httpError(`${field === "dueAt" ? "Deadline" : "Publication date"} must be valid`, 400);
    }
  }

  const publishAt = hasOwn(input, "publishAt") ? new Date(input.publishAt) : null;
  const dueAt = hasOwn(input, "dueAt") ? new Date(input.dueAt) : null;
  if (publishAt && dueAt && dueAt <= publishAt) {
    throw httpError("The deadline must be after the publication date", 400);
  }

  if (hasOwn(input, "attachments")) {
    if (!Array.isArray(input.attachments) || input.attachments.length > MAX_ATTACHMENTS) {
      throw httpError(`Attachments must be an array of up to ${MAX_ATTACHMENTS} files`, 400);
    }
    const ids = new Set();
    for (const file of input.attachments) {
      if (!file || typeof file.fileId !== "string" || !file.fileId.trim() || typeof file.fileName !== "string" || !file.fileName.trim()) {
        throw httpError("Each attachment requires a file ID and file name", 400);
      }
      if (ids.has(file.fileId)) throw httpError("Duplicate attachments are not allowed", 400);
      ids.add(file.fileId);
    }
  }
}

async function loadClassRoster(req, klass) {
  const base = process.env.SCHOOL_USER_SERVICE_URL || "http://school-user-service:3001";
  let response;
  try {
    response = await fetch(`${base}/api/users/me/classes/${encodeURIComponent(klass.classId)}/students`, {
      headers: req.headers.authorization ? { Authorization: req.headers.authorization } : {},
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw httpError("Student list service is unavailable; assignment was not saved", 503);
  }
  if (!response.ok) throw httpError("Could not load the class student list; assignment was not saved", 502);

  const { data: students } = await response.json();
  if (!Array.isArray(students)) throw httpError("Student list response is invalid; assignment was not saved", 502);
  if (!students.length) {
    throw httpError("This class has no students yet. Ask your school administrator to add students first.", 409);
  }

  return students.map(({ studentId, studentName, rollNumber }) => ({
    schoolId: klass.schoolId,
    studentId,
    studentName,
    rollNumber: rollNumber || null,
    status: "PENDING",
  }));
}

export async function listAssignments(req) {
  return repository.listAssignments(req.user.userId);
}

export async function listParentAssignments(req) {
  const base = process.env.SCHOOL_USER_SERVICE_URL || "http://school-user-service:3001";
  let response;
  try {
    response = await fetch(`${base}/api/users/me/children-classes`, {
      headers: req.headers.authorization ? { Authorization: req.headers.authorization } : {},
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw httpError("Could not reach the child profile service", 503);
  }
  if (!response.ok) throw httpError("Could not load children linked to this parent", 502);
  const payload = await response.json();
  const context = payload?.data ?? payload;
  const children = Array.isArray(context?.children) ? context.children : [];
  const linkedChildren = children.filter((child) => child.id && child.classId && child.admissionNumber);
  if (!context?.schoolId || !linkedChildren.length) return [];

  const assignments = await repository.listParentAssignments(context.schoolId, linkedChildren);
  return assignments.map((assignment) => ({
    ...assignment,
    studentStatuses: assignment.studentStatuses.flatMap((status) => {
      const child = linkedChildren.find((candidate) => candidate.classId === assignment.classId && candidate.admissionNumber === status.rollNumber);
      return child ? [{ ...status, studentId: child.id, child: { ...child, name: status.studentName } }] : [];
    }),
  }));
}

export async function listSchoolAssignments(req) {
  const base = process.env.SCHOOL_USER_SERVICE_URL || "http://school-user-service:3001";
  let response;
  try {
    response = await fetch(`${base}/api/users/me`, {
      headers: req.headers.authorization ? { Authorization: req.headers.authorization } : {},
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw httpError("Could not reach your school profile", 503);
  }
  if (!response.ok) throw httpError("Could not load your school profile", 502);
  const payload = await response.json();
  const profile = payload?.data ?? payload;
  const schoolId = profile?.schoolId ?? profile?.school?.id ?? req.user.schoolId;
  if (!schoolId) throw httpError("Your account is not linked to a school", 403);
  return repository.listSchoolAssignments(schoolId);
}

export async function getAssignment(req) {
  const assignment = await repository.findTeacherAssignment(req.user.userId, req.params.assignmentId);
  if (!assignment) throw httpError("Assignment not found", 404);
  return assignment;
}

export async function createAssignment(req) {
  const klass = await getAssignedClass(req, req.body.classId);
  validateAssignmentInput(req.body);
  assertTeachesSubject(klass, req.body.subject);
  const { title, description, subject, dueAt, publishAt, attachments = [] } = req.body;
  const studentStatuses = await loadClassRoster(req, klass);

  return repository.createAssignment({
    schoolId: klass.schoolId,
    classId: klass.classId,
    className: klass.className,
    teacherId: req.user.userId,
    teacherName: req.user.fullName || "Teacher",
    title: title.trim(),
    description: description.trim(),
    subject: subject.trim(),
    dueAt: new Date(dueAt),
    publishAt: new Date(publishAt),
    publishedAt: null,
    status: "DRAFT",
    attachments: attachments.map(({ fileId, fileName }) => ({ fileId: fileId.trim(), fileName: fileName.trim() })),
    studentStatuses,
  });
}

export async function updateAssignment(req) {
  const assignment = await getAssignment(req);
  if (assignment.status !== "DRAFT") throw httpError("Only draft assignments can be edited", 409);
  validateAssignmentInput(req.body, { partial: true });
  if (hasOwn(req.body, "subject")) {
    assertTeachesSubject(await getAssignedClass(req, assignment.classId), req.body.subject);
  }

  const data = {};
  for (const field of ["title", "description", "subject"]) {
    if (hasOwn(req.body, field)) data[field] = req.body[field].trim();
  }
  for (const field of ["publishAt", "dueAt"]) {
    if (hasOwn(req.body, field)) data[field] = new Date(req.body[field]);
  }
  if (hasOwn(req.body, "attachments")) {
    data.attachments = req.body.attachments.map(({ fileId, fileName }) => ({ fileId: fileId.trim(), fileName: fileName.trim() }));
  }
  if (!Object.keys(data).length) throw httpError("Provide at least one assignment field to update", 400);
  if (data.dueAt && data.publishAt && data.dueAt <= data.publishAt) throw httpError("The deadline must be after the publication date", 400);

  const updated = await repository.updateDraft(assignment.schoolId, assignment.id, data);
  if (!updated) throw httpError("Draft assignment no longer exists", 404);
  return repository.findAssignment(assignment.schoolId, assignment.id);
}

export async function deleteAssignment(req) {
  const assignment = await getAssignment(req);
  if (assignment.status !== "DRAFT") throw httpError("Only draft assignments can be deleted", 409);
  const deleted = await repository.deleteDraft(assignment.schoolId, assignment.id);
  if (!deleted.count) throw httpError("Draft assignment no longer exists", 404);
  return { id: assignment.id, deleted: true };
}

export async function publishAssignment(req) {
  const assignment = await getAssignment(req);
  if (assignment.status === "PUBLISHED") throw httpError("Assignment is already published", 409);
  if (assignment.dueAt <= new Date()) throw httpError("The deadline must be in the future", 400);
  // A future date schedules it: every read only shows assignments whose publishedAt has passed.
  const now = new Date();
  const publishedAt = assignment.publishAt > now ? assignment.publishAt : now;
  const result = await repository.updateAssignment(assignment.schoolId, assignment.id, {
    status: "PUBLISHED",
    publishedAt,
  });
  if (!result.count) throw httpError("Assignment not found", 404);
  return repository.findAssignment(assignment.schoolId, assignment.id);
}

export async function updateStudentStatus(req, studentId) {
  const assignment = await getAssignment(req);
  if (assignment.status !== "PUBLISHED" || !assignment.publishedAt || assignment.publishedAt > new Date()) {
    throw httpError("Assignment is not available for progress updates yet", 409);
  }
  const { status, marks, feedback } = req.body;
  if (!["PENDING", "COMPLETED", "MISSING"].includes(status)) throw httpError("Status must be PENDING, COMPLETED or MISSING", 400);
  if (marks != null && (!Number.isFinite(marks) || marks < 0 || marks > 100)) throw httpError("Marks must be between zero and 100", 400);
  if (feedback != null && typeof feedback !== "string") throw httpError("Feedback must be text", 400);
  if (marks != null && status !== "COMPLETED") throw httpError("Marks can only be recorded for completed work", 400);

  const result = await repository.updateStudentStatus(assignment.schoolId, assignment.id, studentId, {
    status,
    marks: status === "COMPLETED" ? marks ?? null : null,
    feedback: status === "COMPLETED" && typeof feedback === "string" ? feedback.trim() || null : null,
    markedAt: status === "PENDING" ? null : new Date(),
  });
  if (!result.count) throw httpError("Student is not on the assignment class roster", 404);
  return repository.findAssignment(assignment.schoolId, assignment.id);
}
