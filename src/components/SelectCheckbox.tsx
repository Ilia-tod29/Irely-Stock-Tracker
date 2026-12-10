import React from 'react';
import { Box, Checkbox } from '@mui/material';
import { SelectCheckboxProps } from '../utils/interfaces';

const CHECKBOX_CLASS = 'select-checkbox';
// A small checkbox: 20px icon plus 4px padding on each side.
const CHECKBOX_WIDTH = 28;

const shownCheckboxStyle = { visibility: 'visible', width: CHECKBOX_WIDTH };

// Add to a card's sx so its SelectCheckbox shows on hover.
// The hover rule is limited to devices with a mouse: a tap on a phone also triggers :hover.
export const selectableCardSx = {
    '@media (hover: hover)': {
        [`&:hover .${CHECKBOX_CLASS}`]: shownCheckboxStyle,
    },
    // Keeps a long press from selecting text or opening the image menu on phones.
    '@media (hover: none)': {
        userSelect: 'none',
        WebkitTouchCallout: 'none',
    },
};

// Takes no space while hidden, so the row around it stays balanced, and widens smoothly when it appears.
const SelectCheckbox: React.FC<SelectCheckboxProps> = ({ itemName, isSelected, isSelectionActive, onToggle }) => (
    <Box
        className={CHECKBOX_CLASS}
        sx={{
            display: 'flex',
            flexShrink: 0,
            overflow: 'hidden',
            transition: 'width 0.3s',
            ...(isSelectionActive ? shownCheckboxStyle : { visibility: 'hidden', width: 0 }),
        }}
    >
        <Checkbox
            size="small"
            checked={isSelected}
            onChange={onToggle}
            inputProps={{ 'aria-label': `Избери ${itemName}` }}
            sx={{ p: 0.5 }}
        />
    </Box>
);

export default SelectCheckbox;
