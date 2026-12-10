import React from 'react';
import { render, screen } from '@testing-library/react';
import PriceList from './PriceList';
import { CurrencyProvider } from '../context/CurrencyContext';
import { getItems } from '../services/firebaseService';
import { Item } from '../utils/interfaces';

jest.mock('../services/firebaseService', () => ({ getItems: jest.fn() }));

const mockedGetItems = getItems as jest.MockedFunction<typeof getItems>;

const item = (fields: Partial<Item>): Item => ({
  id: fields.name ?? '',
  name: '',
  image: 'https://example.com/photo.jpg',
  availableSamples: 0,
  capacity: 0,
  warehouseCapacity: 0,
  price: 0,
  serialNumber: 0,
  ...fields,
});

// Intl puts a no-break space before the currency symbol.
const rowTexts = async () =>
  (await screen.findAllByRole('listitem')).map(row => row.textContent?.replace(/\u00a0/g, ' '));

describe('PriceList', () => {
  beforeEach(() => localStorage.clear());

  it('lists every item by serial number with its name and price', async () => {
    mockedGetItems.mockResolvedValue([
      item({ name: 'Влакче', price: 12.5, serialNumber: 2 }),
      item({ name: 'Камион', price: 30, serialNumber: 1 }),
    ]);
    render(<CurrencyProvider><PriceList /></CurrencyProvider>);
    expect(await rowTexts()).toEqual(['Камион30,00 €', 'Влакче12,50 €']);
  });

  it('shows prices in the chosen currency', async () => {
    localStorage.setItem('currency', 'BGN');
    mockedGetItems.mockResolvedValue([item({ name: 'Камион', price: 10 / 1.95583 })]);
    render(<CurrencyProvider><PriceList /></CurrencyProvider>);
    expect(await rowTexts()).toEqual(['Камион10,00 лв.']);
  });

  it('says so when there are no items', async () => {
    mockedGetItems.mockResolvedValue([]);
    render(<CurrencyProvider><PriceList /></CurrencyProvider>);
    expect(await screen.findByText('Няма стоки.')).toBeInTheDocument();
  });
});
