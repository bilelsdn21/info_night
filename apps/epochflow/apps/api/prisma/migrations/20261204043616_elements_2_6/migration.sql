-- AlterTable
ALTER TABLE "Dossier" ADD COLUMN     "accountEmail" VARCHAR(254),
ADD COLUMN     "activatedAt" TIMESTAMPTZ(3),
ADD COLUMN     "closedAt" TIMESTAMPTZ(3),
ADD COLUMN     "departureDate" DATE,
ADD COLUMN     "purgeAt" TIMESTAMPTZ(3),
ADD COLUMN     "retentionLevel" "RetentionLevel";

-- CreateTable
CREATE TABLE "OnboardingProgress" (
    "dossierId" UUID NOT NULL,
    "step" VARCHAR(40) NOT NULL,
    "completedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OnboardingProgress_pkey" PRIMARY KEY ("dossierId","step")
);

-- AddForeignKey
ALTER TABLE "OnboardingProgress" ADD CONSTRAINT "OnboardingProgress_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier"("id") ON DELETE CASCADE ON UPDATE CASCADE;
