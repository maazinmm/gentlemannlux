import type { Metadata } from 'next';
import './globals.css';
import { BRAND_CONFIG } from '@/lib/brand';
import { AuthProvider } from '@/contexts/AuthContext';
import { CurrencyProvider } from '@/contexts/CurrencyContext';
import { CartProvider } from '@/contexts/CartContext';
import { AppChrome } from '@/components/layout/AppChrome';

export const metadata: Metadata = {
  title: {
    default: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    template: `%s · ${BRAND_CONFIG.name}`,
  },
  description:
    'Contemporary African luxury fashion house crafting architectural Kente tailoring, Adire linen, Bogolan outerwear, and bespoke ceremonial essentials.',
  metadataBase: new URL(BRAND_CONFIG.siteUrl),
  openGraph: {
    title: `${BRAND_CONFIG.name} — ${BRAND_CONFIG.tagline}`,
    description: 'Stark monochrome editorial tailoring rooted in Ghanaian, Nigerian, and Malian textile mastery.',
    type: 'website',
    locale: 'en_US',
    siteName: BRAND_CONFIG.name,
    images: [{ url: '/images/hero-campaign.jpg', width: 1600, height: 900, alt: BRAND_CONFIG.name }],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-white text-noir-ink min-h-screen flex flex-col">
        <CurrencyProvider>
          <AuthProvider>
            <CartProvider>
              <AppChrome>{children}</AppChrome>
            </CartProvider>
          </AuthProvider>
        </CurrencyProvider>
      </body>
    </html>
  );
}
