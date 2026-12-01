-- CreateTable
CREATE TABLE "class_community_messages" (
    "id" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "senderUserId" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "senderRole" "SenderRole" NOT NULL,
    "body" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_community_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "class_community_reads" (
    "id" TEXT NOT NULL,
    "messageId" TEXT NOT NULL,
    "parentUserId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "class_community_reads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "class_community_messages_classId_createdAt_idx" ON "class_community_messages"("classId", "createdAt");

-- CreateIndex
CREATE INDEX "class_community_reads_parentUserId_idx" ON "class_community_reads"("parentUserId");

-- CreateIndex
CREATE UNIQUE INDEX "class_community_reads_messageId_parentUserId_key" ON "class_community_reads"("messageId", "parentUserId");

-- AddForeignKey
ALTER TABLE "class_community_reads" ADD CONSTRAINT "class_community_reads_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "class_community_messages"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
