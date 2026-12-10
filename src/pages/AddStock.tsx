import React, { useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import { addItem, getNextSerialNumber } from '../services/firebaseService';
import ItemForm from '../components/ItemForm';
import Loader from '../components/Loader';
import { Item } from '../utils/interfaces';
import { formNotificationErrorMessage, getDefaultItem, showNotification } from '../utils/utils';

const DEFAULT_WAREHOUSE_CAPACITY = 100;

const AddStock: React.FC = () => {
  // What the form starts with and goes back to: the next free serial number and the usual stock.
  const [startingItem, setStartingItem] = useState<Item | null>(null);
  // Changing it remounts the form, so after each added item it shows the new serial number.
  const [formKey, setFormKey] = useState(0);

  useEffect(() => {
    prepareForm();
  }, []);

  const prepareForm = async () => {
    let serialNumber = getDefaultItem().serialNumber;
    try {
      serialNumber = await getNextSerialNumber();
    } catch(error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
    setStartingItem({ ...getDefaultItem(), serialNumber, warehouseCapacity: DEFAULT_WAREHOUSE_CAPACITY });
    setFormKey(key => key + 1);
  }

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
      await prepareForm();
    } catch(error) {
        showNotification('error', formNotificationErrorMessage(error));
    }
  }

  // The toasts live outside the form, so remounting it does not wipe the "added" message.
  return (
    <>
      {startingItem === null
        ? <Loader isLoading />
        : <ItemForm key={formKey} formName='Добавяне на артикул' handleClose={undefined} submitData={handleSubmit} defaultItem={startingItem} resetItem={startingItem}/>}
      <ToastContainer />
    </>
  );
};

export default AddStock;
