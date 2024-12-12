import React, { useState } from 'react';
import { SellsPageProps } from '../utils/interfaces';
import DeleteIcon from '@mui/icons-material/Delete';
import { Box, Divider, IconButton, List, ListItem, ListItemText, Typography } from '@mui/material';

const wrapperStyle = {
    p: 2,
    m: 2,
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
}

const SellList : React.FC<SellsPageProps> = ({ user, sells, handleDelete }) => {
    const [deleteSellLoading, setDeleteSellLoading] = useState(false);

    const deleteSell = async (id: string) => {
        setDeleteSellLoading(true);
        await handleDelete(id);
        setDeleteSellLoading(false);
    }

    return (
        <Box sx={wrapperStyle}>
            <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mb: 2 }}>
                Всички продажби
            </Typography>
            <List>
                {sells.map(sell => (
                <>
                    <Box sx={{display: 'flex', '@media (max-width: 500px)': { flexDirection: 'column'}}}>
                        {user.isAdmin && <IconButton onClick={() => deleteSell(sell.id)} disabled={deleteSellLoading} sx={{ color: 'red' }}>
                            <DeleteIcon />
                        </IconButton>}
                        <ListItem key={sell.id} sx={{display:'flex', justifyContent:'space-between', '@media (max-width: 500px)': {flexDirection: 'column'} }}>
                            <ListItemText primary={`Продукт: ${sell.itemName}`} sx={{width: '25%', display:'flex', justifyContent:'center', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                            <ListItemText primary={`Продаден на: ${new Date(sell.date.seconds * 1000).toLocaleString('bg-BG', {
                                year: 'numeric',
                                month: 'numeric',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: 'numeric',
                            })}`}  sx={{width: '25%', display:'flex', justifyContent:'center', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                            <ListItemText primary={`Продаден от: ${sell.soldBy}`} sx={{width: '25%', display:'flex', justifyContent:'center', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                            <ListItemText primary={`Цена: ${sell.price} лв.`} sx={{display:'flex', justifyContent:'center', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}} />
                        </ListItem>
                    </Box>
                    <Divider />
                </>
                ))}
            </List>
        </Box>
    );
};

export default SellList;