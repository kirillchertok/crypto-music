import { useCallback, useEffect, useMemo, useState } from 'react';
import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

import styles from './DatePicker.module.scss';

const MONTHS = [
    'Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
    'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь',
];

const DAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

interface DatePickerProps {
    value: string; // YYYY-MM-DD
    onChange: (date: string) => void;
}

const DatePicker: React.FC<DatePickerProps> = ({ value, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [viewDate, setViewDate] = useState(() => {
        const d = value ? new Date(value) : new Date();
        return new Date(d.getFullYear(), d.getMonth(), 1);
    });

    const selectedDate = useMemo(() => {
        if (!value) return null;
        const parts = value.split('-');
        return new Date(+parts[0], +parts[1] - 1, +parts[2]);
    }, [value]);

    const calendarDays = useMemo(() => {
        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const startDay = (firstDay.getDay() + 6) % 7; // Пн = 0

        const days: Array<{ date: Date; isCurrentMonth: boolean }> = [];

        // Предыдущий месяц
        for (let i = startDay - 1; i >= 0; i--) {
            const d = new Date(year, month, -i);
            days.push({ date: d, isCurrentMonth: false });
        }

        // Текущий месяц
        for (let i = 1; i <= lastDay.getDate(); i++) {
            days.push({ date: new Date(year, month, i), isCurrentMonth: true });
        }

        // Следующий месяц
        const remaining = 42 - days.length;
        for (let i = 1; i <= remaining; i++) {
            days.push({ date: new Date(year, month + 1, i), isCurrentMonth: false });
        }

        return days;
    }, [viewDate]);

    const isSameDay = useCallback((a: Date, b: Date | null) => {
        if (!b) return false;
        return a.getFullYear() === b.getFullYear() &&
            a.getMonth() === b.getMonth() &&
            a.getDate() === b.getDate();
    }, []);

    const isToday = useCallback((date: Date) => {
        const today = new Date();
        return isSameDay(date, today);
    }, [isSameDay]);

    const formatDate = useCallback((dateStr: string) => {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        return `${parts[2]}.${parts[1]}.${parts[0]}`;
    }, []);

    const handlePrevMonth = useCallback(() => {
        setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
    }, []);

    const handleNextMonth = useCallback(() => {
        setViewDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
    }, []);

    const handleDayClick = useCallback((date: Date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        onChange(`${y}-${m}-${d}`);
        setIsOpen(false);
        setViewDate(new Date(y, date.getMonth(), 1));
    }, [onChange]);

    useEffect(() => {
        if (!isOpen) return;
        const handler = (e: MouseEvent) => {
            const target = e.target as HTMLElement;
            if (!target.closest('[data-datepicker]')) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, [isOpen]);

    return (
        <div className={styles.container} data-datepicker>
            <button
                type='button'
                className={styles.input}
                onClick={() => setIsOpen(!isOpen)}
            >
                {value ? formatDate(value) : 'Выберите дату'}
            </button>

            {isOpen && (
                <div className={styles.calendar}>
                    <div className={styles.calendarHeader}>
                        <button type='button' className={styles.monthBtn} onClick={handlePrevMonth}>
                            <FiChevronLeft />
                        </button>
                        <span className={styles.monthTitle}>
                            {MONTHS[viewDate.getMonth()]} {viewDate.getFullYear()}
                        </span>
                        <button type='button' className={styles.monthBtn} onClick={handleNextMonth}>
                            <FiChevronRight />
                        </button>
                    </div>

                    <div className={styles.daysGrid}>
                        {DAYS.map(day => (
                            <div key={day} className={styles.dayName}>{day}</div>
                        ))}
                        {calendarDays.map((day, idx) => {
                            const isSelected = isSameDay(day.date, selectedDate);
                            const isTodayDate = isToday(day.date);

                            return (
                                <button
                                    key={idx}
                                    type='button'
                                    className={`${styles.day} ${!day.isCurrentMonth ? styles.otherMonth : ''} ${isSelected ? styles.selected : ''} ${isTodayDate ? styles.today : ''}`}
                                    onClick={() => handleDayClick(day.date)}
                                >
                                    {day.date.getDate()}
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
};

export default DatePicker;
