import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { isSameDay, subDays } from 'date-fns';
import PeriodFilter from './PeriodFilter';

// This Jest version ignores package "exports" and loads the ES module build of date-fns/locale,
// which it cannot parse. The CommonJS build is the same locale.
jest.mock('date-fns/locale', () => jest.requireActual('date-fns/locale/bg.cjs'));

const isContained = (name: string) => screen.getByRole('button', { name }).className.includes('MuiButton-contained');

describe('PeriodFilter', () => {
  it('offers "Всички" only with allowAll, and marks it while no period is set', () => {
    const { rerender } = render(<PeriodFilter period={null} onChange={jest.fn()} allowAll />);
    expect(isContained('Всички')).toBe(true);
    expect(isContained('Днес')).toBe(false);

    const today = new Date();
    rerender(<PeriodFilter period={[today, today]} onChange={jest.fn()} />);
    expect(screen.queryByRole('button', { name: 'Всички' })).toBeNull();
    expect(isContained('Днес')).toBe(true);
  });

  it('selects a preset and the "all" option', () => {
    const onChange = jest.fn();
    render(<PeriodFilter period={null} onChange={onChange} allowAll />);

    fireEvent.click(screen.getByRole('button', { name: 'Вчера' }));
    const [from, to] = onChange.mock.calls[0][0];
    expect(isSameDay(from, subDays(new Date(), 1))).toBe(true);
    expect(isSameDay(to, subDays(new Date(), 1))).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Всички' }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });

  it('selects a single day when the calendar closes after one click', () => {
    const onChange = jest.fn();
    const today = new Date();
    render(<PeriodFilter period={[today, today]} onChange={onChange} />);

    fireEvent.click(screen.getByLabelText('Период'));
    const day = subDays(today, 1).getDate();
    const dayCells = screen.getAllByRole('option').filter(cell =>
      cell.textContent === String(day) && !cell.className.includes('outside-month'));
    fireEvent.click(dayCells[0]);
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByLabelText('Период'), { key: 'Escape' });
    expect(onChange).toHaveBeenCalledTimes(1);
    const [from, to] = onChange.mock.calls[0][0];
    expect(from.getDate()).toBe(day);
    expect(isSameDay(from, to)).toBe(true);
  });

  it('jumps to an earlier year from the year dropdown', () => {
    const onChange = jest.fn();
    const today = new Date();
    render(<PeriodFilter period={[today, today]} onChange={onChange} />);

    fireEvent.click(screen.getByLabelText('Период'));
    const earlierYear = today.getFullYear() - 2;
    fireEvent.change(screen.getByLabelText('Година'), { target: { value: String(earlierYear) } });
    const fifteenth = screen.getAllByRole('option').find(cell =>
      cell.textContent === '15' && !cell.className.includes('outside-month'));
    fireEvent.click(fifteenth!);
    fireEvent.keyDown(screen.getByLabelText('Период'), { key: 'Escape' });

    const [from] = onChange.mock.calls[0][0];
    expect(from.getFullYear()).toBe(earlierYear);
    expect(from.getMonth()).toBe(today.getMonth());
    expect(from.getDate()).toBe(15);
  });
});
