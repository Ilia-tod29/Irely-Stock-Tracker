import React, { useEffect, useState } from 'react';
import { Box, Typography } from '@mui/material';
import { ToastContainer } from 'react-toastify';
import Loader from '../components/Loader';
import { Item } from '../utils/interfaces';
import { getItems } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';
import { useCurrency } from '../context/CurrencyContext';

const THUMBNAIL_SIZE = 64;

const rowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 2,
  p: 1.5,
  '& + &': { borderTop: '1px solid', borderColor: 'divider' },
};

// Every item on one row each, with a small photo, its name and its price, so prices are easy to check on a phone.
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
    <Box sx={{ maxWidth: 600, mx: 'auto', px: 2, pb: 3 }}>
      <Typography variant="h4" component="h1" sx={{ textAlign: 'center', my: 3 }}>
        Ценоразпис
      </Typography>
      {!isFetchRunning && items.length === 0 && (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center' }}>
          Няма стоки.
        </Typography>
      )}
      {items.length > 0 && (
        <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, backgroundColor: 'white', borderRadius: 2, boxShadow: 1 }}>
          {items.map(item => (
            <Box component="li" key={item.id} sx={rowStyle}>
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
