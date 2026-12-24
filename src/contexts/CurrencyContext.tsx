'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { BRAND_CONFIG, CURRENCIES, CurrencyCode } from '@/lib/brand';
import { formatMoneyFromCents } from '@/lib/utils';

interface CurrencyContextValue {
  currency: CurrencyCode;
  setCurrency: (code: CurrencyCode) => void;
  format: (centsUSD: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | undefined>(undefined);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<CurrencyCode>(BRAND_CONFIG.defaultCurrency);

  useEffect(() => {
    const saved = localStorage.getItem('an_currency');
    if (saved && saved in CURRENCIES) {
      setCurrencyState(saved as CurrencyCode);
    }
  }, []);

  const setCurrency = (code: CurrencyCode) => {
    setCurrencyState(code);
    localStorage.setItem('an_currency', code);
  };

  const format = (centsUSD: number) => formatMoneyFromCents(centsUSD, currency);

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, format }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  const ctx = useContext(CurrencyContext);
  if (!ctx) throw new Error('useCurrency must be used within CurrencyProvider');
  return ctx;
}
