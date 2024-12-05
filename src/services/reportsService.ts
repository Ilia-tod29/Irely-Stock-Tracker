import { Timestamp } from 'firebase/firestore';
import { Report, Sell } from '../utils/interfaces';
import { getSells } from './firebaseService';

export const generateReport = async (date: Date, user: string): Promise<Report> => {
  try {
    const searchDate = date.toDateString();
    let sells: Sell[] = await getSells();

    sells = sells.filter((sell) => {
        const sellDate = new Date(sell.date.seconds * 1000).toDateString();
        return sellDate === searchDate;
    });
    const totalProfit = sells.reduce((sum, sell) => sum + sell.price, 0);

    const report: Report = {
      id: '',
      date: Timestamp.fromDate(date),
      issueDate: Timestamp.fromDate(new Date()),
      profit: totalProfit,
      issuedBy: user,
    };

    return report;
  } catch (error) {
    throw error;
  }
};
