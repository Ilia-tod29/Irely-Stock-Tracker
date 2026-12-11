import React, { useState } from 'react';
import { Box, Button, TextField } from '@mui/material';
import DatePicker, { registerLocale } from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { bg } from 'date-fns/locale';
import { isSameDay, startOfMonth, subDays } from 'date-fns';
import { Period, PeriodFilterProps } from '../utils/interfaces';
import CalendarHeader from './CalendarHeader';

registerLocale('bg', bg);

const getPresets = (): { label: string, period: Period }[] => {
    const today = new Date();
    const yesterday = subDays(today, 1);
    return [
        { label: 'Днес', period: [today, today] },
        { label: 'Вчера', period: [yesterday, yesterday] },
        { label: 'Последните 7 дни', period: [subDays(today, 6), today] },
        { label: 'Този месец', period: [startOfMonth(today), today] },
    ];
};

const isSamePeriod = (a: Period, b: Period) => isSameDay(a[0], b[0]) && isSameDay(a[1], b[1]);

// Quick period buttons and a calendar for any range. A null period means all dates,
// which is offered only with allowAll.
const PeriodFilter: React.FC<PeriodFilterProps> = ({ period, onChange, allowAll = false, sx }) => {
    // The first date of a range the user is still picking: the calendar has no end date yet.
    const [pendingStart, setPendingStart] = useState<Date | null>(null);

    const selectPeriod = (newPeriod: Period | null) => {
        setPendingStart(null);
        onChange(newPeriod);
    };

    const handlePickerChange = ([start, end]: [Date | null, Date | null]) => {
        if (start && end) {
            selectPeriod([start, end]);
        } else {
            setPendingStart(start);
        }
    };

    // Closing the calendar after picking only one date selects that single day.
    const handlePickerClose = () => {
        if (pendingStart) {
            selectPeriod([pendingStart, pendingStart]);
        }
    };

    const presetButton = (label: string, presetPeriod: Period | null) => {
        const isActive = presetPeriod && period ? isSamePeriod(presetPeriod, period) : presetPeriod === period;
        return (
            <Button
                key={label}
                variant={isActive ? 'contained' : 'outlined'}
                size="small"
                onClick={() => selectPeriod(presetPeriod)}
            >
                {label}
            </Button>
        );
    };

    return (
        <Box sx={[{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 1 }, ...(Array.isArray(sx) ? sx : [sx])]}>
            {getPresets().map(preset => presetButton(preset.label, preset.period))}
            {allowAll && presetButton('Всички', null)}
            <Box sx={{ ml: 1, '@media (max-width: 500px)': { ml: 0, mt: 1 } }}>
                <DatePicker
                    selectsRange
                    startDate={pendingStart ?? period?.[0]}
                    endDate={pendingStart ? undefined : period?.[1]}
                    onChange={handlePickerChange}
                    onCalendarClose={handlePickerClose}
                    maxDate={new Date()}
                    renderCustomHeader={headerProps => <CalendarHeader {...headerProps} />}
                    locale="bg"
                    dateFormat="dd.MM.yyyy"
                    customInput={<TextField label="Период" size="small" sx={{ minWidth: 240 }} />}
                />
            </Box>
        </Box>
    );
};

export default PeriodFilter;
