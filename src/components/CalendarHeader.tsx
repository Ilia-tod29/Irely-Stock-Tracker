import React from 'react';
import { format, getYear } from 'date-fns';
import { bg } from 'date-fns/locale';
import { ReactDatePickerCustomHeaderProps } from 'react-datepicker';

// How many past years the year dropdown offers.
const YEARS_BACK = 10;

// Looks like the rest of the title, with a small arrow that shows it opens.
const yearSelectStyle: React.CSSProperties = {
    font: 'inherit',
    color: 'inherit',
    border: 'none',
    backgroundColor: 'transparent',
    cursor: 'pointer',
    appearance: 'none',
    WebkitAppearance: 'none',
    padding: '0 14px 0 2px',
    backgroundImage: `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='8' height='5'><path d='M0 0l4 5 4-5z' fill='%23555'/></svg>")`,
    backgroundRepeat: 'no-repeat',
    backgroundPosition: 'right 2px center',
};

// The calendar title, "декември 2021", with the year as a dropdown, so going back years takes one pick.
// It keeps the calendar's own arrows and title styles.
const CalendarHeader: React.FC<ReactDatePickerCustomHeaderProps> = ({
    monthDate,
    changeYear,
    decreaseMonth,
    increaseMonth,
    prevMonthButtonDisabled,
    nextMonthButtonDisabled,
}) => {
    const shownYear = getYear(monthDate);
    const thisYear = getYear(new Date());
    // Newest first. A year reached with the arrows is listed even when it is outside the usual range.
    const newestYear = Math.max(thisYear, shownYear);
    const oldestYear = Math.min(thisYear - YEARS_BACK, shownYear);
    const years = Array.from({ length: newestYear - oldestYear + 1 }, (_, index) => newestYear - index);

    return (
        <>
            {/* The calendar's own arrows. As there, an arrow is hidden when it would lead past the allowed dates,
                and the text, which the styles hide, names the button and lines the arrow up with the title. */}
            {!prevMonthButtonDisabled && (
                <button type="button" className="react-datepicker__navigation react-datepicker__navigation--previous" onClick={decreaseMonth}>
                    <span className="react-datepicker__navigation-icon react-datepicker__navigation-icon--previous">Предишен месец</span>
                </button>
            )}
            <div className="react-datepicker__current-month">
                {format(monthDate, 'LLLL', { locale: bg })}{' '}
                <select value={shownYear} onChange={event => changeYear(Number(event.target.value))} aria-label="Година" style={yearSelectStyle}>
                    {years.map(year => <option key={year} value={year}>{year}</option>)}
                </select>
            </div>
            {!nextMonthButtonDisabled && (
                <button type="button" className="react-datepicker__navigation react-datepicker__navigation--next" onClick={increaseMonth}>
                    <span className="react-datepicker__navigation-icon react-datepicker__navigation-icon--next">Следващ месец</span>
                </button>
            )}
        </>
    );
};

export default CalendarHeader;
