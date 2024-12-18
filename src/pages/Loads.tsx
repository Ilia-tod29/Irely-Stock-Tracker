import React, { useEffect, useState } from 'react';
import { Box, Divider, IconButton, List, ListItem, ListItemText, Tooltip, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import UploadIcon from '@mui/icons-material/Upload';
import DownloadIcon from '@mui/icons-material/Download';
import { HomeProps, Load } from '../utils/interfaces';
import { ToastContainer } from 'react-toastify';
import { deleteLoad, getLoads } from '../services/firebaseService';
import { formNotificationErrorMessage, showNotification } from '../utils/utils';
import Loader from '../components/Loader';


const wrapperStyle = {
    p: 2,
    m: 2,
    borderRadius: '10px',
    backgroundColor: '#FFFFFF',
}

const listItemStyle = {
    width: '23%', 
    display:'flex', 
    justifyContent:'center', 
    textAlign:"center", 
    '@media (max-width: 500px)': {
        width: '100%', 
        justifyContent:'left', 
        textAlign:"left"
    }
}

const iconStyle = {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    width: '5%',
    '@media (max-width: 500px)': {
        width: '100%', 
        justifyContent:'left', 
        textAlign:"left"
    }
}

const Loads: React.FC<HomeProps> = ({ user }) => {
  const [loads, setLoads] = useState<Load[]>([]);
  const [isFetchRunning, setIsFetchRunning] = useState(false);
  const [deleteSellLoading, setDeleteSellLoading] = useState(false);

  useEffect(() => {
    fetchSells();
  }, []);

  const fetchSells = async () => {
    setIsFetchRunning(true);
    try {
        const loads = await getLoads();
        setLoads(loads.sort((a, b) => b.date.seconds - a.date.seconds));
    } catch (error) {
        showNotification('error', formNotificationErrorMessage(error));
    }
    setIsFetchRunning(false);
  }

  const handleDelete = async (sellId: string) => {
    if (window.confirm('Сигурни ли сте, че искате да изтриете тази продажба?')) {
        setDeleteSellLoading(true);
        try {
            await deleteLoad(sellId);
            setLoads(loads.filter(sell => sell.id !== sellId));
        } catch (error) {
            showNotification('error', formNotificationErrorMessage(error));
        }
        setDeleteSellLoading(false);
    }
  }

  return (
    <div>
        <Box sx={wrapperStyle}>
            <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mb: 2 }}>
                Зареждания на стока
            </Typography>
            <List>
                {loads.map(load => (
                <>
                    <Box sx={{display: 'flex', '@media (max-width: 500px)': { flexDirection: 'column'}}}>
                        {user.isAdmin && <IconButton onClick={() => handleDelete(load.id)} disabled={deleteSellLoading} sx={{ color: 'red' }}>
                            <DeleteIcon />
                        </IconButton>}
                        <ListItem key={load.id} sx={{display:'flex', justifyContent:'space-between', '@media (max-width: 500px)': {flexDirection: 'column'} }}>
                            <Box sx={iconStyle}>
                                {load.isLoad ? 
                                    <Tooltip title="Зареждане" sx={{mt: 1}}>
                                        <UploadIcon sx={{ color: '#1876D2' }}></UploadIcon> 
                                    </Tooltip> : 
                                    <Tooltip title="Връщане към склад" sx={{mt: 1}}>
                                        <DownloadIcon sx={{ color: '#D3302F' }}></DownloadIcon>
                                    </Tooltip>
                                }
                            </Box>
                            <ListItemText primary={`Продукт: ${load.itemName}`} sx={listItemStyle}/>
                            <ListItemText primary={`Количество: ${load.samples}`} sx={listItemStyle} />
                            <ListItemText primary={`Продаден на: ${new Date(load.date.seconds * 1000).toLocaleString('bg-BG', {
                                year: 'numeric',
                                month: 'numeric',
                                day: 'numeric',
                                hour: 'numeric',
                                minute: 'numeric',
                            })}`}  sx={listItemStyle}/>
                            <ListItemText primary={`Добавен от: ${load.recordedBy}`} sx={listItemStyle}/>
                        </ListItem>
                    </Box>
                    <Divider />
                </>
                ))}
            </List>
        </Box>
        <ToastContainer />
        <Loader isLoading={isFetchRunning}></Loader>
    </div>
  );
};

export default Loads;
