import React, { useState } from 'react';
import { IconButton, Modal,Box } from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import { Item, EditItemProps } from '../utils/interfaces';
import { updateItem } from '../services/firebaseService';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { formNotificationErrorMessage } from '../utils/utils';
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
        toast.success(`Продукт: ${item.name} беше успешно обновен.`, {
            position: "top-center",
        });
        handleClose();
        fetchItems();
    } catch (error) {
        const errorMessage = formNotificationErrorMessage(error);
        toast.error(errorMessage, {
            position: "top-center",
        });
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