import React, { useMemo, useState } from 'react';
import { Sell, SellListProps } from '../utils/interfaces';
import DeleteIcon from '@mui/icons-material/Delete';
import { Box, Divider, IconButton, List, ListItem, ListItemText, Typography } from '@mui/material';
import { useCurrency } from '../context/CurrencyContext';

const listItemTextStyle = {
    width: '25%',
    display: 'flex',
    justifyContent: 'center',
    textAlign: 'center',
    '@media (max-width: 500px)': { width: '100%', justifyContent: 'left', textAlign: 'left' },
};

const dayHeaderStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    px: 2,
    py: 1,
    mt: 2,
    borderRadius: '6px',
    backgroundColor: '#F0F4F8',
};

interface SellsDay {
    key: string,
    date: Date,
    sells: Sell[],
    total: number,
}

// Sells arrive newest first, so the days come out newest first too.
const groupByDay = (sells: Sell[]): SellsDay[] => {
    const days = new Map<string, SellsDay>();
    sells.forEach(sell => {
        const date = sell.date.toDate();
        const key = date.toDateString();
        if (!days.has(key)) {
            days.set(key, { key, date, sells: [], total: 0 });
        }
        const day = days.get(key)!;
        day.sells.push(sell);
        day.total += sell.price;
    });
    return Array.from(days.values());
};

const SellList: React.FC<SellListProps> = ({ user, sells, handleDelete }) => {
    const [deleteSellLoading, setDeleteSellLoading] = useState(false);
    const { formatAmount } = useCurrency();
    const days = useMemo(() => groupByDay(sells), [sells]);

    const deleteSell = async (id: string) => {
        setDeleteSellLoading(true);
        await handleDelete(id);
        setDeleteSellLoading(false);
    };

    const renderSell = (sell: Sell) => (
        <React.Fragment key={sell.id}>
            <Box sx={{ display: 'flex', '@media (max-width: 500px)': { flexDirection: 'column' } }}>
                {user.isAdmin && <IconButton onClick={() => deleteSell(sell.id)} disabled={deleteSellLoading} sx={{ color: 'red' }}>
                    <DeleteIcon />
                </IconButton>}
                <ListItem sx={{ display: 'flex', justifyContent: 'space-between', '@media (max-width: 500px)': { flexDirection: 'column' } }}>
                    <ListItemText primary={`Продукт: ${sell.itemName}`} sx={listItemTextStyle} />
                    <ListItemText primary={`Продаден в: ${sell.date.toDate().toLocaleTimeString('bg-BG', {
                        hour: '2-digit',
                        minute: '2-digit',
                    })}`} sx={listItemTextStyle} />
                    <ListItemText primary={`Продаден от: ${sell.soldBy}`} sx={listItemTextStyle} />
                    <ListItemText
                        primary={sell.price < 0 ? `Отмяна: ${formatAmount(sell.price)}` : `Цена: ${formatAmount(sell.price)}`}
                        sx={{ ...listItemTextStyle, color: sell.price < 0 ? 'error.main' : 'inherit' }}
                    />
                </ListItem>
            </Box>
            <Divider />
        </React.Fragment>
    );

    if (sells.length === 0) {
        return (
            <Typography sx={{ textAlign: 'center', color: 'text.secondary', py: 4 }}>
                Няма продажби за избрания период.
            </Typography>
        );
    }

    // A single day needs no day header: the selected period already names it.
    if (days.length === 1) {
        return <List>{sells.map(renderSell)}</List>;
    }

    return (
        <List>
            {days.map(day => (
                <React.Fragment key={day.key}>
                    <Box sx={dayHeaderStyle}>
                        <Typography sx={{ fontWeight: 'bold' }}>
                            {day.date.toLocaleDateString('bg-BG', {
                                weekday: 'long',
                                year: 'numeric',
                                month: 'numeric',
                                day: 'numeric',
                            })}
                        </Typography>
                        <Typography sx={{ fontWeight: 'bold' }}>
                            {formatAmount(day.total)}
                        </Typography>
                    </Box>
                    {day.sells.map(renderSell)}
                </React.Fragment>
            ))}
        </List>
    );
};

export default SellList;
