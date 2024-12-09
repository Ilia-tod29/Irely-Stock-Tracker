import React, { useEffect, useState } from 'react';
import CSS from "csstype";
import ItemCard from '../components/ItemCard';
import { Item, HomeProps } from '../utils/interfaces';
import { addSell, deleteItem, getItems, updateItem } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';
import { ToastContainer } from 'react-toastify';
import { Timestamp } from 'firebase/firestore';

const wrapperStyle: CSS.Properties = {
    display: 'flex',
    flexWrap: "wrap",
    flexDirection: 'row',
    justifyContent: "center"
};

const Home: React.FC<HomeProps> = ({ user }) => {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems: () => Promise<Item[]> = async () => {
    const dbItems = await getItems();
    setItems(dbItems.sort((a, b) => a.serialNumber - b.serialNumber));
    return dbItems;
  }

  const handleSell = async (id: string) => {
    try {
      const updatedItems = items.map(item => item.id === id ? { ...item, availableSamples: item.availableSamples - 1 } : item);
      const currentItem = items.find(item => item.id === id);
      currentItem!.availableSamples -= 1;

      await updateItem(currentItem!);

      const currentTime = Timestamp.fromDate(new Date());

      await addSell({
        date: currentTime,
        itemName: currentItem!.name,
        price: currentItem!.price,
        soldBy: user.name,
      })
      showNotification('success', `Успешно продаден продукт: ${currentItem?.name}`);

      setItems(updatedItems);
    } catch(error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
  };

  const handleUndoSale = async (id: string) => {
    if (window.confirm('Сигурни ли сте, че искате да отмените последната продажба?')) {
      try {
        const updatedItems = items.map(item => item.id === id ? { ...item, availableSamples: item.availableSamples + 1 } : item)
        const currentItem = items.find(item => item.id === id);
        currentItem!.availableSamples += 1;
  
        await updateItem(currentItem!);

        const currentTime = Timestamp.fromDate(new Date());

        await addSell({
          date: currentTime,
          itemName: currentItem!.name,
          price: -currentItem!.price,
          soldBy: user.name,
        })
  
        showNotification('success', `Успешнa отмяна на продаден продукт: ${currentItem?.name}`);

        setItems(updatedItems);
      } catch(error) {
        showNotification('error', formNotificationErrorMessage(error));
      }
    }
  };

  const handleDelete = async (id: string) => {
    const currentItem = items.find(item => item.id === id);
    if (window.confirm(`Сигурни ли сте, че искате да премахнете продукт: ${currentItem?.name}?`)) {
      try {
        const updatedItems = items.filter(item => item.id !== id)

        await deleteItem(id);

        showNotification('success', `Успешно премахнат продукт: ${currentItem?.name}`);

        setItems(updatedItems);
      } catch(error) {
        showNotification('error', formNotificationErrorMessage(error));
      }
    }
  };

  return (
    <div style={wrapperStyle}>
      {items.map(item => (
        <ItemCard key={item.id} 
                  user={user}
                  item={item} 
                  handleSell={handleSell} 
                  handleUndoSale={handleUndoSale} 
                  handleDelete={handleDelete}
                  fetchItems={fetchItems} />
      ))}
      <ToastContainer />
    </div>
  );
};

export default Home;
