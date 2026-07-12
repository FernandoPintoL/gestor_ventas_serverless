/*
  Warnings:

  - You are about to drop the column `reference_id` on the `product_movements` table. All the data in the column will be lost.
  - You are about to drop the column `reference_type` on the `product_movements` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "product_movements" DROP CONSTRAINT "product_movements_reference_id_fkey";

-- AlterTable
ALTER TABLE "product_movements" DROP COLUMN "reference_id",
DROP COLUMN "reference_type",
ADD COLUMN     "purchase_id" INTEGER,
ADD COLUMN     "sale_id" INTEGER;

-- CreateTable
CREATE TABLE "sales" (
    "id" SERIAL NOT NULL,
    "empresa_id" INTEGER NOT NULL,
    "client_id" INTEGER NOT NULL,
    "sale_number" TEXT,
    "total" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "sale_date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observations" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sales_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_items" (
    "id" SERIAL NOT NULL,
    "sale_id" INTEGER NOT NULL,
    "product_id" INTEGER NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" DECIMAL(65,30) NOT NULL,
    "subtotal" DECIMAL(65,30) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sale_items_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "product_movements" ADD CONSTRAINT "product_movements_purchase_id_fkey" FOREIGN KEY ("purchase_id") REFERENCES "purchases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_movements" ADD CONSTRAINT "product_movements_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_items" ADD CONSTRAINT "sale_items_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE;
