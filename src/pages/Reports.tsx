import React, { useEffect, useMemo, useState } from 'react';
import { Box, Typography, Accordion, AccordionSummary, AccordionDetails, List, ListItem, ListItemText, Button, TextField, Modal, Divider, IconButton } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { addReport, deleteReport, getReports, getSells } from '../services/firebaseService';
import { Report, Sell, HomeProps, Period } from '../utils/interfaces';
import { generateReport } from '../services/reportsService';
import DatePicker from 'react-datepicker';
import DeleteIcon from '@mui/icons-material/Delete';
import 'react-datepicker/dist/react-datepicker.css';
import CalendarHeader from '../components/CalendarHeader';
import { ToastContainer } from 'react-toastify';
import { Timestamp } from 'firebase/firestore';
import { formNotificationErrorMessage, isWithinPeriod, showNotification } from '../utils/utils';
import Loader from '../components/Loader';
import { useCurrency } from '../context/CurrencyContext';
import PeriodFilter from '../components/PeriodFilter';
import { accordionSummaryStyle } from '../utils/constants';


const Reports: React.FC<HomeProps> = ({ user }) => {
  const [reports, setReports] = useState<Report[]>([]);
  const [sells, setSells] = useState<Sell[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(new Date());
  const [generatedReport, setGeneratedReport] = useState<Report | null>(null);
  const [open, setOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [saveLoading, setSaveLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [isFetchRunning, setIsFetchRunning] = useState(false);
  const { formatAmount } = useCurrency();
  // Filters by the day a report is for ("За:"). null shows all reports.
  const [period, setPeriod] = useState<Period | null>(null);

  const visibleReports = useMemo(
    () => period ? reports.filter(report => isWithinPeriod(report.date.toDate(), period)) : reports,
    [reports, period],
  );

  const handleOpen = () => setOpen(true);
  const handleClose = () => setOpen(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsFetchRunning(true);
    try {
      const reportsData = await getReports();
      const sellsData = await getSells();
      setReports(reportsData.sort((a, b) => b.issueDate.seconds - a.issueDate.seconds));
      setSells(sellsData.sort((a, b) => b.date.seconds - a.date.seconds));
    } catch (error) {
      console.error('Error fetching data:', error);
    }
    setIsFetchRunning(false);
  };

  const handleGenerateReport = async () => {
    if (selectedDate) {
      setReportLoading(true);
      try {
        if (selectedDate.getDate() !== new Date().getDate()) {
          selectedDate.setHours(23, 59, 0, 0);
        }
        const newReport = await generateReport(selectedDate, user.name);
        setGeneratedReport(newReport);
        handleOpen();
      } catch (error) {
        showNotification('error', formNotificationErrorMessage(error));
      }
      setReportLoading(false);
    }
  };

  const handleSaveReport = async () => {
    if (window.confirm('Сигурни ли сте, че искате да запазите този отчет?')) {
        setSaveLoading(true);
        try {
          await addReport(generatedReport!);
          handleClose();
          fetchData();
          showNotification('success', 'Успешно запазен отчет.');
        } catch (error) {
          showNotification('error', formNotificationErrorMessage(error));
        }
        setSaveLoading(false);
    }
  }

  const handleDelete = async (reportId: string) => {
    if (window.confirm('Сигурни ли сте, че искате да изтриете този отчет?')) {
        setDeleteLoading(true);
        try {
          await deleteReport(reportId);
          fetchData();
          showNotification('success', 'Успешно изтрит отчет.');
        } catch (error) {
          showNotification('error', formNotificationErrorMessage(error));
        }
        setDeleteLoading(false);
    }
  }

  const getSellsForDate = (date: Timestamp) => {
    return sells.filter((sell) => {
        const sellDate = sell.date.toDate();
        const searchDate = date.toDate();
        return sellDate.getDate() === searchDate.getDate() && sellDate.getTime() <= searchDate.getTime();
    });  
  };

  const getSellsSummaryForDate = (date: Timestamp) => {
    const sellsForTheDate = getSellsForDate(date);
    return sellsForTheDate.reduce((acc, sell) => {
      if (sell.price > 0) {
        acc[sell.itemName] = (acc[sell.itemName] || 0) + 1;
      } else {
        acc[sell.itemName] = (acc[sell.itemName] || 0) - 1;
      }
      return acc;
    }, {} as Record<string, number>)
  };

  return (
    <Box sx={{ p: 4 }}>
      <Box sx={{display: 'flex', justifyContent: "space-between", '@media (max-width: 500px)': {alignItems: 'center', flexDirection: 'column'} }}>
        <Typography variant="h4" component="h1" sx={{ '@media (max-width: 500px)': { mb: 2 } }}>
            <strong>Отчети</strong>
        </Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 4 }}>
            <DatePicker
            selected={selectedDate}
            onChange={(date) => setSelectedDate(date)}
            renderCustomHeader={headerProps => <CalendarHeader {...headerProps} />}
            locale="bg"
            dateFormat="dd.MM.yyyy"
            customInput={<TextField label="Дата на отчета" />}
            />
            <Button variant="contained" color="primary" onClick={handleGenerateReport} disabled={reportLoading} sx={{ ml: 4 }}>
                Генерирай отчет
            </Button>
        </Box>
      </Box>
      <PeriodFilter period={period} onChange={setPeriod} allowAll sx={{ justifyContent: { xs: 'center', sm: 'flex-start' }, mb: 3 }} />
      {!isFetchRunning && visibleReports.length === 0 && (
        <Typography sx={{ textAlign: 'center', color: 'text.secondary', py: 4 }}>
          {period ? 'Няма отчети за избрания период.' : 'Няма отчети.'}
        </Typography>
      )}
      <Modal open={open} onClose={handleClose} sx={{display: 'flex', justifyContent: 'center', alignItems: 'center'}}>
        <Box sx={{ maxWidth: 400, maxHeight: 400, bgcolor: 'background.paper', borderRadius: '10px', boxShadow: 24, p: 4 }}>
            <Typography variant="h4" component="h2">
                <strong>Отчет</strong>
            </Typography>
            <Divider sx={{mb: 2, mt: 2}}/>
            {generatedReport && (
                <Box sx={{ mt: 2 }}>
                    <Typography variant="h6">
                        <strong>За:</strong> {new Date(generatedReport.date.seconds * 1000).toLocaleDateString('bg-BG', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'numeric',
                            day: 'numeric'
                        })}
                    </Typography>
                    <Divider sx={{mb: 1, mt: 1}}/>
                    <Typography variant="h6">
                        <strong>Изготвен на:</strong> {new Date().toLocaleDateString('bg-BG', {
                            year: 'numeric',
                            month: 'numeric',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: 'numeric',
                        })}
                    </Typography>
                    <Divider sx={{mb: 1, mt: 1}}/>
                    <Typography variant="h6">
                        <strong>Печалба:</strong> {formatAmount(generatedReport.profit)}
                    </Typography>
                    <Divider sx={{mb: 1, mt: 1}}/>
                </Box>
            )}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 4 }}>
                <Button type="button" variant="outlined" color="error" onClick={handleClose}>
                    Затвори
                </Button>
                <Button type="submit" variant="contained" color="primary" onClick={handleSaveReport} disabled={saveLoading}>
                    Запази
                </Button>
            </Box>
        </Box>
      </Modal>
      {visibleReports.map(report => (
        <Accordion key={report.id} sx={{borderRadius: '10px', mb: 1}}>
          <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={accordionSummaryStyle}>
            <Box sx={{ width: '99%', display: 'flex', alignItems: 'center' }}>
              <Box sx={{ flexGrow: 1, display: 'flex', justifyContent: "space-between", '@media (max-width: 500px)': { flexDirection: 'column'}}}>
                <Typography sx={{ paddingTop: '7px' }}>
                    За: {new Date(report.date.seconds * 1000).toLocaleDateString('bg-BG', {
                            weekday: 'long',
                            year: 'numeric',
                            month: 'numeric',
                            day: 'numeric'
                        })}            
                </Typography>
                <Divider sx={{mb: 1, mt: 1}} />
                <Typography sx={{ paddingTop: '7px' }}>
                    Изготвен на: {new Date(report.issueDate.seconds * 1000).toLocaleString('bg-BG', {
                            year: 'numeric',
                            month: 'numeric',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: 'numeric',
                        })}            
                </Typography>
                <Divider sx={{mb: 1, mt: 1}} />
                <Typography sx={{ paddingTop: '7px' }}>
                    Създаден от: {report.issuedBy}           
                </Typography>
                <Divider sx={{mb: 1, mt: 1}} />
                <Typography sx={{ paddingTop: '7px' }}>
                    <strong>Печалба: {formatAmount(report.profit)}</strong>
                </Typography>
              </Box>
              <IconButton onClick={() => handleDelete(report.id)} disabled={deleteLoading} sx={{ color: 'red', ml: 4, '@media (max-width: 500px)': { ml: 0 } }}>
                  <DeleteIcon />
              </IconButton>
            </Box>
          </AccordionSummary>
          <AccordionDetails>
            {Object.entries(getSellsSummaryForDate(report.date)).map(([key, value]) => (
              <>
                <ListItem key={key} sx={{display:'flex', '@media (max-width: 500px)': {flexDirection: 'column'} }}>
                    <ListItemText primary={`${key}`} sx={{display:'flex', justifyContent:'flex-start', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                    <ListItemText primary={`x ${value}бр`} sx={{display:'flex', justifyContent:'flex-end', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                </ListItem>
                <Divider />
              </>
            ))}
            <Accordion key={report.id} sx={{borderRadius: '10px', mb: 1, mt: 1}}>
              <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{height: '5px'}}>
                <Typography variant="body1" component="h1" sx={{ textAlign: 'center' }}>
                    Подробности за продажбите
                </Typography>
              </AccordionSummary>
              <AccordionDetails>
                <List>
                  {getSellsForDate(report.date).map(sell => (
                    <>
                        <ListItem key={sell.id} sx={{display:'flex', justifyContent:'space-between', '@media (max-width: 500px)': {flexDirection: 'column'} }}>
                            <ListItemText primary={`Продукт: ${sell.itemName}`} sx={{width: '25%', display:'flex', justifyContent:'flex-start', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                            <ListItemText primary={`Продаден в: ${new Date(sell.date.seconds * 1000).toLocaleString('bg-BG', {
                                hour: 'numeric',
                                minute: 'numeric',
                            })}`}  sx={{width: '25%', display:'flex', justifyContent:'center', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                            <ListItemText primary={`Продаден от: ${sell.soldBy}`} sx={{width: '25%', display:'flex', justifyContent:'center', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}}/>
                            <ListItemText primary={`Цена: ${formatAmount(sell.price)}`} sx={{display:'flex', justifyContent:'center', textAlign:"center", '@media (max-width: 500px)': {width: '100%', justifyContent:'left', textAlign:"left"}}} />
                        </ListItem>
                        <Divider />
                    </>
                  ))}
                </List>
              </AccordionDetails>
            </Accordion>
          </AccordionDetails>
        </Accordion>
      ))}
      <Loader isLoading={isFetchRunning}></Loader>
      <ToastContainer />
    </Box>
  );
};

export default Reports;