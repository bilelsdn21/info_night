/*
  Warnings:

  - Added the required column `collaboratorFirstName` to the `Dossier` table without a default value. This is not possible if the table is not empty.
  - Added the required column `collaboratorLastName` to the `Dossier` table without a default value. This is not possible if the table is not empty.
  - Added the required column `equipmentNeeds` to the `Dossier` table without a default value. This is not possible if the table is not empty.
  - Added the required column `jobTitle` to the `Dossier` table without a default value. This is not possible if the table is not empty.
  - Added the required column `startDate` to the `Dossier` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "DossierState" ADD VALUE 'REFUSE';

-- AlterTable
ALTER TABLE "Dossier" ADD COLUMN     "collaboratorFirstName" VARCHAR(100) NOT NULL,
ADD COLUMN     "collaboratorLastName" VARCHAR(100) NOT NULL,
ADD COLUMN     "equipmentNeeds" VARCHAR(500) NOT NULL,
ADD COLUMN     "jobTitle" VARCHAR(120) NOT NULL,
ADD COLUMN     "startDate" DATE NOT NULL;

-- Références lisibles DOS-<année>-<numéro> : numéro tiré d'une séquence (sans collision concurrente).
CREATE SEQUENCE "dossier_reference_seq" START 1;
