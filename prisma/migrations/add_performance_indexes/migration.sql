-- Performance indexes for CAP-BROS
-- Run: npx prisma migrate dev --name add_performance_indexes

-- Full-text search indexes for product search
CREATE INDEX IF NOT EXISTS idx_product_name_gin ON "Product" USING GIN (to_tsvector('english', name));
CREATE INDEX IF NOT EXISTS idx_product_description_gin ON "Product" USING GIN (to_tsvector('english', description));

-- Composite indexes for filtered searches
CREATE INDEX IF NOT EXISTS idx_product_category_active ON "Product"("category", "isActive");
CREATE INDEX IF NOT EXISTS idx_product_category_price ON "Product"("category", price) WHERE "isActive" = true;
CREATE INDEX IF NOT EXISTS idx_product_slug_active ON "Product"(slug, "isActive") WHERE "isActive" = true;

-- Bestseller/New/Limited flags
CREATE INDEX IF NOT EXISTS idx_product_bestseller ON "Product"(id) WHERE "isBestseller" = true;
CREATE INDEX IF NOT EXISTS idx_product_new ON "Product"(id) WHERE "isNew" = true;
CREATE INDEX IF NOT EXISTS idx_product_limited ON "Product"(id) WHERE "isLimited" = true;

-- Inventory optimization (now per variant)
CREATE INDEX IF NOT EXISTS idx_inventory_variant ON "Inventory"("variantId", quantity);

-- Product Variant indexes
CREATE INDEX IF NOT EXISTS idx_variant_product_active ON "ProductVariant"("productId", "isActive");
CREATE INDEX IF NOT EXISTS idx_variant_color_size ON "ProductVariant"("productId", color, size);

-- Cart performance
CREATE INDEX IF NOT EXISTS idx_cart_items_product ON "CartItem"("productId");
CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON "CartItem"("cartId");
CREATE INDEX IF NOT EXISTS idx_cart_items_variant ON "CartItem"("variantId");

-- Order analytics
CREATE INDEX IF NOT EXISTS idx_order_status_date ON "Order"("status", "placedAt");
CREATE INDEX IF NOT EXISTS idx_order_user_status ON "Order"("userId", "status");

-- Audit log cleanup
CREATE INDEX IF NOT EXISTS idx_audit_created ON "AuditLog"("createdAt");
CREATE INDEX IF NOT EXISTS idx_audit_action ON "AuditLog"(action, "createdAt");

-- Reviews performance
CREATE INDEX IF NOT EXISTS idx_review_product_rating ON "Review"("productId", rating);
CREATE INDEX IF NOT EXISTS idx_review_user ON "Review"("userId");

-- Wishlist performance
CREATE INDEX IF NOT EXISTS idx_wishlist_user ON "Wishlist"("userId");
CREATE INDEX IF NOT EXISTS idx_wishlist_product ON "Wishlist"("productId");

-- Payment tracking
CREATE INDEX IF NOT EXISTS idx_payment_order ON "Payment"("orderId", status);

-- Update statistics for query planner
ANALYZE "Product";
ANALYZE "Cart";
ANALYZE "CartItem";
ANALYZE "Order";
ANALYZE "OrderItem";
ANALYZE "Inventory";
ANALYZE "AuditLog";
ANALYZE "Review";
ANALYZE "Wishlist";
ANALYZE "Payment";
ANALYZE "ProductVariant";