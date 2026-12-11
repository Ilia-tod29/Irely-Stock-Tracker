import { isSameDay } from 'date-fns';
import { Timestamp } from 'firebase/firestore';
import { Report, Sell } from '../utils/interfaces';
import { getSells } from './firebaseService';

// The sales a report counts: those of the day it is for, made before it was issued.
// Its profit is their sum, and the report lists them.
export const getSellsForReport = (sells: Sell[], report: Pick<Report, 'date' | 'issueDate'>) =>
  sells.filter(sell =>
    isSameDay(sell.date.toDate(), report.date.toDate()) && sell.date.toMillis() <= report.issueDate.toMillis());

export const generateReport = async (date: Date, user: string): Promise<Report> => {
  const sells: Sell[] = await getSells();
  const dates = { date: Timestamp.fromDate(date), issueDate: Timestamp.now() };

  return {
    id: '',
    ...dates,
    profit: getSellsForReport(sells, dates).reduce((sum, sell) => sum + sell.price, 0),
    issuedBy: user,
  };
};
