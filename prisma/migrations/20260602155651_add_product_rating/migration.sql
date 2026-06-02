/*
  Warnings:

  - You are about to drop the column `stripeCustomerId` on the `Subscription` table. All the data in the column will be lost.
  - You are about to drop the column `stripePriceId` on the `Subscription` table. All the data in the column will be lost.
  - You are about to drop the column `stripeSubscriptionId` on the `Subscription` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[wompiPaymentSourceId]` on the table `Subscription` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[lastTransactionId]` on the table `Subscription` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "idx_refreshtoken_user_revoked";

-- DropIndex
DROP INDEX "Subscription_stripeCustomerId_idx";

-- DropIndex
DROP INDEX "Subscription_stripeCustomerId_key";

-- DropIndex
DROP INDEX "Subscription_stripeSubscriptionId_idx";

-- DropIndex
DROP INDEX "Subscription_stripeSubscriptionId_key";

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "rating" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Subscription" DROP COLUMN "stripeCustomerId",
DROP COLUMN "stripePriceId",
DROP COLUMN "stripeSubscriptionId",
ADD COLUMN     "customerEmail" TEXT,
ADD COLUMN     "failedChargeAttempts" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "lastChargeAttemptAt" TIMESTAMP(3),
ADD COLUMN     "lastTransactionId" TEXT,
ADD COLUMN     "wompiPaymentSourceId" INTEGER;

-- CreateIndex
CREATE INDEX "RefreshToken_userId_idx" ON "RefreshToken"("userId");

-- CreateIndex
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_wompiPaymentSourceId_key" ON "Subscription"("wompiPaymentSourceId");

-- CreateIndex
CREATE UNIQUE INDEX "Subscription_lastTransactionId_key" ON "Subscription"("lastTransactionId");

-- CreateIndex
CREATE INDEX "Subscription_currentPeriodEnd_status_idx" ON "Subscription"("currentPeriodEnd", "status");

-- CreateIndex
CREATE INDEX "Subscription_lastTransactionId_idx" ON "Subscription"("lastTransactionId");
