-- CreateTable
CREATE TABLE "student_parents" (
    "studentId" TEXT NOT NULL,
    "parentId" TEXT NOT NULL,
    "relationship" "Relationship" NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "student_parents_pkey" PRIMARY KEY ("studentId","parentId")
);

-- CreateIndex
CREATE INDEX "student_parents_parentId_idx" ON "student_parents"("parentId");

-- AddForeignKey
ALTER TABLE "student_parents" ADD CONSTRAINT "student_parents_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "students"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "student_parents" ADD CONSTRAINT "student_parents_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "parents"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Copy the old parent links before the old column is dropped.
-- The relationship comes from the approved link request; if there is none, GUARDIAN.
INSERT INTO "student_parents" ("studentId", "parentId", "relationship", "isPrimary", "createdAt", "updatedAt")
SELECT
    s."id",
    s."parentId",
    COALESCE(
        (SELECT lr."relationship"
           FROM "link_requests" lr
          WHERE lr."studentId" = s."id"
            AND lr."parentId" = s."parentId"
            AND lr."status" = 'APPROVED'
          ORDER BY lr."updatedAt" DESC
          LIMIT 1),
        'GUARDIAN'::"Relationship"
    ),
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM "students" s
WHERE s."parentId" IS NOT NULL
ON CONFLICT DO NOTHING;

-- Keep the parent's school on the user before parents.schoolId is dropped.
UPDATE "users" u
   SET "schoolId" = p."schoolId"
  FROM "parents" p
 WHERE p."userId" = u."id"
   AND u."schoolId" IS NULL
   AND p."schoolId" IS NOT NULL;

-- DropForeignKey
ALTER TABLE "parents" DROP CONSTRAINT "parents_schoolId_fkey";

-- DropForeignKey
ALTER TABLE "students" DROP CONSTRAINT "students_parentId_fkey";

-- DropIndex
DROP INDEX "link_requests_parentId_idx";

-- DropIndex
DROP INDEX "parents_schoolId_idx";

-- DropIndex
DROP INDEX "students_classId_idx";

-- DropIndex
DROP INDEX "students_parentId_idx";

-- DropIndex
DROP INDEX "students_schoolId_idx";

-- DropIndex
DROP INDEX "users_role_idx";

-- DropIndex
DROP INDEX "users_schoolId_idx";

-- AlterTable
ALTER TABLE "parents" DROP COLUMN "isActive",
DROP COLUMN "schoolId";

-- AlterTable
ALTER TABLE "schools" ALTER COLUMN "isActive" SET DEFAULT false;

-- AlterTable
ALTER TABLE "students" DROP COLUMN "parentId";

-- AlterTable
ALTER TABLE "teachers" DROP COLUMN "isActive";

-- CreateIndex
CREATE INDEX "link_requests_parentId_status_idx" ON "link_requests"("parentId", "status");

-- CreateIndex
CREATE INDEX "students_schoolId_classId_idx" ON "students"("schoolId", "classId");

-- CreateIndex
CREATE INDEX "users_schoolId_role_idx" ON "users"("schoolId", "role");