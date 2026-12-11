import React, { useEffect, useState } from 'react';
import { Box, Theme, Typography } from '@mui/material';
import { ToastContainer } from 'react-toastify';
import Loader from '../components/Loader';
import { Item } from '../utils/interfaces';
import { getItems } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';
import { useCurrency } from '../context/CurrencyContext';

// Smaller on a phone, so the name and the price keep their room.
const THUMBNAIL_SIZE = { xs: 80, md: 96 };

// One item a row on a phone; three a row on a computer.
const listStyle = {
  listStyle: 'none',
  p: 0,
  m: 0,
  backgroundColor: 'white',
  borderRadius: 2,
  boxShadow: 1,
  display: 'grid',
  gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
};

// Lines between the items: between rows, and on a computer also between the three columns.
const itemStyle = (theme: Theme) => ({
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  p: 1.5,
  '& + &': { borderTop: '1px solid', borderColor: 'divider' },
  [theme.breakpoints.up('md')]: {
    '&:nth-of-type(-n+3)': { borderTop: 'none' },
    '&:not(:nth-of-type(3n+1))': { borderLeft: '1px solid', borderColor: 'divider' },
  },
});

// Every item with a small photo, its name and its price, so prices are easy to check on a phone.
// On a computer the list takes the whole width.
const PriceList: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [isFetchRunning, setIsFetchRunning] = useState(false);
  const { formatAmount } = useCurrency();

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setIsFetchRunning(true);
    try {
      const dbItems = await getItems();
      // The same order as on the home page.
      setItems(dbItems.sort((a, b) => a.serialNumber - b.serialNumber));
    } catch (error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
    setIsFetchRunning(false);
  };

  return (
    <Box sx={{ maxWidth: { xs: 600, md: 'none' }, mx: 'auto', px: { xs: 2, md: 3 }, pb: 3 }}>
      <Typography variant="h4" component="h1" sx={{ textAlign: 'center', my: 3 }}>
        Ценоразпис
      </Typography>
      {!isFetchRunning && items.length === 0 && (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center' }}>
          Няма стоки.
        </Typography>
      )}
      {items.length > 0 && (
        <Box component="ul" sx={listStyle}>
          {items.map(item => (
            <Box component="li" key={item.id} sx={itemStyle}>
              <Box component="img"
                src={item.image}
                alt=""
                loading="lazy"
                sx={{ width: THUMBNAIL_SIZE, height: THUMBNAIL_SIZE, objectFit: 'cover', borderRadius: 1, flexShrink: 0, backgroundColor: '#EEEEEE' }} />
              <Typography variant="body1" sx={{ flexGrow: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                {item.name}
              </Typography>
              <Typography variant="body1" sx={{ fontWeight: 'bold', fontSize: '1.1rem', whiteSpace: 'nowrap' }}>
                {formatAmount(item.price)}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
      <Loader isLoading={isFetchRunning}></Loader>
      <ToastContainer />
    </Box>
  );
};

export default PriceList;
