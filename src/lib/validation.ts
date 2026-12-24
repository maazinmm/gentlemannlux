import { z } from 'zod';

export const signupSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  marketingOptIn: z.boolean().optional().default(false),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(40).default('Home'),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  line1: z.string().trim().min(3).max(160),
  line2: z.string().trim().max(160).optional().nullable(),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional().nullable(),
  postalCode: z.string().trim().max(30).optional().nullable(),
  country: z.string().trim().min(2).max(80),
  isDefault: z.boolean().optional().default(false),
});

export const cartItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(20),
  customMeasurementsJson: z.string().max(1000).optional().nullable(),
});

export const checkoutSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
        customMeasurementsJson: z.string().max(1000).optional().nullable(),
      })
    )
    .min(1, 'Your bag is empty'),
  shippingAddress: z.object({
    fullName: z.string().trim().min(2),
    phone: z.string().trim().min(6),
    line1: z.string().trim().min(3),
    line2: z.string().trim().optional().nullable(),
    city: z.string().trim().min(2),
    state: z.string().trim().optional().nullable(),
    postalCode: z.string().trim().optional().nullable(),
    country: z.string().trim().min(2),
  }),
  shippingMethod: z.enum(['STANDARD', 'EXPRESS', 'DHL_WORLDWIDE']).default('STANDARD'),
  paymentProvider: z.enum(['STRIPE', 'PAYSTACK', 'FLUTTERWAVE']).default('STRIPE'),
  currency: z.enum(['USD', 'EUR', 'GBP', 'GHS', 'NGN', 'ZAR', 'KES']).default('USD'),
  promoCode: z.string().trim().max(40).optional().nullable(),
  orderNotes: z.string().trim().max(600).optional().nullable(),
});

export const productVariantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2).max(60),
  size: z.string().trim().min(1).max(30),
  color: z.string().trim().min(1).max(50),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#000000'),
  stockCount: z.number().int().min(0).default(0),
  lowStockThreshold: z.number().int().min(0).default(5),
  costPriceCents: z.number().int().min(0).default(0),
  retailPriceCents: z.number().int().min(100),
  compareAtPriceCents: z.number().int().min(0).optional().nullable(),
});

export const productCreateSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(160).optional(),
  subtitle: z.string().trim().max(200).optional().nullable(),
  description: z.string().trim().min(10).max(4000),
  fabricOrigin: z.string().trim().min(2).max(120),
  careInstructions: z.string().trim().max(500).optional().nullable(),
  status: z.enum(['ACTIVE', 'DRAFT', 'ARCHIVED']).default('ACTIVE'),
  featured: z.boolean().default(false),
  isBespokeAvailable: z.boolean().default(false),
  leadTimeDays: z.number().int().min(1).max(90).default(3),
  categoryId: z.string().min(1),
  collectionId: z.string().optional().nullable(),
  images: z
    .array(
      z.object({
        url: z.string().min(1),
        alt: z.string().min(1).max(200),
      })
    )
    .min(1, 'At least one product image is required'),
  variants: z.array(productVariantInputSchema).min(1, 'At least one SKU variant is required'),
});

export const reviewCreateSchema = z.object({
  authorName: z.string().trim().min(2).max(80).optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2).max(120),
  body: z.string().trim().min(8).max(1200),
});

export const returnRequestSchema = z.object({
  type: z.enum(['RETURN', 'EXCHANGE']).default('RETURN'),
  reason: z.string().trim().min(4).max(300),
  notes: z.string().trim().max(600).optional().nullable(),
});

export const stockAdjustSchema = z.object({
  delta: z.number().int().min(-10000).max(10000).optional(),
  newStock: z.number().int().min(0).max(100000).optional(),
  reason: z.string().trim().min(2).max(200),
});

export const promoCreateSchema = z.object({
  code: z.string().trim().min(3).max(40).toUpperCase(),
  description: z.string().trim().max(200).optional().nullable(),
  discountType: z.enum(['PERCENTAGE', 'FIXED_CENTS']),
  discountValue: z.number().int().min(1),
  minOrderCents: z.number().int().min(0).default(0),
  maxUses: z.number().int().min(1).optional().nullable(),
  active: z.boolean().default(true),
});
