import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Timestamp } from 'firebase/firestore';
import Sells from './ Sells';
import { CurrencyProvider } from '../context/CurrencyContext';
import { getSells, getSellsInRange } from '../services/firebaseService';
import { Sell } from '../utils/interfaces';

// This Jest version ignores package "exports" and loads the ES module build of date-fns/locale,
// which it cannot parse. The CommonJS build is the same locale.
jest.mock('date-fns/locale', () => jest.requireActual('date-fns/locale/bg.cjs'));
jest.mock('../services/firebaseService', () => ({ getSells: jest.fn(), getSellsInRange: jest.fn(), deleteSell: jest.fn() }));

const mockedGetSells = getSells as jest.MockedFunction<typeof getSells>;
const mockedGetSellsInRange = getSellsInRange as jest.MockedFunction<typeof getSellsInRange>;

const sell = (id: string, date: Date, price: number): Sell =>
  ({ id, itemName: 'Камион', price, soldBy: 'Ани', date: Timestamp.fromDate(date) });

const user = { name: 'Ани', isAdmin: false, email: '', isLogged: true };

// Intl puts a no-break space before the currency symbol.
const textOf = (element: HTMLElement) => element.textContent?.replace(/ /g, ' ');

describe('Sells', () => {
  beforeEach(() => localStorage.clear());

  it('shows the sells of every date, newest first, with "Всички"', async () => {
    mockedGetSellsInRange.mockResolvedValue([]);
    mockedGetSells.mockResolvedValue([
      sell('old', new Date(2021, 11, 11, 10), 10),
      sell('new', new Date(2025, 5, 1, 10), 20),
    ]);
    render(<CurrencyProvider><Sells user={user} /></CurrencyProvider>);
    // The buttons are hidden from the page while the loader covers it.
    fireEvent.click(await screen.findByRole('button', { name: 'Всички' }));
    expect(mockedGetSellsInRange).toHaveBeenCalledTimes(1);

    expect(await screen.findByText('Всички дати')).toBeInTheDocument();
    const dayHeaders = await screen.findAllByText(/\d{4}/, { selector: 'p' });
    expect(dayHeaders.map(textOf).filter(text => /2021|2025/.test(text ?? ''))).toEqual([
      expect.stringContaining('2025'),
      expect.stringContaining('2021'),
    ]);
    expect(textOf(screen.getByText(/^30,00/))).toBe('30,00 €');
  });
});
