-- CreateEnum
CREATE TYPE "SaleStatus" AS ENUM ('APROBADO', 'ANULADO');

-- AlterTable
ALTER TABLE "sales" ADD COLUMN     "status" "SaleStatus" NOT NULL DEFAULT 'APROBADO';

