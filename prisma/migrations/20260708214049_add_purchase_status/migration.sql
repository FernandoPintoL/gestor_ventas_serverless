-- CreateEnum
CREATE TYPE "PurchaseStatus" AS ENUM ('APROBADO', 'ANULADO');

-- AlterTable
ALTER TABLE "purchases" ADD COLUMN     "status" "PurchaseStatus" NOT NULL DEFAULT 'APROBADO';

