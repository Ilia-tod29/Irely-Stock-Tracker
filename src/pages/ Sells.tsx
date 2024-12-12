import React, { useEffect, useState } from 'react';
import { HomeProps, Sell } from '../utils/interfaces';
import { ToastContainer } from 'react-toastify';
import SellList from '../components/SellsList';
import { deleteSell, getSells } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';
import Loader from '../components/Loader';


const Sells: React.FC<HomeProps> = ({ user }) => {
  const [sells, setSells] = useState<Sell[]>([]);
  const [isFetchRunning, setIsFetchRunning] = useState(false);

  useEffect(() => {
    fetchSells();
  }, []);

  const fetchSells = async () => {
    setIsFetchRunning(true);
    try {
        const sells = await getSells();
        setSells(sells.sort((a, b) => b.date.seconds - a.date.seconds));
    } catch (error) {
        showNotification('error', formNotificationErrorMessage(error));
    }
    setIsFetchRunning(false);
  }

  const handleDelete = async (sellId: string) => {
    if (window.confirm('Сигурни ли сте, че искате да изтриете тази продажба?')) {
        try {
            await deleteSell(sellId);
            setSells(sells.filter(sell => sell.id !== sellId));
        } catch (error) {
            showNotification('error', formNotificationErrorMessage(error));
        }
    }
  }

  return (
    <div>
        <SellList user={user} sells={sells} handleDelete={handleDelete}/>
        <ToastContainer />
        <Loader isLoading={isFetchRunning}></Loader>
    </div>
  );
};

export default Sells;
