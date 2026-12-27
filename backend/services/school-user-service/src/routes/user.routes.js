import express from "express";
import { auth, rbac } from "@vidyaconnect/shared";
import {
  getMe,
  getMyClass,
  getMyChildrenClasses,
} from "../controllers/user.controller.js";
import {
  findClassesByTeacherKeycloakId,
  findClassWithStudentsForTeacher,
} from "../repositories/user.repository.js";

const router = express.Router();

router.get("/me", auth, getMe);
router.get("/me/class", auth, rbac(["TEACHER"]), getMyClass);
router.get("/me/children-classes", auth, rbac(["PARENT"]), getMyChildrenClasses);
router.get("/me/classes", auth, rbac(["TEACHER"]), async (req, res, next) => {
  try {
    const rows = await findClassesByTeacherKeycloakId(req.user.userId);
    res.json({
      data: rows.map((c) => ({
        classId: c.id,
        schoolId: c.schoolId,
        className: c.className.startsWith("Grade") ? c.className : `Grade ${c.gradeLevel} - ${c.className}`,
        subjects: c.teaching.map((item) => item.subject),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.get("/me/classes/:classId/students", auth, rbac(["TEACHER"]), async (req, res, next) => {
  try {
    const klass = await findClassWithStudentsForTeacher(req.params.classId, req.user.userId);
    if (!klass) {
      return res.status(404).json({ success: false, message: "Class is not assigned to this teacher" });
    }
    res.json({
      data: klass.students.map((student) => ({
        studentId: student.id,
        studentName: student.user.fullName,
        rollNumber: student.admissionNumber,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;