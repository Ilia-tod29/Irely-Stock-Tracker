import React, { useState } from 'react';
import { Card, CardContent, CardMedia, Button, Typography, Box, IconButton, Tooltip } from '@mui/material';
import { ItemCardProps } from '../utils/interfaces'; 
import DeleteIcon from '@mui/icons-material/Delete';
import EditItem from './EditItem';
import LoadForm from './LoadForm';
import SelectCheckbox, { selectableCardSx } from './SelectCheckbox';
import useSelectableCard from '../hooks/useSelectableCard';
import { useCurrency } from '../context/CurrencyContext';

  
const ItemCard: React.FC<ItemCardProps> = ({ 
        user,
        item,
        handleSell,
        handleUndoSale,
        handleLoad,
        handleUnload,
        handleArchive,
        fetchItems,
        isSelected,
        isSelectionActive,
        handleToggleSelect,
    }) => {
    // On Home a long press picks the card up to move it, so SortableCards handles it instead.
    const selectableCardProps = useSelectableCard(user.isAdmin, isSelectionActive, () => handleToggleSelect(item.id), { longPress: false });
    const { formatAmount } = useCurrency();
    
    const [sellLoading, setSellLoading] = useState(false);
    const [undoSellLoading, setUndoSellLoading] = useState(false);
    const [archiveItemLoading, setArchiveItemLoading] = useState(false);

    const sell = async (id: string) => {
        setSellLoading(true);
        await handleSell(id);
        setSellLoading(false);
    }

    const undoSell = async (id: string) => {
        setUndoSellLoading(true);
        await handleUndoSale(id);
        setUndoSellLoading(false);
    }

    const archiveItem = async (id: string) => {
        setArchiveItemLoading(true);
        await handleArchive(id);
        setArchiveItemLoading(false);
    }

    return (
        <Card key={item.id} {...selectableCardProps} sx={{ display: 'flex', flexDirection: 'column', width: 320, m: 3, '&:hover': { transform: 'scale(1.05)' }, transition: 'transform 0.3s', outline: isSelected ? '3px solid #41513B' : 'none', ...(user.isAdmin ? selectableCardSx : {}) }}>
            {user.isAdmin && (<Box sx={{display: "flex", justifyContent: "space-between", alignItems: "center", m: 1}}>
                <Tooltip title="Архивирай">
                    <span>
                        <IconButton onClick={() => archiveItem(item.id)} disabled={archiveItemLoading} sx={{ color: 'red' }}>
                            <DeleteIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <LoadForm buttonName='Върни' formName='Върни стока към склад' currentItem={item} handler={handleUnload} />
                <LoadForm buttonName='Зареди' formName='Зареди стока' currentItem={item} handler={handleLoad} />
                <Box sx={{ display: "flex", alignItems: "center" }}>
                    <EditItem currentItem={item} fetchItems={fetchItems}></EditItem>
                    <SelectCheckbox itemName={item.name} isSelected={isSelected} isSelectionActive={isSelectionActive} onToggle={() => handleToggleSelect(item.id)} />
                </Box>
            </Box>)}
            <Typography variant="body1" color="text.secondary" sx={{mb:"5px", display: "flex", justifyContent:"center" }}>
                Сериен номер: {item.serialNumber}
            </Typography>
            <CardMedia
                component="img"
                height="250"
                image={item.image}
                alt={item.name}
                sx={{width: "90%", display: "flex", margin: 'auto'}}
            />
            <CardContent>
                <Typography gutterBottom variant="h5" component="div" sx={{display: "flex", justifyContent:"center", textAlign: "center"}}>
                    {item.name}
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={{display: "flex", justifyContent:"center" }}>
                    Цена: {formatAmount(item.price)}
                </Typography>
                <Box sx={{display: 'flex', justifyContent: 'space-between'}}>
                    <Typography variant="body1" color="text.secondary" sx={{mb:"5px", display: "flex", justifyContent:"center", textAlign:"center"}}>
                        Налични: {item.availableSamples}
                    </Typography>
                    {user.isAdmin && (<Typography variant="body1" color="text.secondary" sx={{mb:"5px", display: "flex", justifyContent:"center", textAlign:"center"}}>
                        Склад: {item.warehouseCapacity}
                    </Typography>)}
                    <Typography variant="body1" color="text.secondary" sx={{mb:"5px", display: "flex", justifyContent:"center", textAlign:"center" }}>
                        Продадени: {item.capacity - item.availableSamples}
                    </Typography>
                </Box>
                <Box sx={{display: "flex", justifyContent: "space-between"}}>
                    <Button variant="contained" color="error" onClick={() => undoSell(item.id)} disabled={item.availableSamples >= item.capacity || undoSellLoading}>
                    Отмени
                    </Button>
                    <Button variant="contained" color="primary" sx={{width:"50%", ml: 1}} onClick={() => sell(item.id)} disabled={item.availableSamples <= 0 || sellLoading}>
                    Продай
                    </Button>
                </Box>
            </CardContent>
        </Card>
    );
};
  
export default ItemCard;