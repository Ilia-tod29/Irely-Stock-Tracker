import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { AccordionDetails, AccordionSummary } from '@mui/material';
import SelectableAccordion from './SelectableAccordion';

const renderAccordion = () => render(
  <SelectableAccordion>
    <AccordionSummary>Отчет за понеделник</AccordionSummary>
    <AccordionDetails>Продажби</AccordionDetails>
  </SelectableAccordion>
);

const summary = () => screen.getByRole('button', { name: 'Отчет за понеделник' });

const selectText = (element: Element) => {
  const range = document.createRange();
  range.selectNodeContents(element);
  window.getSelection()!.removeAllRanges();
  window.getSelection()!.addRange(range);
};

describe('SelectableAccordion', () => {
  afterEach(() => window.getSelection()!.removeAllRanges());

  it('opens and closes on a click', () => {
    renderAccordion();
    expect(summary()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(summary());
    expect(summary()).toHaveAttribute('aria-expanded', 'true');

    fireEvent.click(summary());
    expect(summary()).toHaveAttribute('aria-expanded', 'false');
  });

  it('stays as it is when the click ends a text selection in its header', () => {
    renderAccordion();

    selectText(summary());
    fireEvent.click(summary());
    expect(summary()).toHaveAttribute('aria-expanded', 'false');
  });
});
