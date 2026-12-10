import React from 'react';
import { Box, Button, Paper, Typography } from '@mui/material';
import { SelectionBarProps } from '../utils/interfaces';

// Bottom padding a page needs while the bar is shown, so the bar never covers the last cards.
// Covers the tallest case: on a phone, the count plus two wrapped rows of buttons.
export const SELECTION_BAR_CLEARANCE = 130;

// Floats at the bottom of the screen so the actions stay reachable while scrolling through the cards.
// On a phone the bar spans the screen: the count on top, the buttons in a row below it.
const SelectionBar: React.FC<SelectionBarProps> = ({ selectedCount, totalCount, onSelectAll, onClear, disabled, children }) => {
    if (selectedCount === 0) {
        return null;
    }

    return (
        <Paper elevation={6} sx={{
            position: 'fixed',
            bottom: { xs: 8, sm: 16 },
            left: { xs: 8, sm: '50%' },
            right: { xs: 8, sm: 'auto' },
            transform: { xs: 'none', sm: 'translateX(-50%)' },
            width: { xs: 'auto', sm: 'max-content' },
            maxWidth: { sm: 'calc(100% - 32px)' },
            zIndex: (theme) => theme.zIndex.appBar,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: 'center',
            justifyContent: 'center',
            gap: 1,
            px: { xs: 1, sm: 2 },
            py: 1,
            borderRadius: '10px',
        }}>
            <Typography sx={{ fontWeight: 'bold', mr: { sm: 1 } }}>
                Избрани: {selectedCount} от {totalCount}
            </Typography>
            <Box sx={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 1,
                // Icons are dropped on a phone so the buttons fit on one row.
                '& .MuiButton-startIcon': { display: { xs: 'none', sm: 'inherit' } },
            }}>
                <Button size="small" onClick={onSelectAll} disabled={disabled || selectedCount === totalCount}>
                    Избери всички
                </Button>
                <Button size="small" onClick={onClear} disabled={disabled}>
                    Изчисти
                </Button>
                {children}
            </Box>
        </Paper>
    );
};

export default SelectionBar;
