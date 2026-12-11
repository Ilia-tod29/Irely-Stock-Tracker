import React, { useState } from 'react';
import { Accordion, AccordionProps } from '@mui/material';

// Whether the user has text selected that starts inside the element.
const hasTextSelectedIn = (element: Element) => {
  const selection = window.getSelection();
  return !!selection && !selection.isCollapsed && element.contains(selection.anchorNode);
};

// A list entry that opens, whose header text can be selected and copied.
// Selecting it with the mouse ends in a click: that click does not open or close the entry.
const SelectableAccordion: React.FC<Omit<AccordionProps, 'expanded'>> = ({ defaultExpanded = false, onChange, sx, ...props }) => {
  const [expanded, setExpanded] = useState(defaultExpanded);

  return (
    <Accordion
      {...props}
      expanded={expanded}
      onChange={(event, isExpanded) => {
        if (hasTextSelectedIn(event.currentTarget)) {
          return;
        }
        setExpanded(isExpanded);
        onChange?.(event, isExpanded);
      }}
      sx={[{ '& .MuiAccordionSummary-root': { userSelect: 'text' } }, ...(Array.isArray(sx) ? sx : [sx])]}
    />
  );
};

export default SelectableAccordion;
