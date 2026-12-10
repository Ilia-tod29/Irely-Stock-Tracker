import React, { useEffect, useMemo, useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Divider, IconButton, List, ListItem, ListItemText, Tooltip, Typography } from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import UploadIcon from '@mui/icons-material/Upload';
import DownloadIcon from '@mui/icons-material/Download';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { HomeProps, Load, Period } from '../utils/interfaces';
import { ToastContainer } from 'react-toastify';
import { deleteLoad, getLoads } from '../services/firebaseService';
import { formNotificationErrorMessage, isWithinPeriod, showNotification } from '../utils/utils';
import Loader from '../components/Loader';
import PeriodFilter from '../components/PeriodFilter';
import { Timestamp } from 'firebase/firestore';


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
  const [loadSummaries, setLoadSummaries] = useState<Map<string, Load[]>>(new Map<string, Load[]>());
  const [isFetchRunning, setIsFetchRunning] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  // null shows all loads.
  const [period, setPeriod] = useState<Period | null>(null);

  const visibleLoads = useMemo(
    () => period ? loads.filter(load => isWithinPeriod(load.date.toDate(), period)) : loads,
    [loads, period],
  );

  useEffect(() => {
    fetchSells();
  }, []);

  useEffect(() => {
    const grouped = visibleLoads.reduce((acc, load) => {
        const dateKey = load.date.toDate().toDateString();
        if (!acc.has(dateKey)) {
            acc.set(dateKey, []);
        }
        acc.get(dateKey)?.push(load);
        return acc;
        }, new Map<string, Load[]>());
    setLoadSummaries(grouped);
  }, [visibleLoads]);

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

  
    const handleSingleDelete = (loadId: string) => {
        if (window.confirm('Сигурни ли сте, че искате да изтриете това зареждане?')) {
            handleDelete(loadId);
            setLoads(loads.filter(load => load.id !== loadId));
            showNotification('success', 'Успешно изтрито зареждане');
        }
    }
    
    const handleDeleteAllForTheDay = (loadsToDelete: Load[]) => {
        const date = new Date(loads[0].date.seconds * 1000).toLocaleDateString('bg-BG', {
            year: 'numeric',
            month: 'numeric',
            day: 'numeric'
        })
        if (window.confirm(`Сигурни ли сте, че искате да изтриете всички зареждания за ${date}?`)) {
            loadsToDelete.forEach(async (loadToDelete) => {
                await handleDelete(loadToDelete.id);
            })
            const idsToRemove = loadsToDelete.map(load => load.id);
            setLoads(loads.filter(load => !idsToRemove.includes(load.id)));
            showNotification('success', `Успешно изтрито зареждане за ${date}`);
        }
    }
    
    const handleDelete = async (loadId: string) => {
        setDeleteLoading(true);
        try {
            await deleteLoad(loadId);
      } catch (error) {
            showNotification('error', formNotificationErrorMessage(error));
      }
      setDeleteLoading(false);
    }
    
    return (
        <div>
            <Box sx={wrapperStyle}>
                <Typography variant="h4" component="h1" sx={{ textAlign: 'center', mb: 2 }}>
                    Зареждания на стока
                </Typography>
                <PeriodFilter period={period} onChange={setPeriod} allowAll sx={{ mb: 3 }} />
                {!isFetchRunning && visibleLoads.length === 0 && (
                    <Typography sx={{ textAlign: 'center', color: 'text.secondary', py: 4 }}>
                        {period ? 'Няма зареждания за избрания период.' : 'Няма зареждания.'}
                    </Typography>
                )}
                {Array.from(loadSummaries.entries()).map(([date, loads]) => (
                    <Accordion key={date} sx={{borderRadius: '10px', mb: 1}}>
                        <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{border: 'none'}}>
                            <Box sx={{ width: '99%', display: 'flex', justifyContent: "space-between", '@media (max-width: 500px)': { flexDirection: 'column'}}}>
                                <IconButton onClick={() => {handleDeleteAllForTheDay(loads)}} disabled={deleteLoading} sx={{ color: 'red' }}>
                                    <DeleteIcon />
                                </IconButton>
                                <Typography sx={{ paddingTop: '7px' }}>
                                    За: {new Date(date).toLocaleDateString('bg-BG', {
                                            weekday: 'long',
                                            year: 'numeric',
                                            month: 'numeric',
                                            day: 'numeric'
                                        })}           
                                </Typography>
                            </Box>
                        </AccordionSummary>
                        <AccordionDetails>
                        <List>
                            {loads.map((load: Load) => (
                                <>
                                    <Box sx={{display: 'flex', '@media (max-width: 500px)': { flexDirection: 'column'}}}>
                                        {user.isAdmin && <IconButton onClick={() => handleSingleDelete(load.id)} disabled={deleteLoading} sx={{ color: 'red' }}>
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
                                            <ListItemText primary={`${load.isLoad ? 'Зареден на' : 'Върнат на'} на: ${new Date(load.date.seconds * 1000).toLocaleString('bg-BG', {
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
                        </AccordionDetails>
                    </Accordion>
                ))}
            </Box>
            <ToastContainer />
            <Loader isLoading={isFetchRunning}></Loader>
        </div>
    );
};

export default Loads;
