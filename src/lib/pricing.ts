import { CURRENCIES, CurrencyCode, SHIPPING_METHODS } from './brand';
import { prisma } from './db';

export interface PricedLineItem {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  size: string;
  color: string;
  imageUrl: string | null;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
  stockCount: number;
  customMeasurementsJson?: string | null;
}

export interface ServerOrderQuote {
  items: PricedLineItem[];
  subtotalCents: number;
  discountCents: number;
  shippingCents: number;
  taxDutyCents: number;
  totalCents: number;
  appliedPromo: { code: string; description: string | null; discountType: string; discountValue: number } | null;
  promoError: string | null;
  currency: CurrencyCode;
  exchangeRate: number;
}

const TAX_DUTY_RATE_BY_COUNTRY: Record<string, number> = {
  Ghana: 0.05,
  Nigeria: 0.075,
  'South Africa': 0.15,
  Kenya: 0.16,
  'United Kingdom': 0.12,
  'United States': 0.08,
  France: 0.14,
  Germany: 0.14,
  Switzerland: 0.08,
};

export async function calculateServerQuote(params: {
  lines: Array<{ variantId: string; quantity: number; customMeasurementsJson?: string | null }>;
  shippingMethodId?: string;
  country?: string;
  promoCode?: string | null;
  currency?: string;
}): Promise<ServerOrderQuote> {
  const currencyCode = (params.currency && params.currency in CURRENCIES ? params.currency : 'USD') as CurrencyCode;
  const currencyMeta = CURRENCIES[currencyCode];

  if (!params.lines.length) {
    return {
      items: [],
      subtotalCents: 0,
      discountCents: 0,
      shippingCents: 0,
      taxDutyCents: 0,
      totalCents: 0,
      appliedPromo: null,
      promoError: null,
      currency: currencyCode,
      exchangeRate: currencyMeta.rateFromUSD,
    };
  }

  const variantIds = Array.from(new Set(params.lines.map((l) => l.variantId)));
  const dbVariants = await prisma.productVariant.findMany({
    where: { id: { in: variantIds } },
    include: {
      product: {
        include: {
          images: { orderBy: { sortOrder: 'asc' }, take: 1 },
        },
      },
    },
  });

  const variantMap = new Map(dbVariants.map((v) => [v.id, v]));
  const pricedItems: PricedLineItem[] = [];

  for (const line of params.lines) {
    const v = variantMap.get(line.variantId);
    if (!v || v.product.status !== 'ACTIVE') {
      throw new Error(`One or more items in your bag are no longer available.`);
    }
    const qty = Math.max(1, Math.min(20, Math.floor(line.quantity)));
    pricedItems.push({
      variantId: v.id,
      productId: v.product.id,
      productName: v.product.name,
      productSlug: v.product.slug,
      sku: v.sku,
      size: v.size,
      color: v.color,
      imageUrl: v.product.images[0]?.url ?? null,
      unitPriceCents: v.retailPriceCents,
      quantity: qty,
      lineTotalCents: v.retailPriceCents * qty,
      stockCount: v.stockCount,
      customMeasurementsJson: line.customMeasurementsJson ?? null,
    });
  }

  const subtotalCents = pricedItems.reduce((sum, item) => sum + item.lineTotalCents, 0);

  let discountCents = 0;
  let appliedPromo: ServerOrderQuote['appliedPromo'] = null;
  let promoError: string | null = null;

  if (params.promoCode && params.promoCode.trim()) {
    const code = params.promoCode.trim().toUpperCase();
    const promo = await prisma.promoCode.findUnique({ where: { code } });
    if (!promo || !promo.active) {
      promoError = 'Promo code not recognized or inactive.';
    } else if (promo.expiresAt && promo.expiresAt < new Date()) {
      promoError = 'This promo code has expired.';
    } else if (promo.maxUses !== null && promo.usedCount >= promo.maxUses) {
      promoError = 'This promo code has reached its redemption limit.';
    } else if (subtotalCents < promo.minOrderCents) {
      promoError = `Minimum order of $${(promo.minOrderCents / 100).toFixed(0)} required for ${promo.code}.`;
    } else {
      discountCents =
        promo.discountType === 'PERCENTAGE'
          ? Math.round((subtotalCents * promo.discountValue) / 100)
          : Math.min(promo.discountValue, subtotalCents);
      appliedPromo = {
        code: promo.code,
        description: promo.description,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
      };
    }
  }

  const discountedSubtotal = Math.max(0, subtotalCents - discountCents);
  const shippingMethod =
    SHIPPING_METHODS.find((m) => m.id === params.shippingMethodId) ?? SHIPPING_METHODS[0];
  const shippingCents =
    shippingMethod.freeThresholdCentsUSD !== null && discountedSubtotal >= shippingMethod.freeThresholdCentsUSD
      ? 0
      : shippingMethod.baseCentsUSD;

  const dutyRate = (params.country && TAX_DUTY_RATE_BY_COUNTRY[params.country]) || 0.08;
  const taxDutyCents = Math.round(discountedSubtotal * dutyRate);
  const totalCents = discountedSubtotal + shippingCents + taxDutyCents;

  return {
    items: pricedItems,
    subtotalCents,
    discountCents,
    shippingCents,
    taxDutyCents,
    totalCents,
    appliedPromo,
    promoError,
    currency: currencyCode,
    exchangeRate: currencyMeta.rateFromUSD,
  };
}
