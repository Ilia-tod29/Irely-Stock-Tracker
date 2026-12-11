import { Timestamp } from 'firebase/firestore';
import { generateReport, getSellsForReport } from './reportsService';
import { getSells } from './firebaseService';
import { Sell } from '../utils/interfaces';

jest.mock('./firebaseService', () => ({ getSells: jest.fn() }));

const mockedGetSells = getSells as jest.MockedFunction<typeof getSells>;

const sell = (id: string, date: Date, price = 10): Sell =>
  ({ id, itemName: 'Камион', price, soldBy: 'Ани', date: Timestamp.fromDate(date) });

const report = (date: Date, issueDate: Date) =>
  ({ date: Timestamp.fromDate(date), issueDate: Timestamp.fromDate(issueDate) });

const ids = (sells: Sell[]) => sells.map(sell => sell.id);

describe('getSellsForReport', () => {
  const sells = [
    sell('11 Dec morning', new Date(2026, 11, 11, 9)),
    sell('11 Dec evening', new Date(2026, 11, 11, 23, 59, 30)),
    sell('11 Nov', new Date(2026, 10, 11, 9)),
    sell('11 Dec last year', new Date(2025, 11, 11, 9)),
    sell('10 Dec', new Date(2026, 11, 10, 9)),
    sell('12 Dec', new Date(2026, 11, 12, 9)),
  ];

  it('counts only the sales of the report day, not those of the same day in other months', () => {
    const forDay = report(new Date(2026, 11, 11, 14), new Date(2026, 11, 12, 10));
    expect(ids(getSellsForReport(sells, forDay))).toEqual(['11 Dec morning', '11 Dec evening']);
  });

  it('leaves out sales made after the report was issued', () => {
    const issuedAtNoon = report(new Date(2026, 11, 11, 8), new Date(2026, 11, 11, 12));
    expect(ids(getSellsForReport(sells, issuedAtNoon))).toEqual(['11 Dec morning']);
  });
});

describe('generateReport', () => {
  it('sums the prices of the report day, returns included', async () => {
    mockedGetSells.mockResolvedValue([
      sell('sale', new Date(2026, 11, 11, 9), 30),
      sell('return', new Date(2026, 11, 11, 10), -10),
      sell('11 Nov', new Date(2026, 10, 11, 9), 100),
    ]);

    const generated = await generateReport(new Date(2026, 11, 11, 14), 'Ани');
    expect(generated.profit).toBe(20);
    expect(generated.issuedBy).toBe('Ани');
    expect(generated.date.toDate()).toEqual(new Date(2026, 11, 11, 14));
  });
});
