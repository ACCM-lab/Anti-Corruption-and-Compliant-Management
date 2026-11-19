/**
 * Data Migration Script: Move anti-corruption records from Complaint tables to dedicated AntiCorruption tables
 *
 * This script copies all records where isFeedback = false from:
 *   - Complaint → AntiCorruptionReport
 *   - ComplaintMessage → AntiCorruptionMessage
 *   - ComplaintAttachment → AntiCorruptionAttachment
 *   - Investigation → AntiCorruptionInvestigation
 *   - InvestigationActivity → AntiCorruptionInvestigationActivity
 *   - Evidence → AntiCorruptionEvidence
 *
 * Run with: npx ts-node src/scripts/migrate-anticorruption-data.ts
 */

import { PrismaClient } from '@prisma/client';

const prisma: any = new PrismaClient();

async function migrateAntiCorruptionData() {
  console.log('Starting anti-corruption data migration...');

  try {
    // Step 1: Migrate Complaints (isFeedback = false) to AntiCorruptionReport
    console.log('\n1. Migrating complaints to AntiCorruptionReport...');
    const complaints = await prisma.complaint.findMany({
      where: { isFeedback: false },
      include: {
        messages: true,
        attachments: true,
        investigation: {
          include: {
            activities: true,
            evidence: true,
          },
        },
        evidence: true,
      },
    });

    console.log(`   Found ${complaints.length} anti-corruption complaints to migrate`);

    let migratedReports = 0;
    let migratedMessages = 0;
    let migratedAttachments = 0;
    let migratedInvestigations = 0;
    let migratedActivities = 0;
    let migratedEvidence = 0;

    for (const complaint of complaints) {
      // Create AntiCorruptionReport
      const report = await prisma.antiCorruptionReport.create({
        data: {
          id: complaint.id, // Keep same ID for referential integrity
          referenceNumber: complaint.referenceNumber,
          trackingId: complaint.trackingId,
          verificationSecret: complaint.verificationSecret,
          reportingChannel: complaint.reportingChannel,
          isAnonymous: complaint.isAnonymous,
          isInternal: complaint.isInternal,
          complainantName: complaint.complainantName,
          complainantEmail: complaint.complainantEmail,
          complainantPhone: complaint.complainantPhone,
          complainantDepartment: complaint.complainantDepartment,
          complainantPosition: complaint.complainantPosition,
          category: complaint.category,
          institution: complaint.institution,
          departmentName: complaint.departmentName,
          subject: complaint.subject,
          perpetratorPosition: complaint.perpetratorPosition,
          incidentDate: complaint.incidentDate,
          incidentLocation: complaint.incidentLocation,
          description: complaint.description,
          priority: complaint.priority,
          screeningNotes: complaint.screeningNotes,
          isDuplicate: complaint.isDuplicate,
          duplicateReference: complaint.duplicateReference,
          safetyRisk: complaint.safetyRisk,
          retaliationRisk: complaint.retaliationRisk,
          confidentialityLevel: complaint.confidentialityLevel,
          documentsVerified: complaint.documentsVerified,
          documentsRequired: complaint.documentsRequired,
          assessmentNotes: complaint.assessmentNotes,
          jurisdictionCheck: complaint.jurisdictionCheck,
          credibilityCheck: complaint.credibilityCheck,
          urgencyCheck: complaint.urgencyCheck,
          conflictCheck: complaint.conflictCheck,
          recommendedRoute: complaint.recommendedRoute,
          recommendedReferral: complaint.recommendedReferral,
          assessedById: complaint.assessedById,
          assessedAt: complaint.assessedAt,
          status: complaint.status,
          consentDeclaration: complaint.consentDeclaration,
          consentAccuracy: complaint.consentAccuracy,
          submittedAt: complaint.submittedAt,
          registeredAt: complaint.registeredAt,
          screenedAt: complaint.screenedAt,
          assignedAt: complaint.assignedAt,
          closedAt: complaint.closedAt,
          createdAt: complaint.createdAt,
          updatedAt: complaint.updatedAt,
          assigneeId: complaint.assigneeId,
          createdBy: complaint.createdBy,
          screenedById: complaint.screenedById,
          anonymousToken: complaint.anonymousToken,
        },
      });
      migratedReports++;

      // Migrate messages
      for (const msg of complaint.messages) {
        await prisma.antiCorruptionMessage.create({
          data: {
            id: msg.id,
            reportId: report.id,
            senderId: msg.senderId,
            senderType: msg.senderType,
            senderRole: msg.senderRole,
            message: msg.message,
            messageType: msg.messageType,
            visibility: msg.visibility,
            isSystemMessage: msg.isSystemMessage,
            deliveryStatus: msg.deliveryStatus,
            sentAt: msg.sentAt,
            readAt: msg.readAt,
            editedAt: msg.editedAt,
          },
        });
        migratedMessages++;
      }

      // Migrate attachments
      for (const att of complaint.attachments) {
        await prisma.antiCorruptionAttachment.create({
          data: {
            id: att.id,
            reportId: report.id,
            messageId: att.messageId, // Will need to map to new message IDs if messages were migrated
            fileName: att.fileName,
            storageKey: att.storageKey,
            fileSize: att.fileSize,
            mimeType: att.mimeType,
            uploadedBy: att.uploadedBy,
            uploadedAt: att.uploadedAt,
            securityScanStatus: att.securityScanStatus,
            isDeleted: att.isDeleted,
            deletedAt: att.deletedAt,
          },
        });
        migratedAttachments++;
      }

      // Migrate investigation if exists
      if (complaint.investigation) {
        const inv = complaint.investigation;
        const investigation = await prisma.antiCorruptionInvestigation.create({
          data: {
            id: inv.id,
            caseNumber: inv.caseNumber,
            reportId: report.id,
            assignedInvestigatorId: inv.assignedInvestigatorId,
            assignedSupervisorId: inv.assignedSupervisorId,
            assignedById: inv.assignedById,
            status: inv.status,
            scope: inv.scope,
            objectives: inv.objectives,
            investigationPlan: inv.investigationPlan,
            startDate: inv.startDate,
            targetCompletionDate: inv.targetCompletionDate,
            actualCompletionDate: inv.actualCompletionDate,
            reportSubmittedAt: inv.reportSubmittedAt,
            reportSubmittedById: inv.reportSubmittedById,
            reviewedById: inv.reviewedById,
            reviewedAt: inv.reviewedAt,
            reviewNotes: inv.reviewNotes,
            reviewDecision: inv.reviewDecision,
            findings: inv.findings,
            recommendation: inv.recommendation,
            decision: inv.decision,
            decisionAuthority: inv.decisionAuthority,
            decisionById: inv.decisionById,
            decisionDate: inv.decisionDate,
            outcome: inv.outcome,
            referralInstitution: inv.referralInstitution,
            referralDate: inv.referralDate,
            referralReason: inv.referralReason,
            referralApprovedById: inv.referralApprovedById,
            closureReason: inv.closureReason,
            followUpActions: inv.followUpActions,
            closedById: inv.closedById,
            closedAt: inv.closedAt,
            createdAt: inv.createdAt,
            updatedAt: inv.updatedAt,
          },
        });
        migratedInvestigations++;

        // Migrate investigation activities
        for (const activity of inv.activities) {
          await prisma.antiCorruptionInvestigationActivity.create({
            data: {
              id: activity.id,
              investigationId: investigation.id,
              activityType: activity.activityType,
              description: activity.description,
              activityDate: activity.activityDate,
              conductedBy: activity.conductedBy,
              outcomes: activity.outcomes,
              createdAt: activity.createdAt,
            },
          });
          migratedActivities++;
        }

        // Migrate investigation evidence
        for (const ev of inv.evidence) {
          await prisma.antiCorruptionEvidence.create({
            data: {
              id: ev.id,
              investigationId: investigation.id,
              fileName: ev.fileName,
              fileType: ev.fileType,
              fileSize: ev.fileSize,
              filePath: ev.filePath,
              fileHash: ev.fileHash,
              description: ev.description,
              uploadedBy: ev.uploadedBy,
              uploadedAt: ev.uploadedAt,
              custodyLog: ev.custodyLog,
            },
          });
          migratedEvidence++;
        }
      }

      // Migrate complaint-level evidence
      for (const ev of complaint.evidence) {
        await prisma.antiCorruptionEvidence.create({
          data: {
            id: ev.id,
            reportId: report.id,
            fileName: ev.fileName,
            fileType: ev.fileType,
            fileSize: ev.fileSize,
            filePath: ev.filePath,
            fileHash: ev.fileHash,
            description: ev.description,
            uploadedBy: ev.uploadedBy,
            uploadedAt: ev.uploadedAt,
            custodyLog: ev.custodyLog,
          },
        });
        migratedEvidence++;
      }
    }

    console.log('\n=== Migration Summary ===');
    console.log(`Reports migrated: ${migratedReports}`);
    console.log(`Messages migrated: ${migratedMessages}`);
    console.log(`Attachments migrated: ${migratedAttachments}`);
    console.log(`Investigations migrated: ${migratedInvestigations}`);
    console.log(`Activities migrated: ${migratedActivities}`);
    console.log(`Evidence migrated: ${migratedEvidence}`);
    console.log('\nMigration completed successfully!');

  } catch (error) {
    console.error('Migration failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

migrateAntiCorruptionData()
  .then(() => {
    console.log('Done!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Migration error:', error);
    process.exit(1);
  });
