import React, { useState } from 'react';
import { Card, CardContent, CardMedia, Typography, Box, IconButton, Tooltip } from '@mui/material';
import RestoreIcon from '@mui/icons-material/Restore';
import DeleteForeverIcon from '@mui/icons-material/DeleteForever';
import { ArchivedItemCardProps } from '../utils/interfaces';
import SelectCheckbox, { selectableCardSx } from './SelectCheckbox';
import useSelectableCard from '../hooks/useSelectableCard';
import { useCurrency } from '../context/CurrencyContext';

const infoStyle = { mb: "5px", display: "flex", justifyContent: "center", textAlign: "center" };

const ArchivedItemCard: React.FC<ArchivedItemCardProps> = ({ item, handleRestore, handleDelete, isSelected, isSelectionActive, handleToggleSelect }) => {
    const [actionLoading, setActionLoading] = useState(false);
    const selectableCardProps = useSelectableCard(true, isSelectionActive, () => handleToggleSelect(item.id));
    const { formatAmount } = useCurrency();

    const runAction = async (action: (id: string) => Promise<void>) => {
        setActionLoading(true);
        await action(item.id);
        setActionLoading(false);
    }

    return (
        <Card {...selectableCardProps} sx={{ display: 'flex', flexDirection: 'column', width: 320, m: 3, backgroundColor: '#F2F2F2', outline: isSelected ? '3px solid #41513B' : 'none', ...selectableCardSx }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", m: 1 }}>
                <Tooltip title="Изтрий окончателно">
                    <span>
                        <IconButton onClick={() => runAction(handleDelete)} disabled={actionLoading} sx={{ color: 'red' }}>
                            <DeleteForeverIcon />
                        </IconButton>
                    </span>
                </Tooltip>
                <Box sx={{ display: "flex", alignItems: "center" }}>
                    <Tooltip title="Възстанови">
                        <span>
                            <IconButton onClick={() => runAction(handleRestore)} disabled={actionLoading} sx={{ color: 'green' }}>
                                <RestoreIcon />
                            </IconButton>
                        </span>
                    </Tooltip>
                    <SelectCheckbox itemName={item.name} isSelected={isSelected} isSelectionActive={isSelectionActive} onToggle={() => handleToggleSelect(item.id)} />
                </Box>
            </Box>
            <Typography variant="body1" color="text.secondary" sx={infoStyle}>
                Сериен номер: {item.serialNumber}
            </Typography>
            <CardMedia
                component="img"
                height="250"
                image={item.image}
                alt={item.name}
                sx={{ width: "90%", display: "flex", margin: 'auto', filter: 'grayscale(100%)', opacity: 0.7 }}
            />
            <CardContent>
                <Typography gutterBottom variant="h5" component="div" sx={{ display: "flex", justifyContent: "center", textAlign: "center" }}>
                    {item.name}
                </Typography>
                <Typography variant="body1" color="text.secondary" sx={infoStyle}>
                    Цена: {formatAmount(item.price)}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body1" color="text.secondary" sx={infoStyle}>
                        Налични: {item.availableSamples}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={infoStyle}>
                        Склад: {item.warehouseCapacity}
                    </Typography>
                    <Typography variant="body1" color="text.secondary" sx={infoStyle}>
                        Продадени: {item.capacity - item.availableSamples}
                    </Typography>
                </Box>
                {item.archivedAt && (
                    <Typography variant="body2" color="text.secondary" sx={{ ...infoStyle, mt: 1, fontStyle: 'italic' }}>
                        Архивиран на: {item.archivedAt.toDate().toLocaleDateString('bg-BG', {
                            year: 'numeric',
                            month: 'numeric',
                            day: 'numeric',
                        })}
                        {item.archivedBy && ` от ${item.archivedBy}`}
                    </Typography>
                )}
            </CardContent>
        </Card>
    );
};

export default ArchivedItemCard;
