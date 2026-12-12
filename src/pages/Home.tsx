import React, { useEffect, useRef, useState } from 'react';
import CSS from "csstype";
import ItemCard from '../components/ItemCard';
import { Item, HomeProps, Load } from '../utils/interfaces';
import { Button } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { addLoad, addSell, archiveItems, getItems, updateItem, updateSerialNumbers } from '../services/firebaseService';
import { formNotificationErrorMessage, moveItems, showNotification } from '../utils/utils';
import { ToastContainer } from 'react-toastify';
import { Timestamp } from 'firebase/firestore';
import { ERROR_MESSAGES } from '../utils/constants';
import Loader from '../components/Loader';
import SelectionBar, { SELECTION_BAR_CLEARANCE } from '../components/SelectionBar';
import useSelection from '../hooks/useSelection';
import SortableCards, { SortableCard } from '../components/SortableCards';

const wrapperStyle: CSS.Properties = {
    display: 'flex',
    flexWrap: "wrap",
    flexDirection: 'row',
    justifyContent: "center"
};

const Home: React.FC<HomeProps> = ({ user }) => {
  const [items, setItems] = useState<Item[]>([]);
  const [isFetchRunning, setIsFetchRunning] = useState(false);
  const [isBulkActionRunning, setIsBulkActionRunning] = useState(false);
  const selection = useSelection();
  const heldCardWasSelected = useRef(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems: () => Promise<Item[]> = async () => {
    setIsFetchRunning(true);
    const dbItems = await getItems();
    setItems(dbItems.sort((a, b) => a.serialNumber - b.serialNumber));
    setIsFetchRunning(false);
    return dbItems;
  }

  const handleSell = async (id: string) => {
    try {
      const updatedItems = items.map(item => item.id === id && item.availableSamples !== 0 ? { ...item, availableSamples: item.availableSamples - 1 } : item);
      const currentItem = updatedItems.find(item => item.id === id);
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
        const updatedItems = items.map(item => item.id === id && item.capacity > item.availableSamples ? { ...item, availableSamples: item.availableSamples + 1 } : item)
        const currentItem = updatedItems.find(item => item.id === id);
  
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

  const archive = async (ids: string[], successMessage: string) => {
    try {
      await archiveItems(ids, user.name);
      showNotification('success', successMessage);
      setItems(prevItems => prevItems.filter(item => !ids.includes(item.id)));
      selection.deselect(ids);
    } catch(error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
  };

  const handleArchive = async (id: string) => {
    const currentItem = items.find(item => item.id === id);
    if (window.confirm(`Сигурни ли сте, че искате да архивирате продукт: ${currentItem?.name}?`)) {
      await archive([id], `Успешно архивиран продукт: ${currentItem?.name}`);
    }
  };

  const handleArchiveSelected = async () => {
    const ids = Array.from(selection.selectedIds);
    if (window.confirm(`Сигурни ли сте, че искате да архивирате избраните продукти (${ids.length})?`)) {
      setIsBulkActionRunning(true);
      await archive(ids, `Успешно архивирани продукти: ${ids.length}`);
      setIsBulkActionRunning(false);
    }
  };

  // The new order shows at once; the serial numbers are saved behind it.
  const handleMove = async (activeId: string, overId: string, groupIds: string[]) => {
    const { items: reorderedItems, changed } = moveItems(items, activeId, overId, groupIds);
    setItems(reorderedItems);
    if (changed.length === 0) {
      return;
    }
    try {
      await updateSerialNumbers(changed);
    } catch(error) {
      showNotification('error', formNotificationErrorMessage(error));
      fetchItems();
    }
  };

  // A held card is selected right away. Moving it keeps it selected;
  // letting go without moving toggles it, so holding a selected card deselects it.
  const handleHold = (id: string) => {
    heldCardWasSelected.current = selection.selectedIds.has(id);
    selection.select(id);
  };

  const handleHoldRelease = (id: string) => {
    if (heldCardWasSelected.current) {
      selection.deselect([id]);
    }
  };

  const renderCard = (item: Item) => (
    <ItemCard
      user={user}
      item={item}
      handleSell={handleSell}
      handleUndoSale={handleUndoSale}
      handleLoad={handleLoad}
      handleUnload={handleUnload}
      handleArchive={handleArchive}
      fetchItems={fetchItems}
      isSelected={selection.selectedIds.has(item.id)}
      isSelectionActive={selection.selectedIds.size > 0}
      handleToggleSelect={selection.toggle} />
  );

  const handleLoad = async (item: Item, capacity: number, resetMaxCapacity: boolean, handleClose: () => void) => {
    if (capacity < 0) {
      showNotification('error', ERROR_MESSAGES.invalidNumber);
      return;
    }
    if (item.warehouseCapacity < capacity) {
      showNotification('error', `Няма достатъчно бройки на склад.`);
      return;
    }
    try {
      const updatedItem = {
        ...item, 
        capacity: item.capacity + capacity,
        availableSamples: item.availableSamples + capacity,
        warehouseCapacity: item.warehouseCapacity - capacity,
      }
      if (resetMaxCapacity) {
        updatedItem.capacity = updatedItem.availableSamples;
      }

      await updateItem(updatedItem!);
      const loadRecord = {
        itemName: item.name,
        samples: capacity,
        date: Timestamp.fromDate(new Date()),
        recordedBy: user.name,
        isLoad: true,
      } as Load
      await addLoad(loadRecord);
      showNotification('success', `Успешно заредени ${capacity} бр. от продукт: ${updatedItem.name}`);

      const updatedItems = items.map(i => i.id === item.id ? updatedItem : i);
      setItems(updatedItems);
      handleClose();
    } catch(error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
  }

  const handleUnload = async (item: Item, capacity: number, resetMaxCapacity: boolean, handleClose: () => void) => {
    if (capacity < 0) {
      showNotification('error', ERROR_MESSAGES.invalidNumber);
      return;
    }
    if (item.availableSamples < capacity) {
      showNotification('error', `Няма достатъчно налични бройки.`);
      return;
    }
    try {
      const updatedItem = {
        ...item, 
        capacity: item.capacity - capacity,
        availableSamples: item.availableSamples - capacity,
        warehouseCapacity: item.warehouseCapacity + capacity,
      }
      if (resetMaxCapacity) {
        updatedItem.capacity = updatedItem.availableSamples;
      }

      await updateItem(updatedItem!);
      const loadRecord = {
        itemName: item.name,
        samples: capacity,
        date: Timestamp.fromDate(new Date()),
        recordedBy: user.name,
        isLoad: false,
      } as Load
      await addLoad(loadRecord);
      showNotification('success', `Успешно върнати ${capacity} бр. от продукт: ${updatedItem.name} към склад.`);

      const updatedItems = items.map(i => i.id === item.id ? updatedItem : i);
      setItems(updatedItems);
      handleClose();
    } catch(error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
  }

  return (
    <div style={{ paddingBottom: selection.selectedIds.size > 0 ? SELECTION_BAR_CLEARANCE : 0 }}>
      <SortableCards
        ids={items.map(item => item.id)}
        selectedIds={selection.selectedIds}
        disabled={!user.isAdmin}
        onMove={handleMove}
        onHold={handleHold}
        onHoldRelease={handleHoldRelease}
        renderOverlay={id => {
          const item = items.find(item => item.id === id);
          return item && renderCard(item);
        }}
        sx={wrapperStyle}>
        {items.map(item => (
          <SortableCard key={item.id} id={item.id}>
            {renderCard(item)}
          </SortableCard>
        ))}
      </SortableCards>
      {user.isAdmin && (
        <SelectionBar
          selectedCount={selection.selectedIds.size}
          totalCount={items.length}
          onSelectAll={() => selection.selectAll(items.map(item => item.id))}
          onClear={selection.clear}
          disabled={isBulkActionRunning}>
          <Button variant="contained" color="error" size="small" startIcon={<DeleteIcon />} onClick={handleArchiveSelected} disabled={isBulkActionRunning}>
            Архивирай
          </Button>
        </SelectionBar>
      )}
      <Loader isLoading={isFetchRunning}></Loader>
      <ToastContainer />
    </div>
  );
};

export default Home;
