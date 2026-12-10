import React from 'react';
import { act, render, screen } from '@testing-library/react';
import { CurrencyProvider, useCurrency } from './CurrencyContext';

const Probe: React.FC<{ amountEur: number }> = ({ amountEur }) => {
  const { currency, setCurrency, formatAmount, toEur } = useCurrency();
  return (
    <>
      <span data-testid="currency">{currency}</span>
      <span data-testid="amount">{formatAmount(amountEur)}</span>
      <span data-testid="to-eur">{toEur(10)}</span>
      <button onClick={() => setCurrency('BGN')}>BGN</button>
    </>
  );
};

// Intl puts a no-break space before the currency symbol.
const text = (testId: string) => screen.getByTestId(testId).textContent?.replace(/ /g, ' ');

describe('CurrencyProvider', () => {
  beforeEach(() => localStorage.clear());

  it('defaults to euro and shows amounts unconverted', () => {
    render(<CurrencyProvider><Probe amountEur={5} /></CurrencyProvider>);
    expect(text('currency')).toBe('EUR');
    expect(text('amount')).toBe('5,00 €');
  });

  it('shows the original leva price of an amount converted to euro', () => {
    localStorage.setItem('currency', 'BGN');
    render(<CurrencyProvider><Probe amountEur={10 / 1.95583} /></CurrencyProvider>);
    expect(text('amount')).toBe('10,00 лв.');
    expect(Number(text('to-eur'))).toBeCloseTo(10 / 1.95583, 10);
  });

  it('remembers the chosen currency in localStorage', () => {
    render(<CurrencyProvider><Probe amountEur={1} /></CurrencyProvider>);
    act(() => screen.getByText('BGN').click());
    expect(text('currency')).toBe('BGN');
    expect(localStorage.getItem('currency')).toBe('BGN');
  });

  it('ignores an unknown stored value', () => {
    localStorage.setItem('currency', 'USD');
    render(<CurrencyProvider><Probe amountEur={1} /></CurrencyProvider>);
    expect(text('currency')).toBe('EUR');
  });
});
