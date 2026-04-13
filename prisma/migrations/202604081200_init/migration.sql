-- Initial migration: schema + constraints + triggers

-- Extensions
CREATE EXTENSION IF NOT EXISTS "citext";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
    CREATE TYPE order_status AS ENUM ('PENDING', 'PAID', 'SHIPPED', 'DELIVERED', 'CANCELLED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE payment_status AS ENUM ('PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_provider') THEN
    CREATE TYPE payment_provider AS ENUM ('STRIPE', 'PAYPAL', 'MANUAL');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'audit_action') THEN
    CREATE TYPE audit_action AS ENUM ('LOGIN_SUCCESS', 'LOGIN_FAILED', 'ORDER_CREATED', 'ORDER_CANCELLED');
  END IF;
END $$;

-- Tables
CREATE TABLE "User" (
  "id"            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "name"          TEXT NOT NULL,
  "email"         CITEXT NOT NULL UNIQUE,
  "passwordHash"  TEXT NOT NULL,
  "lastLoginAt"   TIMESTAMPTZ,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "RefreshToken" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId"      UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "tokenHash"   TEXT NOT NULL UNIQUE,
  "expiresAt"   TIMESTAMPTZ NOT NULL,
  "revokedAt"   TIMESTAMPTZ,
  "fingerprint" TEXT,
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refreshtoken_user_revoked ON "RefreshToken"("userId", "revokedAt");

CREATE TABLE "Product" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "sku"         TEXT NOT NULL UNIQUE,
  "name"        TEXT NOT NULL,
  "slug"        TEXT NOT NULL UNIQUE,
  "description" TEXT,
  "price"       NUMERIC(12,2) NOT NULL,
  "currency"    CHAR(3) NOT NULL DEFAULT 'COP',
  "isActive"    BOOLEAN NOT NULL DEFAULT true,
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ("price" >= 0),
  CHECK ("currency" ~ '^[A-Z]{3}$')
);
CREATE INDEX idx_product_active_created ON "Product"("isActive", "createdAt");
CREATE INDEX idx_product_price ON "Product"("price");

CREATE TABLE "ProductImage" (
  "id"         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "productId"  UUID NOT NULL REFERENCES "Product"("id") ON DELETE CASCADE,
  "url"        TEXT NOT NULL,
  "alt"        TEXT,
  "sortOrder"  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_productimage_product_sort ON "ProductImage"("productId", "sortOrder");

CREATE TABLE "Inventory" (
  "id"         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "productId"  UUID NOT NULL UNIQUE REFERENCES "Product"("id") ON DELETE CASCADE,
  "quantity"   INTEGER NOT NULL,
  "reserved"   INTEGER NOT NULL DEFAULT 0,
  "location"   TEXT,
  CHECK ("quantity" >= 0),
  CHECK ("reserved" >= 0),
  CHECK ("quantity" >= "reserved")
);

CREATE TABLE "Address" (
  "id"          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId"      UUID REFERENCES "User"("id") ON DELETE SET NULL,
  "label"       TEXT,
  "contactName" TEXT,
  "phone"       TEXT,
  "line1"       TEXT NOT NULL,
  "line2"       TEXT,
  "city"        TEXT NOT NULL,
  "state"       TEXT,
  "postalCode"  TEXT,
  "countryCode" CHAR(2) NOT NULL,
  "createdAt"   TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt"   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "Order" (
  "id"                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId"             UUID NOT NULL REFERENCES "User"("id") ON DELETE CASCADE,
  "status"             order_status NOT NULL DEFAULT 'PENDING',
  "total"              NUMERIC(12,2) NOT NULL,
  "currency"           CHAR(3) NOT NULL DEFAULT 'COP',
  "placedAt"           TIMESTAMPTZ NOT NULL DEFAULT now(),
  "paidAt"             TIMESTAMPTZ,
  "cancelledAt"        TIMESTAMPTZ,
  "shippingAddressId"  UUID NOT NULL REFERENCES "Address"("id") ON DELETE RESTRICT,
  "billingAddressId"   UUID REFERENCES "Address"("id") ON DELETE SET NULL,
  CHECK ("total" >= 0),
  CHECK ("currency" ~ '^[A-Z]{3}$')
);
CREATE INDEX idx_order_user_placed ON "Order"("userId", "placedAt");
CREATE INDEX idx_order_status_placed ON "Order"("status", "placedAt");

CREATE TABLE "OrderItem" (
  "id"         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "orderId"    UUID NOT NULL REFERENCES "Order"("id") ON DELETE CASCADE,
  "productId"  UUID NOT NULL REFERENCES "Product"("id") ON DELETE RESTRICT,
  "quantity"   INTEGER NOT NULL,
  "unitPrice"  NUMERIC(12,2) NOT NULL,
  "currency"   CHAR(3) NOT NULL DEFAULT 'COP',
  "subtotal"   NUMERIC(12,2) NOT NULL,
  CHECK ("quantity" > 0),
  CHECK ("unitPrice" > 0),
  CHECK ("currency" ~ '^[A-Z]{3}$'),
  CHECK ("subtotal" >= 0)
);
CREATE INDEX idx_orderitem_order ON "OrderItem"("orderId");
CREATE INDEX idx_orderitem_product ON "OrderItem"("productId");

CREATE TABLE "Payment" (
  "id"         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "orderId"    UUID NOT NULL UNIQUE REFERENCES "Order"("id") ON DELETE CASCADE,
  "provider"   payment_provider NOT NULL,
  "amount"     NUMERIC(12,2) NOT NULL,
  "currency"   CHAR(3) NOT NULL DEFAULT 'COP',
  "status"     payment_status NOT NULL DEFAULT 'PENDING',
  "externalId" TEXT UNIQUE,
  "createdAt"  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ("amount" >= 0),
  CHECK ("currency" ~ '^[A-Z]{3}$')
);
CREATE INDEX idx_payment_order_status ON "Payment"("orderId", "status");

CREATE TABLE "AuditLog" (
  "id"        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId"    UUID REFERENCES "User"("id") ON DELETE SET NULL,
  "action"    audit_action NOT NULL,
  "ip"        TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_action_created ON "AuditLog"("action", "createdAt");
CREATE INDEX idx_audit_user_created ON "AuditLog"("userId", "createdAt");

-- Triggers: maintain timestamps and computed fields
CREATE OR REPLACE FUNCTION set_updated_at() RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = now();
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_user_updated BEFORE UPDATE ON "User" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_product_updated BEFORE UPDATE ON "Product" FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_address_updated BEFORE UPDATE ON "Address" FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Ensure subtotal equals unitPrice * quantity
CREATE OR REPLACE FUNCTION set_orderitem_subtotal() RETURNS TRIGGER AS $$
BEGIN
  NEW."subtotal" := ROUND((NEW."unitPrice" * NEW."quantity")::numeric, 2);
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_orderitem_subtotal
  BEFORE INSERT OR UPDATE ON "OrderItem"
  FOR EACH ROW EXECUTE FUNCTION set_orderitem_subtotal();

-- Auto-set paidAt when status transitions to PAID
CREATE OR REPLACE FUNCTION set_order_paid_at() RETURNS TRIGGER AS $$
BEGIN
  IF NEW."status" = 'PAID' AND OLD."status" <> 'PAID' AND NEW."paidAt" IS NULL THEN
    NEW."paidAt" := now();
  END IF;
  RETURN NEW;
END; $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_order_paid_at
  BEFORE UPDATE ON "Order"
  FOR EACH ROW EXECUTE FUNCTION set_order_paid_at();

-- Password hash length guard
ALTER TABLE "User" ADD CONSTRAINT chk_user_password_len CHECK (char_length("passwordHash") >= 60);

-- Order subtotal consistency
ALTER TABLE "Order"
  ADD CONSTRAINT chk_order_total_nonnegative CHECK ("total" >= 0),
  ADD CONSTRAINT chk_order_total_currency CHECK ("currency" ~ '^[A-Z]{3}$');

ALTER TABLE "OrderItem"
  ADD CONSTRAINT chk_orderitem_subtotal_calc CHECK ("subtotal" = ROUND(("unitPrice" * "quantity")::numeric, 2));
