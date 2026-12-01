-- CreateEnum
CREATE TYPE "UnitType" AS ENUM ('FAKULTAS', 'UNIT_LAYANAN');

-- CreateEnum
CREATE TYPE "DisabilityType" AS ENUM ('TUNANETRA', 'TUNARUNGU', 'DAKSA', 'NEURODIVERGEN', 'LAINNYA');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('L', 'P');

-- CreateEnum
CREATE TYPE "FacilityComponent" AS ENUM ('RAMP', 'LIFT', 'TOILET', 'GUIDING_BLOCK', 'RUANG_LAYANAN');

-- CreateEnum
CREATE TYPE "ComplaintCategory" AS ENUM ('DIGITAL', 'FISIK', 'AKADEMIK', 'KOMUNIKASI', 'TATA_KELOLA');

-- CreateEnum
CREATE TYPE "Urgency" AS ENUM ('TINGGI', 'SEDANG', 'RENDAH');

-- CreateEnum
CREATE TYPE "ComplaintStatus" AS ENUM ('PROSES', 'DITANGANI', 'SELESAI');

-- CreateTable
CREATE TABLE "Unit" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "shortName" TEXT NOT NULL,
    "type" "UnitType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Student" (
    "id" TEXT NOT NULL,
    "nim" TEXT NOT NULL,
    "initials" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "programStudi" TEXT NOT NULL,
    "cohortYear" INTEGER NOT NULL,
    "disabilityType" "DisabilityType" NOT NULL,
    "needsAssistance" BOOLEAN NOT NULL,
    "assistanceTypes" TEXT[],
    "registeredAt" TIMESTAMP(3) NOT NULL,
    "unitId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Student_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Building" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Building_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PhysicalAudit" (
    "id" TEXT NOT NULL,
    "buildingId" TEXT NOT NULL,
    "component" "FacilityComponent" NOT NULL,
    "score" INTEGER NOT NULL,
    "finding" TEXT NOT NULL,
    "recommendation" TEXT NOT NULL,
    "auditedAt" TIMESTAMP(3) NOT NULL,
    "auditor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PhysicalAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DigitalSystem" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "unitId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DigitalSystem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DigitalAudit" (
    "id" TEXT NOT NULL,
    "systemId" TEXT NOT NULL,
    "screenReader" INTEGER NOT NULL,
    "keyboard" INTEGER NOT NULL,
    "headingStructure" INTEGER NOT NULL,
    "altText" INTEGER NOT NULL,
    "colorContrast" INTEGER NOT NULL,
    "overall" INTEGER NOT NULL,
    "findings" TEXT NOT NULL,
    "auditedAt" TIMESTAMP(3) NOT NULL,
    "auditor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DigitalAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Complaint" (
    "id" TEXT NOT NULL,
    "ticketCode" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" "ComplaintCategory" NOT NULL,
    "urgency" "Urgency" NOT NULL,
    "status" "ComplaintStatus" NOT NULL DEFAULT 'PROSES',
    "channel" TEXT NOT NULL,
    "disabilityType" "DisabilityType",
    "unitId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL,
    "resolvedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "aiCategory" "ComplaintCategory",
    "aiUrgency" "Urgency",
    "aiConfidence" DOUBLE PRECISION,

    CONSTRAINT "Complaint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComplaintUpdate" (
    "id" TEXT NOT NULL,
    "complaintId" TEXT NOT NULL,
    "status" "ComplaintStatus" NOT NULL,
    "note" TEXT NOT NULL,
    "actor" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ComplaintUpdate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SatisfactionSurvey" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "disabilityType" "DisabilityType" NOT NULL,
    "fisik" INTEGER NOT NULL,
    "digital" INTEGER NOT NULL,
    "petugas" INTEGER NOT NULL,
    "akademik" INTEGER NOT NULL,
    "overall" INTEGER NOT NULL,
    "comment" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SatisfactionSurvey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MonthlyMetric" (
    "id" TEXT NOT NULL,
    "unitId" TEXT NOT NULL,
    "month" TIMESTAMP(3) NOT NULL,
    "serviceRequests" INTEGER NOT NULL,
    "onTimeServices" INTEGER NOT NULL,
    "assistanceSessions" INTEGER NOT NULL,

    CONSTRAINT "MonthlyMetric_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Unit_code_key" ON "Unit"("code");

-- CreateIndex
CREATE UNIQUE INDEX "Student_nim_key" ON "Student"("nim");

-- CreateIndex
CREATE INDEX "Student_unitId_idx" ON "Student"("unitId");

-- CreateIndex
CREATE INDEX "Student_disabilityType_idx" ON "Student"("disabilityType");

-- CreateIndex
CREATE INDEX "Student_registeredAt_idx" ON "Student"("registeredAt");

-- CreateIndex
CREATE INDEX "Building_unitId_idx" ON "Building"("unitId");

-- CreateIndex
CREATE INDEX "PhysicalAudit_buildingId_idx" ON "PhysicalAudit"("buildingId");

-- CreateIndex
CREATE INDEX "PhysicalAudit_component_idx" ON "PhysicalAudit"("component");

-- CreateIndex
CREATE INDEX "PhysicalAudit_auditedAt_idx" ON "PhysicalAudit"("auditedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DigitalSystem_name_key" ON "DigitalSystem"("name");

-- CreateIndex
CREATE INDEX "DigitalSystem_unitId_idx" ON "DigitalSystem"("unitId");

-- CreateIndex
CREATE INDEX "DigitalAudit_systemId_idx" ON "DigitalAudit"("systemId");

-- CreateIndex
CREATE INDEX "DigitalAudit_auditedAt_idx" ON "DigitalAudit"("auditedAt");

-- CreateIndex
CREATE UNIQUE INDEX "Complaint_ticketCode_key" ON "Complaint"("ticketCode");

-- CreateIndex
CREATE INDEX "Complaint_unitId_idx" ON "Complaint"("unitId");

-- CreateIndex
CREATE INDEX "Complaint_status_idx" ON "Complaint"("status");

-- CreateIndex
CREATE INDEX "Complaint_category_idx" ON "Complaint"("category");

-- CreateIndex
CREATE INDEX "Complaint_createdAt_idx" ON "Complaint"("createdAt");

-- CreateIndex
CREATE INDEX "ComplaintUpdate_complaintId_idx" ON "ComplaintUpdate"("complaintId");

-- CreateIndex
CREATE INDEX "SatisfactionSurvey_unitId_idx" ON "SatisfactionSurvey"("unitId");

-- CreateIndex
CREATE INDEX "SatisfactionSurvey_disabilityType_idx" ON "SatisfactionSurvey"("disabilityType");

-- CreateIndex
CREATE INDEX "SatisfactionSurvey_submittedAt_idx" ON "SatisfactionSurvey"("submittedAt");

-- CreateIndex
CREATE INDEX "MonthlyMetric_month_idx" ON "MonthlyMetric"("month");

-- CreateIndex
CREATE UNIQUE INDEX "MonthlyMetric_unitId_month_key" ON "MonthlyMetric"("unitId", "month");

-- AddForeignKey
ALTER TABLE "Student" ADD CONSTRAINT "Student_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Building" ADD CONSTRAINT "Building_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PhysicalAudit" ADD CONSTRAINT "PhysicalAudit_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Building"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DigitalSystem" ADD CONSTRAINT "DigitalSystem_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DigitalAudit" ADD CONSTRAINT "DigitalAudit_systemId_fkey" FOREIGN KEY ("systemId") REFERENCES "DigitalSystem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Complaint" ADD CONSTRAINT "Complaint_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplaintUpdate" ADD CONSTRAINT "ComplaintUpdate_complaintId_fkey" FOREIGN KEY ("complaintId") REFERENCES "Complaint"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SatisfactionSurvey" ADD CONSTRAINT "SatisfactionSurvey_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MonthlyMetric" ADD CONSTRAINT "MonthlyMetric_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "Unit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
