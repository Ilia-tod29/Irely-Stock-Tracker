import React from 'react';
import { addItem } from '../services/firebaseService';
import ItemForm from '../components/ItemForm';
import { Item } from '../utils/interfaces';
import { toast } from 'react-toastify';
import { formNotificationErrorMessage, getDefaultItem } from '../utils/utils';

const AddStock: React.FC = () => {
  const handleSubmit = async (item: Item) => {
    try {
      const newItem = {
          capacity: item.capacity,
          availableSamples: item.availableSamples,
          image: item.image,
          name: item.name,
          price: item.price,
          serialNumber: item.serialNumber,
      }
      await addItem(newItem);
      toast.success(`Продукт: ${item.name} беше успешно добавен.`, {
          position: "top-center",
      });
    } catch(error) {
        const errorMessage = formNotificationErrorMessage(error);
        toast.error(errorMessage, {
            position: "top-center",
        });
    }
  }

  return (
    <ItemForm formName='Добавяне на артикул' handleClose={undefined} submitData={handleSubmit} defaultItem={getDefaultItem()}/>
  );
};

export default AddStock;