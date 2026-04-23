-- CreateTable
CREATE TABLE "Wishlist" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT,
    "userId" TEXT,
    "productId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Wishlist_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Wishlist_sessionId_key" ON "Wishlist"("sessionId");

-- CreateIndex
CREATE INDEX "idx_wishlist_session" ON "Wishlist"("sessionId");

-- CreateIndex
CREATE INDEX "idx_wishlist_user" ON "Wishlist"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "idx_wishlist_session_product" ON "Wishlist"("sessionId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "idx_wishlist_user_product" ON "Wishlist"("userId", "productId");

-- AddForeignKey
ALTER TABLE "Wishlist" ADD CONSTRAINT "Wishlist_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Wishlist" ADD CONSTRAINT "Wishlist_productId_fkey" FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE CASCADE ON UPDATE CASCADE;
