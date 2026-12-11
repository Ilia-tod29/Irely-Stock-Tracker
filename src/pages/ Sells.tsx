import React, { useEffect, useMemo, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { endOfDay, startOfDay } from 'date-fns';
import { HomeProps, Period, Sell } from '../utils/interfaces';
import { ToastContainer } from 'react-toastify';
import SellList from '../components/SellsList';
import { deleteSell, getSells, getSellsInRange } from '../services/firebaseService';
import { formatPeriod, formNotificationErrorMessage, showNotification } from '../utils/utils';
import { useCurrency } from '../context/CurrencyContext';
import Loader from '../components/Loader';
import PeriodFilter from '../components/PeriodFilter';

const wrapperStyle = {
    p: 2,
    m: 2,
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
};

const summaryCardStyle = {
    flex: 1,
    maxWidth: 220,
    p: 2,
    borderRadius: '10px',
    border: '1px solid #E0E0E0',
    textAlign: 'center',
};

const Sells: React.FC<HomeProps> = ({ user }) => {
  const [sells, setSells] = useState<Sell[]>([]);
  const [isFetchRunning, setIsFetchRunning] = useState(false);
  const { formatAmount } = useCurrency();
  // null shows sells of all dates.
  const [period, setPeriod] = useState<Period | null>(() => [new Date(), new Date()]);

  const fromTime = period ? startOfDay(period[0]).getTime() : null;
  const toTime = period ? endOfDay(period[1]).getTime() : null;

  useEffect(() => {
    // A slower response for an earlier period must not overwrite the current one.
    let isCurrent = true;
    const fetchSells = async () => {
      setIsFetchRunning(true);
      try {
        const fetchedSells: Sell[] = fromTime !== null && toTime !== null
          ? await getSellsInRange(new Date(fromTime), new Date(toTime))
          // Newest first, the same as the sells of a period.
          : (await getSells()).sort((a, b) => b.date.seconds - a.date.seconds);
        if (isCurrent) setSells(fetchedSells);
      } catch (error) {
        if (isCurrent) showNotification('error', formNotificationErrorMessage(error));
      }
      if (isCurrent) setIsFetchRunning(false);
    };
    fetchSells();
    return () => { isCurrent = false; };
  }, [fromTime, toTime]);

  const summary = useMemo(() => sells.reduce((acc, sell) => ({
    // An undone sale is stored as a sell with a negative price, so it cancels one sale.
    count: acc.count + (sell.price < 0 ? -1 : 1),
    revenue: acc.revenue + sell.price,
  }), { count: 0, revenue: 0 }), [sells]);

  const handleDelete = async (sellId: string) => {
    if (window.confirm('Сигурни ли сте, че искате да изтриете тази продажба?')) {
        try {
            await deleteSell(sellId);
            setSells(currentSells => currentSells.filter(sell => sell.id !== sellId));
        } catch (error) {
            showNotification('error', formNotificationErrorMessage(error));
        }
    }
  };

  return (
    <div>
      <Box sx={wrapperStyle}>
        <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mb: 2 }}>
            Продажби
        </Typography>
        <PeriodFilter period={period} onChange={setPeriod} allowAll sx={{ mb: 3 }} />
        <Box sx={{ display: 'flex', justifyContent: 'center', gap: 2, mb: 2 }}>
            <Box sx={summaryCardStyle}>
              <Typography variant="body2" color="text.secondary">Продажби</Typography>
              <Typography variant="h5"><strong>{summary.count}</strong></Typography>
            </Box>
            <Box sx={summaryCardStyle}>
              <Typography variant="body2" color="text.secondary">Оборот</Typography>
              <Typography variant="h5"><strong>{formatAmount(summary.revenue)}</strong></Typography>
            </Box>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            {period ? formatPeriod(period) : 'Всички дати'}
        </Typography>
        {!isFetchRunning && <SellList user={user} sells={sells} handleDelete={handleDelete} />}
      </Box>
      <ToastContainer />
      <Loader isLoading={isFetchRunning}></Loader>
    </div>
  );
};

export default Sells;
