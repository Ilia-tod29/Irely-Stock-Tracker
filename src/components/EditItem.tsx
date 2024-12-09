import React, { useState } from 'react';
import { IconButton, Modal,Box } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { Item, EditItemProps } from '../utils/interfaces';
import { updateItem } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';
import ItemForm from './ItemForm';

const EditItem: React.FC<EditItemProps> = ({ currentItem, fetchItems }) => {
  const [open, setOpen] = useState(false);

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  const handleSubmit = async (item: Item) => {
    try {
        if (currentItem.capacity === item.capacity) {
            item.availableSamples = currentItem.availableSamples;
        }
        item.id = currentItem.id;
        await updateItem(item);
        showNotification('success', `Продукт: ${item.name} беше успешно обновен.`)
        handleClose();
        fetchItems();
    } catch (error) {
        showNotification('error', formNotificationErrorMessage(error))
    }
  };

  return (
    <div>
      <IconButton onClick={handleOpen} sx={{ color: 'blue' }}>
        <EditIcon />
      </IconButton>
      <Modal open={open} onClose={handleClose} sx={{maxWidth: 400, margin: 'auto', overflow: 'scroll'}}>
        <Box>
            <ItemForm formName='Обновяване на артикул' defaultItem={currentItem} submitData={handleSubmit} handleClose={handleClose}/>
        </Box>
      </Modal>
    </div>
  );
};

export default EditItem;