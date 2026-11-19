/*
  Warnings:

  - The values [Driver,Maintenace_Team,Announcement_Creator,Women_Social_Inclusion,IT_Officer,Finance_Department,Vehicle_Inspector] on the enum `UserRole` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `fieldRequestId` on the `UserNotification` table. All the data in the column will be lost.
  - You are about to drop the `DriverDetaile` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FieldNotification` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FieldRequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `FuelRequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `OvertimeNotification` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `OvertimeRequest` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ThirdPartySexualAssault` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `WomenadnSocilaInclusion` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "UserRole_new" AS ENUM ('ADMIN', 'Department_Head', 'OrgHead', 'END_USER', 'Feedback_Complaint_Manager', 'Feedback_Complaint_Officer', 'Ethics_Anti_Corruption', 'Ethics_Officer', 'Administrative_Complaints_Team');
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "UserRole_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "DriverDetaile" DROP CONSTRAINT "DriverDetaile_userId_fkey";

-- DropForeignKey
ALTER TABLE "FieldNotification" DROP CONSTRAINT "FieldNotification_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "FieldNotification" DROP CONSTRAINT "FieldNotification_fieldRequestId_fkey";

-- DropForeignKey
ALTER TABLE "FieldNotification" DROP CONSTRAINT "FieldNotification_userId_fkey";

-- DropForeignKey
ALTER TABLE "FieldRequest" DROP CONSTRAINT "FieldRequest_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "FieldRequest" DROP CONSTRAINT "FieldRequest_reqId_fkey";

-- DropForeignKey
ALTER TABLE "FuelRequest" DROP CONSTRAINT "FuelRequest_requestorId_fkey";

-- DropForeignKey
ALTER TABLE "OvertimeNotification" DROP CONSTRAINT "OvertimeNotification_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "OvertimeNotification" DROP CONSTRAINT "OvertimeNotification_overtimeRequestId_fkey";

-- DropForeignKey
ALTER TABLE "OvertimeNotification" DROP CONSTRAINT "OvertimeNotification_userId_fkey";

-- DropForeignKey
ALTER TABLE "OvertimeRequest" DROP CONSTRAINT "OvertimeRequest_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "OvertimeRequest" DROP CONSTRAINT "OvertimeRequest_reqId_fkey";

-- DropForeignKey
ALTER TABLE "ThirdPartySexualAssault" DROP CONSTRAINT "ThirdPartySexualAssault_misconductId_fkey";

-- DropForeignKey
ALTER TABLE "ThirdPartySexualAssault" DROP CONSTRAINT "ThirdPartySexualAssault_reqId_fkey";

-- DropForeignKey
ALTER TABLE "ThirdPartySexualAssault" DROP CONSTRAINT "ThirdPartySexualAssault_victimId_fkey";

-- DropForeignKey
ALTER TABLE "UserNotification" DROP CONSTRAINT "UserNotification_fieldRequestId_fkey";

-- DropForeignKey
ALTER TABLE "WomenadnSocilaInclusion" DROP CONSTRAINT "WomenadnSocilaInclusion_departmentId_fkey";

-- DropForeignKey
ALTER TABLE "WomenadnSocilaInclusion" DROP CONSTRAINT "WomenadnSocilaInclusion_userId_fkey";

-- DropForeignKey
ALTER TABLE "WomenadnSocilaInclusion" DROP CONSTRAINT "WomenadnSocilaInclusion_victimId_fkey";

-- DropIndex
DROP INDEX "UserNotification_fieldRequestId_idx";

-- AlterTable
ALTER TABLE "UserNotification" DROP COLUMN "fieldRequestId";

-- DropTable
DROP TABLE "DriverDetaile";

-- DropTable
DROP TABLE "FieldNotification";

-- DropTable
DROP TABLE "FieldRequest";

-- DropTable
DROP TABLE "FuelRequest";

-- DropTable
DROP TABLE "OvertimeNotification";

-- DropTable
DROP TABLE "OvertimeRequest";

-- DropTable
DROP TABLE "ThirdPartySexualAssault";

-- DropTable
DROP TABLE "WomenadnSocilaInclusion";

-- DropEnum
DROP TYPE "FuelAmountType";

-- DropEnum
DROP TYPE "FuelStatus";

-- DropEnum
DROP TYPE "OvertimeDurationType";

-- DropEnum
DROP TYPE "OvertimeType";

-- DropEnum
DROP TYPE "ReadStatus";

-- DropEnum
DROP TYPE "ScheduleStatus";
