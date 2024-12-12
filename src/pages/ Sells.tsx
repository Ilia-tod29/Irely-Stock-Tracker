import React, { useEffect, useState } from 'react';
import { HomeProps, Sell } from '../utils/interfaces';
import { ToastContainer } from 'react-toastify';
import SellList from '../components/SellsList';
import { deleteSell, getSells } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';


const Sells: React.FC<HomeProps> = ({ user }) => {
  const [sells, setSells] = useState<Sell[]>([]);

  useEffect(() => {
    fetchSells();
  }, []);

  const fetchSells = async () => {
    try {
        const sells = await getSells();
        setSells(sells.sort((a, b) => b.date.seconds - a.date.seconds));
    } catch (error) {
        showNotification('error', formNotificationErrorMessage(error));
    }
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
    </div>
  );
};

export default Sells;
