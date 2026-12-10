import React, { createContext, ReactNode, useContext, useMemo, useState } from 'react';
import { Currency } from '../utils/interfaces';
import { BGN_PER_EUR } from '../utils/constants';

const STORAGE_KEY = 'currency';
const DEFAULT_CURRENCY: Currency = 'EUR';

interface CurrencyContextValue {
  currency: Currency,
  setCurrency: (currency: Currency) => void,
  // Amounts in the database are in euro; these convert to and from the selected currency.
  fromEur: (amountEur: number) => number,
  toEur: (amount: number) => number,
  // Formats an amount in euro in the selected currency, e.g. "5,11 €" or "10,00 лв.".
  formatAmount: (amountEur: number) => string,
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

// Storage access throws when the browser blocks it, so fall back to the default.
const readStoredCurrency = (): Currency => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'EUR' || stored === 'BGN' ? stored : DEFAULT_CURRENCY;
  } catch {
    return DEFAULT_CURRENCY;
  }
};

const storeCurrency = (currency: Currency) => {
  try {
    localStorage.setItem(STORAGE_KEY, currency);
  } catch {
    // The choice still applies until the page is reloaded.
  }
};

export const CurrencyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currency, setCurrencyState] = useState<Currency>(readStoredCurrency);

  const value = useMemo<CurrencyContextValue>(() => {
    const rate = currency === 'BGN' ? BGN_PER_EUR : 1;
    const formatter = new Intl.NumberFormat('bg-BG', { style: 'currency', currency });
    return {
      currency,
      setCurrency: (newCurrency: Currency) => {
        setCurrencyState(newCurrency);
        storeCurrency(newCurrency);
      },
      fromEur: (amountEur: number) => amountEur * rate,
      toEur: (amount: number) => amount / rate,
      formatAmount: (amountEur: number) => formatter.format(amountEur * rate),
    };
  }, [currency]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used inside CurrencyProvider');
  }
  return context;
};
