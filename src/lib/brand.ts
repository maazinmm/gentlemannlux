export const BRAND_CONFIG = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'ATELIER NOIR',
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || 'African Heritage. Architectural Form.',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
  supportEmail: 'concierge@ateliernoir.luxury',
  defaultCurrency: (process.env.NEXT_PUBLIC_DEFAULT_CURRENCY || 'USD') as CurrencyCode,
  studios: ['Accra', 'Lagos', 'London', 'Paris'],
} as const;

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'GHS' | 'NGN' | 'ZAR' | 'KES';

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  name: string;
  rateFromUSD: number;
  decimals: number;
  flag: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', rateFromUSD: 1, decimals: 0, flag: 'US' },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', rateFromUSD: 0.92, decimals: 0, flag: 'EU' },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', rateFromUSD: 0.79, decimals: 0, flag: 'GB' },
  GHS: { code: 'GHS', symbol: '₵', name: 'Ghanaian Cedi', rateFromUSD: 15.4, decimals: 0, flag: 'GH' },
  NGN: { code: 'NGN', symbol: '₦', name: 'Nigerian Naira', rateFromUSD: 1580, decimals: 0, flag: 'NG' },
  ZAR: { code: 'ZAR', symbol: 'R', name: 'South African Rand', rateFromUSD: 18.2, decimals: 0, flag: 'ZA' },
  KES: { code: 'KES', symbol: 'KSh', name: 'Kenyan Shilling', rateFromUSD: 129, decimals: 0, flag: 'KE' },
};

export const CURRENCY_LIST = Object.values(CURRENCIES);

export interface ShippingMethod {
  id: 'STANDARD' | 'EXPRESS' | 'DHL_WORLDWIDE';
  name: string;
  carrier: string;
  eta: string;
  baseCentsUSD: number;
  freeThresholdCentsUSD: number | null;
  description: string;
}

export const SHIPPING_METHODS: ShippingMethod[] = [
  {
    id: 'STANDARD',
    name: 'Complimentary Atelier Courier',
    carrier: 'Atelier Logistics',
    eta: '5–8 business days',
    baseCentsUSD: 0,
    freeThresholdCentsUSD: 0,
    description: 'Signature archival garment box with full tracking.',
  },
  {
    id: 'EXPRESS',
    name: 'Express Air Priority',
    carrier: 'DHL Express',
    eta: '2–4 business days',
    baseCentsUSD: 2500,
    freeThresholdCentsUSD: 100000,
    description: 'Priority customs clearance across Africa, UK & EU.',
  },
  {
    id: 'DHL_WORLDWIDE',
    name: 'DHL Worldwide White-Glove',
    carrier: 'DHL Express Worldwide',
    eta: '1–3 business days',
    baseCentsUSD: 4500,
    freeThresholdCentsUSD: null,
    description: 'Door-to-door insured air express with duty pre-calculation.',
  },
];

export const FABRIC_ORIGINS = [
  'Kente — Kumasi, Ghana',
  'Kente — Bonwire, Ghana',
  'Adire — Abeokuta, Nigeria',
  'Ankara Jacquard — Lagos, Nigeria',
  'Bogolan — Bamako, Mali',
  'Bogolan — Ségou, Mali',
  'Aso-Oke & Wool-Silk — Lagos / Accra',
  'Organic Cotton-Linen — Dakar, Senegal',
  'Leathercraft — Nairobi, Kenya',
  'Leather & Brass — Cape Town, South Africa',
  'Dry-Hand Linen — Marrakech, Morocco',
];

export const COUNTRIES = [
  'Ghana',
  'Nigeria',
  'South Africa',
  'Kenya',
  'Senegal',
  'Morocco',
  'United Kingdom',
  'United States',
  'France',
  'Germany',
  'Switzerland',
  'Canada',
  'United Arab Emirates',
];
