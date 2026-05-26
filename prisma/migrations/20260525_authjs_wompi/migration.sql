-- Migration: Auth.js v5 + Wompi
-- Run with: pnpm prisma migrate deploy   (or `prisma migrate dev` in development)

-- 1. User: passwordHash y name opcionales, agregar image
ALTER TABLE "User" ALTER COLUMN "passwordHash" DROP NOT NULL;
ALTER TABLE "User" ALTER COLUMN "name" DROP NOT NULL;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "image" TEXT;

-- 2. Tablas requeridas por @auth/prisma-adapter
CREATE TABLE IF NOT EXISTS "Account" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "providerAccountId" TEXT NOT NULL,
    "refresh_token" TEXT,
    "access_token" TEXT,
    "expires_at" INTEGER,
    "token_type" TEXT,
    "scope" TEXT,
    "id_token" TEXT,
    "session_state" TEXT,
    CONSTRAINT "Account_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Account_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "Account_provider_providerAccountId_key" ON "Account"("provider", "providerAccountId");
CREATE INDEX IF NOT EXISTS "Account_userId_idx" ON "Account"("userId");

CREATE TABLE IF NOT EXISTS "Session" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Session_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "Session_sessionToken_key" ON "Session"("sessionToken");
CREATE INDEX IF NOT EXISTS "Session_userId_idx" ON "Session"("userId");

CREATE TABLE IF NOT EXISTS "VerificationToken" (
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "VerificationToken_token_key" ON "VerificationToken"("token");
CREATE UNIQUE INDEX IF NOT EXISTS "VerificationToken_identifier_token_key" ON "VerificationToken"("identifier", "token");

-- 3. RefreshToken se mantiene (usada por admin-panel-cb para su propia auth).
--    CAP-BROS ya no la lee/escribe, pero la tabla sigue existiendo en la DB compartida.
ALTER TABLE "RefreshToken" ADD COLUMN IF NOT EXISTS "fingerprint" TEXT;

-- 4. Cambiar enum PaymentProvider: agregar WOMPI, quitar STRIPE/PAYPAL
ALTER TYPE "PaymentProvider" RENAME TO "PaymentProvider_old";
CREATE TYPE "PaymentProvider" AS ENUM ('WOMPI', 'MANUAL');

-- Migrar valores existentes: STRIPE -> WOMPI (transacciones legacy quedan ligadas a la nueva pasarela)
ALTER TABLE "Payment"
  ALTER COLUMN "provider" TYPE "PaymentProvider"
  USING (
    CASE "provider"::text
      WHEN 'STRIPE' THEN 'WOMPI'::"PaymentProvider"
      WHEN 'PAYPAL' THEN 'MANUAL'::"PaymentProvider"
      ELSE "provider"::text::"PaymentProvider"
    END
  );

DROP TYPE "PaymentProvider_old";
