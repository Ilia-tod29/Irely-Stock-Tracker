import React from 'react';
import { addItem } from '../services/firebaseService';
import ItemForm from '../components/ItemForm';
import { Item } from '../utils/interfaces';
import { formNotificationErrorMessage, getDefaultItem, showNotification } from '../utils/utils';

const AddStock: React.FC = () => {
  const handleSubmit = async (item: Item) => {
    try {
      const newItem = {
          capacity: item.capacity,
          warehouseCapacity: item.warehouseCapacity,
          availableSamples: item.availableSamples,
          image: item.image,
          name: item.name,
          price: item.price,
          serialNumber: item.serialNumber,
      }
      await addItem(newItem);
      showNotification('success', `Продукт: ${item.name} беше успешно добавен.`);
    } catch(error) {
        showNotification('error', formNotificationErrorMessage(error));
    }
  }

  return (
    <ItemForm formName='Добавяне на артикул' handleClose={undefined} submitData={handleSubmit} defaultItem={getDefaultItem()}/>
  );
};

export default AddStock;