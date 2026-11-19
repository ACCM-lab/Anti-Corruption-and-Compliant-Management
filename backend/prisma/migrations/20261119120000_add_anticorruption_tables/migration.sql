-- CreateTable
CREATE TABLE "AntiCorruptionReport" (
    "id" TEXT NOT NULL,
    "referenceNumber" TEXT NOT NULL,
    "trackingId" TEXT,
    "verificationSecret" TEXT,
    "reportingChannel" TEXT NOT NULL,
    "isAnonymous" BOOLEAN NOT NULL DEFAULT false,
    "isInternal" BOOLEAN NOT NULL DEFAULT false,
    "complainantName" TEXT,
    "complainantEmail" TEXT,
    "complainantPhone" TEXT,
    "complainantDepartment" TEXT,
    "complainantPosition" TEXT,
    "category" TEXT NOT NULL,
    "institution" TEXT,
    "departmentName" TEXT,
    "subject" TEXT,
    "perpetratorPosition" TEXT,
    "incidentDate" TIMESTAMP(3),
    "incidentLocation" TEXT,
    "description" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'Low',
    "screeningNotes" TEXT,
    "isDuplicate" BOOLEAN NOT NULL DEFAULT false,
    "duplicateReference" TEXT,
    "safetyRisk" TEXT DEFAULT 'None',
    "retaliationRisk" TEXT DEFAULT 'None',
    "confidentialityLevel" TEXT DEFAULT 'Standard',
    "documentsVerified" BOOLEAN NOT NULL DEFAULT false,
    "documentsRequired" TEXT,
    "assessmentNotes" TEXT,
    "jurisdictionCheck" BOOLEAN,
    "credibilityCheck" TEXT,
    "urgencyCheck" TEXT,
    "conflictCheck" BOOLEAN,
    "recommendedRoute" TEXT,
    "recommendedReferral" TEXT,
    "assessedById" UUID,
    "assessedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'Submitted',
    "consentDeclaration" BOOLEAN NOT NULL DEFAULT false,
    "consentAccuracy" BOOLEAN NOT NULL DEFAULT false,
    "submittedAt" TIMESTAMP(3),
    "registeredAt" TIMESTAMP(3),
    "screenedAt" TIMESTAMP(3),
    "assignedAt" TIMESTAMP(3),
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "assigneeId" UUID,
    "createdBy" UUID,
    "screenedById" UUID,
    "anonymousToken" TEXT,

    CONSTRAINT "AntiCorruptionReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AntiCorruptionMessage" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "senderId" UUID,
    "senderType" TEXT NOT NULL,
    "senderRole" TEXT,
    "message" TEXT NOT NULL,
    "messageType" TEXT NOT NULL,
    "visibility" TEXT NOT NULL DEFAULT 'COMPLAINANT_VISIBLE',
    "isSystemMessage" BOOLEAN NOT NULL DEFAULT false,
    "deliveryStatus" TEXT NOT NULL DEFAULT 'SENT',
    "sentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "readAt" TIMESTAMP(3),
    "editedAt" TIMESTAMP(3),

    CONSTRAINT "AntiCorruptionMessage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AntiCorruptionAttachment" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "messageId" TEXT,
    "fileName" TEXT NOT NULL,
    "storageKey" TEXT NOT NULL,
    "fileSize" INTEGER,
    "mimeType" TEXT,
    "uploadedBy" UUID,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "securityScanStatus" TEXT NOT NULL DEFAULT 'PENDING',
    "isDeleted" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "AntiCorruptionAttachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AntiCorruptionInvestigation" (
    "id" TEXT NOT NULL,
    "caseNumber" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "assignedInvestigatorId" UUID,
    "assignedSupervisorId" UUID,
    "assignedById" UUID,
    "status" TEXT NOT NULL DEFAULT 'Assigned',
    "scope" TEXT,
    "objectives" TEXT,
    "investigationPlan" TEXT,
    "startDate" TIMESTAMP(3),
    "targetCompletionDate" TIMESTAMP(3),
    "actualCompletionDate" TIMESTAMP(3),
    "reportSubmittedAt" TIMESTAMP(3),
    "reportSubmittedById" UUID,
    "reviewedById" UUID,
    "reviewedAt" TIMESTAMP(3),
    "reviewNotes" TEXT,
    "reviewDecision" TEXT,
    "findings" TEXT,
    "recommendation" TEXT,
    "decision" TEXT,
    "decisionAuthority" TEXT,
    "decisionById" UUID,
    "decisionDate" TIMESTAMP(3),
    "outcome" TEXT,
    "referralInstitution" TEXT,
    "referralDate" TIMESTAMP(3),
    "referralReason" TEXT,
    "referralApprovedById" UUID,
    "closureReason" TEXT,
    "followUpActions" TEXT,
    "closedById" UUID,
    "closedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AntiCorruptionInvestigation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AntiCorruptionInvestigationActivity" (
    "id" TEXT NOT NULL,
    "investigationId" TEXT NOT NULL,
    "activityType" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "activityDate" TIMESTAMP(3) NOT NULL,
    "conductedBy" UUID,
    "outcomes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AntiCorruptionInvestigationActivity_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AntiCorruptionEvidence" (
    "id" TEXT NOT NULL,
    "reportId" TEXT,
    "investigationId" TEXT,
    "fileName" TEXT NOT NULL,
    "fileType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "filePath" TEXT NOT NULL,
    "fileHash" TEXT,
    "description" TEXT,
    "uploadedBy" UUID,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "custodyLog" TEXT,

    CONSTRAINT "AntiCorruptionEvidence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AntiCorruptionReport_referenceNumber_key" ON "AntiCorruptionReport"("referenceNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AntiCorruptionReport_trackingId_key" ON "AntiCorruptionReport"("trackingId");

-- CreateIndex
CREATE UNIQUE INDEX "AntiCorruptionReport_anonymousToken_key" ON "AntiCorruptionReport"("anonymousToken");

-- CreateIndex
CREATE INDEX "AntiCorruptionReport_status_idx" ON "AntiCorruptionReport"("status");

-- CreateIndex
CREATE INDEX "AntiCorruptionReport_category_idx" ON "AntiCorruptionReport"("category");

-- CreateIndex
CREATE INDEX "AntiCorruptionReport_priority_idx" ON "AntiCorruptionReport"("priority");

-- CreateIndex
CREATE INDEX "AntiCorruptionReport_createdAt_idx" ON "AntiCorruptionReport"("createdAt");

-- CreateIndex
CREATE INDEX "AntiCorruptionReport_screenedById_idx" ON "AntiCorruptionReport"("screenedById");

-- CreateIndex
CREATE INDEX "AntiCorruptionMessage_reportId_idx" ON "AntiCorruptionMessage"("reportId");

-- CreateIndex
CREATE INDEX "AntiCorruptionMessage_senderId_idx" ON "AntiCorruptionMessage"("senderId");

-- CreateIndex
CREATE INDEX "AntiCorruptionAttachment_reportId_idx" ON "AntiCorruptionAttachment"("reportId");

-- CreateIndex
CREATE INDEX "AntiCorruptionAttachment_messageId_idx" ON "AntiCorruptionAttachment"("messageId");

-- CreateIndex
CREATE INDEX "AntiCorruptionAttachment_uploadedBy_idx" ON "AntiCorruptionAttachment"("uploadedBy");

-- CreateIndex
CREATE UNIQUE INDEX "AntiCorruptionInvestigation_caseNumber_key" ON "AntiCorruptionInvestigation"("caseNumber");

-- CreateIndex
CREATE UNIQUE INDEX "AntiCorruptionInvestigation_reportId_key" ON "AntiCorruptionInvestigation"("reportId");

-- CreateIndex
CREATE INDEX "AntiCorruptionInvestigation_status_idx" ON "AntiCorruptionInvestigation"("status");

-- CreateIndex
CREATE INDEX "AntiCorruptionInvestigation_startDate_idx" ON "AntiCorruptionInvestigation"("startDate");

-- CreateIndex
CREATE INDEX "AntiCorruptionInvestigation_targetCompletionDate_idx" ON "AntiCorruptionInvestigation"("targetCompletionDate");

-- CreateIndex
CREATE INDEX "AntiCorruptionInvestigationActivity_investigationId_idx" ON "AntiCorruptionInvestigationActivity"("investigationId");

-- CreateIndex
CREATE INDEX "AntiCorruptionInvestigationActivity_activityDate_idx" ON "AntiCorruptionInvestigationActivity"("activityDate");

-- CreateIndex
CREATE INDEX "AntiCorruptionEvidence_reportId_idx" ON "AntiCorruptionEvidence"("reportId");

-- CreateIndex
CREATE INDEX "AntiCorruptionEvidence_investigationId_idx" ON "AntiCorruptionEvidence"("investigationId");

-- CreateIndex
CREATE INDEX "AntiCorruptionEvidence_uploadedAt_idx" ON "AntiCorruptionEvidence"("uploadedAt");

-- AddForeignKey
ALTER TABLE "AntiCorruptionReport" ADD CONSTRAINT "AntiCorruptionReport_assessedById_fkey" FOREIGN KEY ("assessedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionReport" ADD CONSTRAINT "AntiCorruptionReport_assigneeId_fkey" FOREIGN KEY ("assigneeId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionReport" ADD CONSTRAINT "AntiCorruptionReport_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionReport" ADD CONSTRAINT "AntiCorruptionReport_screenedById_fkey" FOREIGN KEY ("screenedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionMessage" ADD CONSTRAINT "AntiCorruptionMessage_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "AntiCorruptionReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionMessage" ADD CONSTRAINT "AntiCorruptionMessage_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionAttachment" ADD CONSTRAINT "AntiCorruptionAttachment_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "AntiCorruptionReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionAttachment" ADD CONSTRAINT "AntiCorruptionAttachment_messageId_fkey" FOREIGN KEY ("messageId") REFERENCES "AntiCorruptionMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionAttachment" ADD CONSTRAINT "AntiCorruptionAttachment_uploadedBy_fkey" FOREIGN KEY ("uploadedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "AntiCorruptionReport"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_assignedInvestigatorId_fkey" FOREIGN KEY ("assignedInvestigatorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_assignedSupervisorId_fkey" FOREIGN KEY ("assignedSupervisorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_decisionById_fkey" FOREIGN KEY ("decisionById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_referralApprovedById_fkey" FOREIGN KEY ("referralApprovedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigation" ADD CONSTRAINT "AntiCorruptionInvestigation_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigationActivity" ADD CONSTRAINT "AntiCorruptionInvestigationActivity_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "AntiCorruptionInvestigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionInvestigationActivity" ADD CONSTRAINT "AntiCorruptionInvestigationActivity_conductedBy_fkey" FOREIGN KEY ("conductedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionEvidence" ADD CONSTRAINT "AntiCorruptionEvidence_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "AntiCorruptionReport"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionEvidence" ADD CONSTRAINT "AntiCorruptionEvidence_investigationId_fkey" FOREIGN KEY ("investigationId") REFERENCES "AntiCorruptionInvestigation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AntiCorruptionEvidence" ADD CONSTRAINT "AntiCorruptionEvidence_uploadedBy_fkey" FOREIGN KEY ("uploadedBy") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
