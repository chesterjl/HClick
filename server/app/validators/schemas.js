// server/app/validators/schemas.js
// All request-body schemas in one place. zod strips unknown fields by default,
// so clients can never set fields we didn't list (role, isActive, imageUrl, soldBy...).

const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

// multipart/form-data sends booleans as strings: z.coerce.boolean() would turn "false" into true
const boolish = z.union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')]);

const email = z.string().trim().toLowerCase().max(254).pipe(z.email()); // add .max(254)

// Person names: start with a letter; only letters, spaces and . ' ’ - (no digits or symbols)
const personName = z.string().trim().min(2).max(100)
  .regex(/^\p{L}[\p{L} .'’-]*$/u, "Name can only contain letters, spaces and . ' -");
const optionalPersonName = z.union([personName, z.literal('')]).optional(); // '' lets the form clear the field
// PH mobile only. Accepts 9XXXXXXXXX, 09XXXXXXXXX or +639XXXXXXXXX; stored as +639XXXXXXXXX. '' clears the field.
const PH_MOBILE = /^(\+63|0)?9\d{9}$/;
const compact = (v) => v.replace(/[\s-]/g, '');
const phone = z.string().trim()
  .refine((v) => v === '' || PH_MOBILE.test(compact(v)), 'Enter a valid Philippine mobile number (e.g. +63 917 123 4567)')
  .transform((v) => (v === '' ? '' : `+63${compact(v).replace(/^(\+63|0)/, '')}`));

const MAX_MONEY = 10_000_000;
const MAX_STOCK = 1_000_000;

const DAY_MS = 24 * 60 * 60 * 1000;

// Money: 0..MAX_MONEY with at most 2 decimals (rejects 12.345)
const twoDecimals = (v) => Math.round(v * 100) / 100 === v;
const money = z.number().min(0).max(MAX_MONEY).refine(twoDecimals, 'Use at most 2 decimal places');

// Brand/category/company names: need at least one letter (so "123" is rejected),
// only safe punctuation, extra spaces collapsed. "3M", "A4Tech", "RAM (DDR5)" still pass.
const catalogName = (max) => z.string().trim()
  .min(2, 'Name must be at least 2 characters').max(max)
  .regex(/\p{L}/u, 'Name must include at least one letter, not only numbers')
  .regex(/^[\p{L}\p{N}][\p{L}\p{N} .&'’()\/,+!-]*$/u, "Name can only contain letters, numbers, spaces and . & ' ( ) / , + ! -")
  .transform((s) => s.replace(/\s+/g, ' '));

// Dates arrive as YYYY-MM-DD (UTC midnight), so one day of slack covers Manila time (UTC+8)
const purchaseDate = z.coerce.date().refine((d) => d.getTime() <= Date.now() + DAY_MS, 'Purchase date cannot be in the future');
const expectedDate = z.coerce.date().refine((d) => d.getTime() >= Date.now() - DAY_MS, 'Expected date cannot be in the past');

// ---- Auth / Users ----
const password = z.string().min(8).max(72) // bcrypt ignores bytes after 72
  .regex(/[A-Za-z]/, 'Password must include a letter')
  .regex(/\d/, 'Password must include a number');  
const passwordsMatch = [(d) => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] }];

// Owner creates staff accounts. There is no "role" field on purpose: the service always sets staff.
const createUser = z.object({
  name: personName,
  email,
  password,
  confirmPassword: z.string(),
}).refine(...passwordsMatch);

const resetPassword = z.object({ password, confirmPassword: z.string() }).refine(...passwordsMatch);

const changePassword = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: password,
  confirmPassword: z.string(),
})
  .refine((d) => d.newPassword === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
  .refine((d) => d.newPassword !== d.currentPassword, { message: 'New password must be different', path: ['newPassword'] });

const login = z.object({
  email,
  password: z.string().min(1).max(72),
});

// ---- Category ----
const category = z.object({ name: catalogName(50) });

// ---- Brand ----
const brand = z.object({ name: catalogName(80) });

// ---- Supplier ----
const supplier = z.object({
  name: catalogName(120),
  contactPerson: optionalPersonName,
  email: z.union([email, z.literal('')]).optional(),
  phone: phone.optional(),
  address: z.string().trim().max(200).optional(),
  isActive: boolish.optional(),
});

// ---- Product (multipart: numbers arrive as strings, so coerce) ----
const productBase = z.object({
  categoryId: objectId,
  brandId: objectId,
  supplierId: z.union([objectId, z.literal('')]).optional(),
  name: z.string().trim().min(1).max(120).regex(/\p{L}/u, 'Product name must include at least one letter'),
  sku: z.string().trim().min(1).max(50).toUpperCase()
  .regex(/^[a-z0-9][a-z0-9._\/ -]*$/i, 'SKU can only contain letters, numbers and . _ - /'),
  description: z.string().trim().max(1000).optional(),
  stock: z.coerce.number().int().min(0).max(MAX_STOCK).default(0),
  reorderLevel: z.coerce.number().int().min(0).max(MAX_STOCK).optional(),
  costPrice: z.coerce.number().min(0).max(MAX_MONEY).refine(twoDecimals, 'Use at most 2 decimal places'),
  price: z.coerce.number().positive().max(MAX_MONEY).refine(twoDecimals, 'Use at most 2 decimal places'),
  isActive: boolish.optional(),
});

// Stock changes only through purchases and sales, so "stock" is not editable here
const productUpdate = productBase.omit({ stock: true }).partial();

// ---- Purchase / Sale ----
const purchase = z.object({
  supplierId: objectId,
  referenceNo: z.string().trim().min(1).max(50).regex(/^[A-Za-z0-9._\/ -]+$/, 'Invalid reference number').optional(),
  purchaseDate: purchaseDate.optional(),
  notes: z.string().trim().max(500).optional(),
  items: z.array(z.object({
    productId: objectId,
    quantity: z.number().int().min(1).max(100000),
    unitCost: money,
  })).min(1).max(100),
});

const optionalCustomerName = z.union([catalogName(100), z.literal('')]).optional();
const sale = z.object({
  customerName: optionalCustomerName,
  paymentMethod: z.enum(['cash', 'card', 'gcash', 'bank']).optional(),
  items: z.array(z.object({
    productId: objectId,
    quantity: z.number().int().min(1).max(100000),
  })).min(1).max(100),
});

// ---- Preorder / Sale return ----
const preorder = z.object({
  supplierId: objectId,
  expectedDate: expectedDate.optional(),
  notes: z.string().trim().max(500).optional(),
  items: z.array(z.object({
    productId: objectId,
    quantity: z.number().int().min(1).max(100000),
    unitCost: money,
  })).min(1).max(100),
});
// "pending" is the starting state only; received/cancelled are final
const preorderStatus = z.object({ status: z.enum(['received', 'cancelled']) });

const saleReturn = z.object({
  reason: z.string().trim().max(200).optional(),
  restock: z.boolean().default(true),
  items: z.array(z.object({
    productId: objectId,
    quantity: z.number().int().min(1).max(100000),
  })).min(1).max(100),
});

const userStatus = z.object({
  isActive: z.boolean(),
  reason: z.string().trim().max(200).optional(),
});

// ---- Query strings (list routes) ----
// Rejects arrays (?search=a&search=b) and objects (?search[$ne]=x) before they reach a service.
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const listQuery = z.object({
  page: z.coerce.number().int().min(1).max(100000).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  search: z.string().trim().max(100).optional(),
  categoryId: objectId.optional(),
  brandId: objectId.optional(),
  supplierId: objectId.optional(),
  lowStock: z.enum(['true', 'false']).optional(),
  status: z.enum(['active', 'inactive', 'pending', 'received', 'cancelled', 'in', 'low', 'out']).optional(),
  paymentMethod: z.enum(['cash', 'card', 'gcash', 'bank']).optional(),
  entity: z.enum(['product', 'category', 'brand', 'supplier', 'user', 'preorder', 'purchase', 'sale']).optional(),
  from: day.optional(),
  to: day.optional(),
});

const stockAdjustment = z.object({
  change: z.number().int().min(-MAX_STOCK).max(MAX_STOCK).refine((v) => v !== 0, 'Change cannot be 0'),
  reason: z.enum(['damaged', 'lost', 'found', 'recount', 'other']),
  note: z.string().trim().max(200).optional(),
}).refine((d) => d.reason !== 'other' || d.note, { message: 'Add a note when the reason is "other"', path: ['note'] });

const updateProfile = z.object({ name: personName, phone: phone.optional() });
const userRole = z.object({ role: z.enum(['staff', 'manager']) });
module.exports = {
  createUser, resetPassword, changePassword, login, category, brand, supplier,
  productCreate: productBase, productUpdate, stockAdjustment, updateProfile, userRole,
  purchase, sale, userStatus, preorder, preorderStatus, saleReturn, listQuery
};