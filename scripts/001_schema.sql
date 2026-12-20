-- Idempotent: safe to run on a fresh database AND on an existing RigMarket database.

CREATE TABLE IF NOT EXISTS "user" (
  "id" text PRIMARY KEY,
  "name" text NOT NULL,
  "email" text NOT NULL UNIQUE,
  "emailVerified" boolean NOT NULL DEFAULT false,
  "image" text,
  "role" text NOT NULL DEFAULT 'user',
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'user';
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "phone" text;
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "idImageId" text;

CREATE TABLE IF NOT EXISTS "session" (
  "id" text PRIMARY KEY,
  "expiresAt" timestamp NOT NULL,
  "token" text NOT NULL UNIQUE,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now(),
  "ipAddress" text,
  "userAgent" text,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
  "id" text PRIMARY KEY,
  "accountId" text NOT NULL,
  "providerId" text NOT NULL,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamp,
  "refreshTokenExpiresAt" timestamp,
  "scope" text,
  "password" text,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "verification" (
  "id" text PRIMARY KEY,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expiresAt" timestamp NOT NULL,
  "createdAt" timestamp DEFAULT now(),
  "updatedAt" timestamp DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "listings" (
  "id" serial PRIMARY KEY,
  "userId" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL,
  "category" text NOT NULL,
  "brand" text,
  "condition" text NOT NULL DEFAULT 'used',
  "price" integer NOT NULL,
  "imageUrl" text,
  "location" text,
  "contactPhone" text,
  "status" text NOT NULL DEFAULT 'pending',
  "adminNote" text,
  "recommendedPrice" integer,
  "reviewedAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "stock" integer NOT NULL DEFAULT 1;
-- Seller's asking price (before commission). Old ads keep their current price as-is, no retroactive commission.
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "sellerPrice" integer;
UPDATE "listings" SET "sellerPrice" = "price" WHERE "sellerPrice" IS NULL;

CREATE TABLE IF NOT EXISTS "images" (
  "id" text PRIMARY KEY,
  "userId" text NOT NULL,
  "kind" text NOT NULL,
  "mimeType" text NOT NULL,
  "data" bytea NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "payment_methods" (
  "id" serial PRIMARY KEY,
  "code" text NOT NULL UNIQUE,
  "nameEn" text NOT NULL,
  "nameAr" text NOT NULL,
  "instructionsEn" text NOT NULL DEFAULT '',
  "instructionsAr" text NOT NULL DEFAULT '',
  "accountDetails" text NOT NULL DEFAULT '',
  "requiresReference" boolean NOT NULL DEFAULT false,
  "enabled" boolean NOT NULL DEFAULT true,
  "sortOrder" integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "orders" (
  "id" serial PRIMARY KEY,
  "userId" text NOT NULL,
  "fullName" text NOT NULL,
  "phone" text NOT NULL,
  "city" text NOT NULL,
  "address" text NOT NULL,
  "notes" text,
  "paymentMethodCode" text NOT NULL,
  "paymentMethodName" text NOT NULL,
  "paymentReference" text,
  "paymentStatus" text NOT NULL DEFAULT 'unpaid',
  "status" text NOT NULL DEFAULT 'placed',
  "total" integer NOT NULL,
  "createdAt" timestamp NOT NULL DEFAULT now(),
  "updatedAt" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "order_items" (
  "id" serial PRIMARY KEY,
  "orderId" integer NOT NULL REFERENCES "orders"("id") ON DELETE CASCADE,
  "listingId" integer,
  "sellerId" text,
  "title" text NOT NULL,
  "price" integer NOT NULL,
  "quantity" integer NOT NULL,
  "imageUrl" text
);

ALTER TABLE "order_items" ADD COLUMN IF NOT EXISTS "sellerUnitPrice" integer;
UPDATE "order_items" SET "sellerUnitPrice" = "price" WHERE "sellerUnitPrice" IS NULL;

CREATE TABLE IF NOT EXISTS "settings" (
  "key" text PRIMARY KEY,
  "value" text NOT NULL,
  "updatedAt" timestamp NOT NULL DEFAULT now()
);
INSERT INTO "settings" ("key","value") VALUES ('commission_rate','1.5') ON CONFLICT ("key") DO NOTHING;

CREATE INDEX IF NOT EXISTS "orders_user_idx" ON "orders" ("userId");
CREATE INDEX IF NOT EXISTS "order_items_order_idx" ON "order_items" ("orderId");
CREATE INDEX IF NOT EXISTS "listings_status_idx" ON "listings" ("status");

-- Default payment methods. The admin edits/enables/disables these in Admin > Payments.
-- Account details are intentionally empty: the admin must enter the real wallet / account numbers.
INSERT INTO "payment_methods" ("code","nameEn","nameAr","instructionsEn","instructionsAr","requiresReference","enabled","sortOrder") VALUES
 ('cod','Cash on delivery','الدفع عند الاستلام','Pay in cash when your order arrives.','ادفع نقدًا عند وصول طلبك.',false,true,1),
 ('vodafone-cash','Vodafone Cash','فودافون كاش','Send the order total to the wallet shown below, then upload a screenshot of the transfer.','حوّل إجمالي الطلب إلى المحفظة الموضحة أدناه، ثم ارفع صورة (سكرين شوت) لإيصال التحويل.',true,true,2),
 ('instapay','InstaPay','إنستا باي','Send the order total to the InstaPay address shown below, then upload a screenshot of the transfer.','حوّل إجمالي الطلب إلى عنوان إنستا باي الموضح أدناه، ثم ارفع صورة (سكرين شوت) لإيصال التحويل.',true,true,3),
 ('bank-transfer','Bank transfer','تحويل بنكي','Transfer the order total to the bank account shown below, then upload a screenshot of the transfer.','حوّل إجمالي الطلب إلى الحساب البنكي الموضح أدناه، ثم ارفع صورة (سكرين شوت) لإيصال التحويل.',true,false,4)
ON CONFLICT ("code") DO NOTHING;

-- ===== Update: discounts, primary admin, email verification codes =====

-- Discounts: when set, the ad is on sale. originalSellerPrice = the seller's price before the discount,
-- originalPrice = the public (with commission) price before the discount, shown struck through.
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "originalSellerPrice" integer;
ALTER TABLE "listings" ADD COLUMN IF NOT EXISTS "originalPrice" integer;

-- Primary admin ("owner"): the only admin who can promote accounts to admin.
-- The first (oldest) admin that exists today becomes the owner. Safe to run again: it only runs if there is no owner yet.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "isOwner" boolean NOT NULL DEFAULT false;
UPDATE "user" SET "isOwner" = true
WHERE "id" = (SELECT "id" FROM "user" WHERE "role" = 'admin' ORDER BY "createdAt" ASC LIMIT 1)
  AND NOT EXISTS (SELECT 1 FROM "user" WHERE "isOwner" = true);

-- Accounts that already exist were created before verification existed: do not lock them out.
-- (Only runs once, the first time this table is created.)
DO $$
BEGIN
  IF to_regclass('public.email_codes') IS NULL THEN
    UPDATE "user" SET "emailVerified" = true WHERE "emailVerified" = false;
  END IF;
END $$;

-- One-time email verification codes (stored hashed, never in clear text).
CREATE TABLE IF NOT EXISTS "email_codes" (
  "email" text PRIMARY KEY,
  "codeHash" text NOT NULL,
  "expiresAt" timestamp NOT NULL,
  "attempts" integer NOT NULL DEFAULT 0,
  "sentAt" timestamp NOT NULL DEFAULT now(),
  "windowStart" timestamp NOT NULL DEFAULT now(),
  "sentInWindow" integer NOT NULL DEFAULT 1
);

-- ===== Update: payment screenshot instead of a reference number =====
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "paymentProofImageId" text;
-- Fix the old wording in existing payment methods (only that phrase; other admin edits are kept).
UPDATE "payment_methods" SET
  "instructionsEn" = replace(replace("instructionsEn", 'enter the transaction reference', 'upload a screenshot of the transfer'), 'enter the transfer reference', 'upload a screenshot of the transfer'),
  "instructionsAr" = replace(replace("instructionsAr", 'اكتب رقم العملية المرجعي', 'ارفع صورة (سكرين شوت) لإيصال التحويل'), 'اكتب رقم التحويل المرجعي', 'ارفع صورة (سكرين شوت) لإيصال التحويل');
ALTER TABLE "orders" ADD COLUMN IF NOT EXISTS "paymentRejectReason" text;

-- ===== Update: in-site notifications =====
CREATE TABLE IF NOT EXISTS "notifications" (
  "id" serial PRIMARY KEY,
  "userId" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "kind" text NOT NULL,            -- 'admin' | 'pay' | 'rejected'
  "body" text NOT NULL DEFAULT '',
  "orderId" integer,
  "dedupeKey" text UNIQUE,         -- stops the same reminder twice a day
  "readAt" timestamp,
  "createdAt" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "notifications_user_idx" ON "notifications" ("userId", "createdAt");

-- ===== Update: login / sign-up rate limiting (used by better-auth) =====
CREATE TABLE IF NOT EXISTS "rateLimit" (
  "id" text PRIMARY KEY,
  "key" text NOT NULL,
  "count" integer NOT NULL,
  "lastRequest" bigint NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "rateLimit_key_idx" ON "rateLimit" ("key");

-- ===== Update: faster browsing / filtering =====
CREATE INDEX IF NOT EXISTS "listings_status_reviewed_idx" ON "listings" ("status", "reviewedAt");
CREATE INDEX IF NOT EXISTS "listings_status_category_idx" ON "listings" ("status", "category");
