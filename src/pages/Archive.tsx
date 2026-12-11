import React, { useEffect, useState } from 'react';
import { Box, Button, Typography } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import { ToastContainer } from 'react-toastify';
import ArchivedItemCard from '../components/ArchivedItemCard';
import Loader from '../components/Loader';
import SelectionBar, { SELECTION_BAR_CLEARANCE } from '../components/SelectionBar';
import useSelection from '../hooks/useSelection';
import { Item } from '../utils/interfaces';
import { deleteItems, getArchivedItems, restoreItems } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';

const wrapperStyle = {
    display: 'flex',
    flexWrap: "wrap",
    flexDirection: 'row',
    justifyContent: "center"
};

const Archive: React.FC = () => {
  const [items, setItems] = useState<Item[]>([]);
  const [isFetchRunning, setIsFetchRunning] = useState(false);
  const [isBulkActionRunning, setIsBulkActionRunning] = useState(false);
  const selection = useSelection();

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    setIsFetchRunning(true);
    try {
      const dbItems = await getArchivedItems();
      // Most recently archived first.
      setItems(dbItems.sort((a, b) => (b.archivedAt?.seconds ?? 0) - (a.archivedAt?.seconds ?? 0)));
    } catch (error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
    setIsFetchRunning(false);
  }

  // Both restoring and deleting take the items out of the archive.
  const removeFromArchive = async (action: (ids: string[]) => Promise<void>, ids: string[], successMessage: string) => {
    try {
      await action(ids);
      showNotification('success', successMessage);
      setItems(prevItems => prevItems.filter(item => !ids.includes(item.id)));
      selection.deselect(ids);
    } catch (error) {
      showNotification('error', formNotificationErrorMessage(error));
    }
  };

  const handleRestore = async (id: string) => {
    const currentItem = items.find(item => item.id === id);
    if (window.confirm(`Сигурни ли сте, че искате да възстановите продукт: ${currentItem?.name}?`)) {
      await removeFromArchive(restoreItems, [id], `Успешно възстановен продукт: ${currentItem?.name}`);
    }
  };

  const handleDelete = async (id: string) => {
    const currentItem = items.find(item => item.id === id);
    if (window.confirm(`Сигурни ли сте, че искате да изтриете окончателно продукт: ${currentItem?.name}? Това действие не може да бъде отменено.`)) {
      await removeFromArchive(deleteItems, [id], `Успешно изтрит продукт: ${currentItem?.name}`);
    }
  };

  const handleRestoreSelected = async () => {
    const ids = Array.from(selection.selectedIds);
    if (window.confirm(`Сигурни ли сте, че искате да възстановите избраните продукти (${ids.length})?`)) {
      setIsBulkActionRunning(true);
      await removeFromArchive(restoreItems, ids, `Успешно възстановени продукти: ${ids.length}`);
      setIsBulkActionRunning(false);
    }
  };

  const handleDeleteSelected = async () => {
    const ids = Array.from(selection.selectedIds);
    if (window.confirm(`Сигурни ли сте, че искате да изтриете окончателно избраните продукти (${ids.length})? Това действие не може да бъде отменено.`)) {
      setIsBulkActionRunning(true);
      await removeFromArchive(deleteItems, ids, `Успешно изтрити продукти: ${ids.length}`);
      setIsBulkActionRunning(false);
    }
  };

  return (
    <div style={{ paddingBottom: selection.selectedIds.size > 0 ? SELECTION_BAR_CLEARANCE : 0 }}>
      <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mt: 3 }}>
        Архив
      </Typography>
      {!isFetchRunning && items.length === 0 && (
        <Typography variant="body1" color="text.secondary" sx={{ textAlign: 'center', mt: 3 }}>
          Няма архивирани продукти.
        </Typography>
      )}
      <Box sx={wrapperStyle}>
        {items.map(item => (
          <ArchivedItemCard key={item.id}
            item={item}
            handleRestore={handleRestore}
            handleDelete={handleDelete}
            isSelected={selection.selectedIds.has(item.id)}
            isSelectionActive={selection.selectedIds.size > 0}
            handleToggleSelect={selection.toggle} />
        ))}
      </Box>
      <SelectionBar
        selectedCount={selection.selectedIds.size}
        totalCount={items.length}
        onSelectAll={() => selection.selectAll(items.map(item => item.id))}
        onClear={selection.clear}
        disabled={isBulkActionRunning}>
        <Button variant="contained" color="error" size="small" startIcon={<DeleteForeverIcon />} onClick={handleDeleteSelected} disabled={isBulkActionRunning}>
          Изтрий избраните
        </Button>
        <Button variant="contained" color="success" size="small" startIcon={<RestoreIcon />} onClick={handleRestoreSelected} disabled={isBulkActionRunning}>
          Възстанови избраните
        </Button>
      </SelectionBar>
      <Loader isLoading={isFetchRunning}></Loader>
      <ToastContainer />
    </div>
  );
};

export default Archive;
