// apps/api/prisma/seed.ts
import { PrismaClient, UserRole, Plan } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Iniciando seed...');

  // 1. Tenant
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'demo-tenant' },
    update: {},
    create: {
      name: 'Demo Tenant',
      slug: 'demo-tenant',
      plan: Plan.PRO,
      settings: { currency: 'USD', timezone: 'America/Mexico_City' },
    },
  });

  // 2. Admin
  const adminPassword = await bcrypt.hash('admin123', 10);
  await prisma.user.upsert({
    where: { tenantId_email: { tenantId: tenant.id, email: 'admin@demo.com' } },
    update: {},
    create: {
      tenantId: tenant.id,
      email: 'admin@demo.com',
      passwordHash: adminPassword,
      role: UserRole.ADMIN,

    },
  });

  // 3. Brands (4)
  const brands = await Promise.all([
    prisma.brand.upsert({ where: { id: 'brand-1' }, update: {}, create: { id: 'brand-1', tenantId: tenant.id, name: 'Nike' } }),
    prisma.brand.upsert({ where: { id: 'brand-2' }, update: {}, create: { id: 'brand-2', tenantId: tenant.id, name: 'Adidas' } }),
    prisma.brand.upsert({ where: { id: 'brand-3' }, update: {}, create: { id: 'brand-3', tenantId: tenant.id, name: 'Puma' } }),
    prisma.brand.upsert({ where: { id: 'brand-4' }, update: {}, create: { id: 'brand-4', tenantId: tenant.id, name: 'Reebok' } }),
  ]);

  // 4. Categorías (3 principales + 1 sub)
  const electronics = await prisma.category.upsert({
    where: { id: 'cat-electronics' },
    update: {},
    create: { id: 'cat-electronics', tenantId: tenant.id, name: 'Electrónicos' },
  });

  const clothing = await prisma.category.upsert({
    where: { id: 'cat-clothing' },
    update: {},
    create: { id: 'cat-clothing', tenantId: tenant.id, name: 'Ropa' },
  });

  const sports = await prisma.category.upsert({
    where: { id: 'cat-sports' },
    update: {},
    create: { id: 'cat-sports', tenantId: tenant.id, name: 'Deportes', parentId: clothing.id },
  });

  // 5. Productos (50 exactos)
  const products = [
    // Nike (10)
    { sku: 'NIK-001', name: 'Nike Air Max 270', price: 150, cost: 80, brand: 0, cat: sports.id },
    { sku: 'NIK-002', name: 'Nike Revolution 6', price: 65, cost: 35, brand: 0, cat: sports.id },
    { sku: 'NIK-003', name: 'Nike Dri-FIT T-Shirt', price: 30, cost: 12, brand: 0, cat: clothing.id },
    { sku: 'NIK-004', name: 'Nike Pro Shorts', price: 35, cost: 15, brand: 0, cat: clothing.id },
    { sku: 'NIK-005', name: 'Nike Heritage Waistpack', price: 25, cost: 10, brand: 0, cat: sports.id },
    { sku: 'NIK-006', name: 'Nike Pegasus 40', price: 130, cost: 70, brand: 0, cat: sports.id },
    { sku: 'NIK-007', name: 'Nike Yoga Mat', price: 45, cost: 20, brand: 0, cat: sports.id },
    { sku: 'NIK-008', name: 'Nike Resistance Bands', price: 25, cost: 10, brand: 0, cat: sports.id },
    { sku: 'NIK-009', name: 'Nike Water Bottle', price: 20, cost: 8, brand: 0, cat: sports.id },
    { sku: 'NIK-010', name: 'Nike Gym Bag', price: 55, cost: 25, brand: 0, cat: sports.id },

    // Adidas (10)
    { sku: 'ADI-001', name: 'Adidas Ultraboost 22', price: 180, cost: 90, brand: 1, cat: sports.id },
    { sku: 'ADI-002', name: 'Adidas Stan Smith', price: 85, cost: 40, brand: 1, cat: sports.id },
    { sku: 'ADI-003', name: 'Adidas Originals Hoodie', price: 65, cost: 28, brand: 1, cat: clothing.id },
    { sku: 'ADI-004', name: 'Adidas Tiro Track Pants', price: 45, cost: 20, brand: 1, cat: clothing.id },
    { sku: 'ADI-005', name: 'Adidas Classic Backpack', price: 40, cost: 18, brand: 1, cat: sports.id },
    { sku: 'ADI-006', name: 'Adidas Gazelle', price: 90, cost: 45, brand: 1, cat: sports.id },
    { sku: 'ADI-007', name: 'Adidas Dumbbell Set', price: 85, cost: 42, brand: 1, cat: sports.id },
    { sku: 'ADI-008', name: 'Adidas Yoga Block', price: 15, cost: 6, brand: 1, cat: sports.id },
    { sku: 'ADI-009', name: 'Adidas Socks Pack', price: 18, cost: 7, brand: 1, cat: clothing.id },
    { sku: 'ADI-010', name: 'Adidas Cap', price: 22, cost: 9, brand: 1, cat: clothing.id },

    // Puma (10)
    { sku: 'PUM-001', name: 'Puma RS-X3', price: 110, cost: 55, brand: 2, cat: sports.id },
    { sku: 'PUM-002', name: 'Puma Cali Star', price: 80, cost: 38, brand: 2, cat: sports.id },
    { sku: 'PUM-003', name: 'Puma Essentials Logo Tee', price: 25, cost: 10, brand: 2, cat: clothing.id },
    { sku: 'PUM-004', name: 'Puma Performance Shorts', price: 30, cost: 14, brand: 2, cat: clothing.id },
    { sku: 'PUM-005', name: 'Puma Phase Backpack', price: 35, cost: 16, brand: 2, cat: sports.id },
    { sku: 'PUM-006', name: 'Puma Running Belt', price: 20, cost: 8, brand: 2, cat: sports.id },
    { sku: 'PUM-007', name: 'Puma Foam Roller', price: 30, cost: 14, brand: 2, cat: sports.id },
    { sku: 'PUM-008', name: 'Puma Jump Rope', price: 15, cost: 6, brand: 2, cat: sports.id },
    { sku: 'PUM-009', name: 'Puma Headband', price: 12, cost: 5, brand: 2, cat: sports.id },
    { sku: 'PUM-010', name: 'Puma Gloves', price: 25, cost: 11, brand: 2, cat: sports.id },

    // Reebok (10)
    { sku: 'REB-001', name: 'Reebok Nano X2', price: 130, cost: 65, brand: 3, cat: sports.id },
    { sku: 'REB-002', name: 'Reebok Club C 85', price: 75, cost: 35, brand: 3, cat: sports.id },
    { sku: 'REB-003', name: 'Reebok Training Tee', price: 28, cost: 12, brand: 3, cat: clothing.id },
    { sku: 'REB-004', name: 'Reebok Workout Shorts', price: 32, cost: 15, brand: 3, cat: clothing.id },
    { sku: 'REB-005', name: 'Reebok Active Bag', price: 38, cost: 18, brand: 3, cat: sports.id },
    { sku: 'REB-006', name: 'Reebok Kettlebell 8kg', price: 45, cost: 22, brand: 3, cat: sports.id },
    { sku: 'REB-007', name: 'Reebok Mat', price: 35, cost: 16, brand: 3, cat: sports.id },
    { sku: 'REB-008', name: 'Reebok Bottle', price: 18, cost: 8, brand: 3, cat: sports.id },
    { sku: 'REB-009', name: 'Reebok Towel', price: 22, cost: 10, brand: 3, cat: sports.id },
    { sku: 'REB-010', name: 'Reebok Straps', price: 15, cost: 7, brand: 3, cat: sports.id },

    // Electrónicos (10)
    { sku: 'ELE-001', name: 'Smart Watch Pro', price: 199, cost: 100, brand: 0, cat: electronics.id },
    { sku: 'ELE-002', name: 'Heart Rate Monitor', price: 65, cost: 32, brand: 1, cat: electronics.id },
    { sku: 'ELE-003', name: 'Bluetooth Earbuds', price: 85, cost: 42, brand: 2, cat: electronics.id },
    { sku: 'ELE-004', name: 'Fitness Tracker', price: 55, cost: 27, brand: 3, cat: electronics.id },
    { sku: 'ELE-005', name: 'Smart Scale', price: 75, cost: 38, brand: 0, cat: electronics.id },
    { sku: 'ELE-006', name: 'GPS Watch', price: 250, cost: 125, brand: 1, cat: electronics.id },
    { sku: 'ELE-007', name: 'Wireless Headphones', price: 120, cost: 60, brand: 2, cat: electronics.id },
    { sku: 'ELE-008', name: 'Action Camera', price: 300, cost: 150, brand: 3, cat: electronics.id },
    { sku: 'ELE-009', name: 'Massage Gun', price: 150, cost: 75, brand: 0, cat: electronics.id },
    { sku: 'ELE-010', name: 'Smart Band', price: 45, cost: 22, brand: 1, cat: electronics.id },
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { sku: p.sku },
      update: {},
      create: {
        tenantId: tenant.id,
        sku: p.sku,
        name: p.name,
        price: p.price,
        cost: p.cost,
        brandId: brands[p.brand].id,
        categoryId: p.cat,
        description: `Producto: ${p.name}`,
      },
    });
  }

  console.log(`✅ Seed completado: 1 tenant, 1 admin, 4 brands, 3 categorías, ${products.length} productos`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });