-- Add email verification support

-- Enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'verificationpurpose') THEN
    CREATE TYPE "VerificationPurpose" AS ENUM ('REGISTER_EMAIL');
  END IF;
END $$;

-- Column to track verification
ALTER TABLE "User" ADD COLUMN "emailVerifiedAt" TIMESTAMPTZ;

-- Table for verification codes
CREATE TABLE "VerificationCode" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "codeHash" TEXT NOT NULL,
  "purpose" "VerificationPurpose" NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "consumedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX "VerificationCode_user_purpose_exp_idx" ON "VerificationCode"("userId", "purpose", "expiresAt");
CREATE INDEX "VerificationCode_user_code_idx" ON "VerificationCode"("userId", "codeHash");
