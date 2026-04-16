ALTER TABLE "Tenant" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Brand" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Category" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Product" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockEntry" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StockMovement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AuditLog" ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation ON "User" USING ("tenantId" = current_setting('app.current_tenant', true)::text);
CREATE POLICY tenant_isolation ON "Brand" USING ("tenantId" = current_setting('app.current_tenant', true)::text);
CREATE POLICY tenant_isolation ON "Category" USING ("tenantId" = current_setting('app.current_tenant', true)::text);
CREATE POLICY tenant_isolation ON "Product" USING ("tenantId" = current_setting('app.current_tenant', true)::text);
CREATE POLICY tenant_isolation ON "StockEntry" USING ("tenantId" = current_setting('app.current_tenant', true)::text);
CREATE POLICY tenant_isolation ON "StockMovement" USING ("tenantId" = current_setting('app.current_tenant', true)::text);
CREATE POLICY tenant_isolation ON "AuditLog" USING ("tenantId" = current_setting('app.current_tenant', true)::text);
