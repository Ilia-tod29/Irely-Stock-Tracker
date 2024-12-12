import React from 'react';
import { Card, CardContent, CardMedia, Button, Typography, Box, IconButton } from '@mui/material';
import { ItemCardProps } from '../utils/interfaces'; 
import DeleteIcon from '@mui/icons-material/Delete';
import EditItem from './EditItem';
import LoadForm from './LoadForm';

  
const ItemCard: React.FC<ItemCardProps> = ({ 
        user,
        item,
        handleSell,
        handleUndoSale,
        handleLoad,
        handleUnload,
        handleDelete,
        fetchItems,
    }) => {

    return (
        <Card key={item.id} sx={{ display: 'flex', flexDirection: 'column', width: 300, m: 3, '&:hover': { transform: 'scale(1.05)' }, transition: 'transform 0.3s' }}>
            {user.isAdmin && (<Box sx={{display: "flex", justifyContent: "space-between", m: 1}}>
                <EditItem currentItem={item} fetchItems={fetchItems}></EditItem>
                <LoadForm buttonName='Зареди' formName='Зареди стока' currentItem={item} handler={handleLoad} />
                <LoadForm buttonName='Върни' formName='Върни стока към склад' currentItem={item} handler={handleUnload} />
                <IconButton onClick={() => handleDelete(item.id)} sx={{ color: 'red' }}>
                    <DeleteIcon />
                </IconButton>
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
                    Цена: {item.price}лв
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
                    <Button variant="contained" color="primary" sx={{width:"50%"}} onClick={() => handleSell(item.id)} disabled={item.availableSamples <= 0}>
                    Продай
                    </Button>
                    <Button variant="contained" color="error" sx={{ ml: 1 }} onClick={() => handleUndoSale(item.id)} disabled={item.availableSamples >= item.capacity}>
                    Отмени
                    </Button>
                </Box>
            </CardContent>
        </Card>
    );
};
  
export default ItemCard;