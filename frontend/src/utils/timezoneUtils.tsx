import i18n from 'i18next';

/**
 * Timezone utilities for converting UTC to local time
 * All backend data is stored in UTC, display in user's local timezone
 */

/**
 * Format UTC timestamp to local time string
 * @param utcDateString - ISO string in UTC (e.g., "2024-01-15T10:30:00Z")
 * @param options - Intl.DateTimeFormat options
 */
export const formatUTCToLocal = (
    utcDateString: string,
    options: Intl.DateTimeFormatOptions = {},
    { locale = 'vi-VN', timeOnly = false }: { locale?: string; timeOnly?: boolean } = {}
): string => {
    try {
        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;

        // Helper: try to parse known patterns as UTC
        const trimmed = (utcDateString || '').trim();

        let date: Date | null = null;

        // 1) If it already contains Z or an explicit offset, let Date parse it
        if (/Z$/i.test(trimmed) || /[+\-]\d{2}:\d{2}$/.test(trimmed)) {
            date = new Date(trimmed);
        } else {
            // 2) Try dd/mm/yyyy hh:mm(:ss)?
            const dmy = trimmed.replace(/\s+/g, ' ');
            const dmyMatch = dmy.match(
                /^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/
            );
            if (dmyMatch) {
                const [, day, month, year, hour, minute, second] = dmyMatch;
                date = new Date(
                    Date.UTC(
                        Number(year),
                        Number(month) - 1,
                        Number(day),
                        Number(hour),
                        Number(minute),
                        Number(second ?? '0')
                    )
                );
            } else {
                // 3) Try yyyy-mm-dd hh:mm(:ss)?
                const ymdMatch = dmy.match(
                    /^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})\s+(\d{1,2}):(\d{2})(?::(\d{2}))?$/
                );
                if (ymdMatch) {
                    const [, year, month, day, hour, minute, second] = ymdMatch;
                    date = new Date(
                        Date.UTC(
                            Number(year),
                            Number(month) - 1,
                            Number(day),
                            Number(hour),
                            Number(minute),
                            Number(second ?? '0')
                        )
                    );
                } else {
                    // 4) Last resort: try appending 'Z' (treat as UTC ISO) and parse
                    const maybeISO = trimmed + 'Z';
                    date = new Date(maybeISO);
                }
            }
        }

        if (!date || isNaN(date.getTime())) return utcDateString;

        // Choose time-only vs full datetime formatting:
        if (timeOnly) {
            return date.toLocaleTimeString(locale, { timeZone: tz, ...options });
        } else {
            return date.toLocaleString(locale, { timeZone: tz, ...options });
        }
    } catch (err) {
        console.error('Error formatting UTC date:', err);
        return utcDateString;
    }
};



/**
 * Format UTC time to local time (HH:mm format)
 */
export const formatUTCTime = (utcDateString: string): string => {
    return formatUTCToLocal(utcDateString, {
        hour: '2-digit',
        minute: '2-digit'
    });
};

/**
 * Format UTC date to local date (YYYY-MM-DD format)
 */
export const formatUTCDate = (utcDateString: string): string => {
    const formatted = formatUTCToLocal(utcDateString, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    });

    // Convert "15/01/2024" to "2024-01-15"
    const parts = formatted.split('/');
    if (parts.length === 3) {
        return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return formatted;
};

/**
 * Format UTC datetime to full readable format
 */
export const formatUTCDateTime = (utcDateString: string): string => {
    return formatUTCToLocal(utcDateString, {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
};

/**
 * Get local date string (YYYY-MM-DD) without timezone issues
 */
export const getLocalDateString = (date: Date): string => {
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
        .toISOString()
        .split('T')[0];
};

/**
 * Get today's date string in local timezone (YYYY-MM-DD)
 */
export const getTodayString = (): string => {
    return getLocalDateString(new Date());
};

/**
 * Get timestamp in milliseconds from ISO string (for sorting)
 */
export const getTimestamp = (dateString: string): number => {
    try {
        return new Date(dateString).getTime();
    } catch (error) {
        console.error('Error parsing date:', error);
        return 0;
    }
};

/**
 * Format date relative to today (Hôm nay, Hôm qua, etc.)
 */
export const formatDateRelative = (dateStr: string): string => {
    const today = getTodayString();
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);

    if (dateStr === today) {
        return i18n.t('common:timezone.today');
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = getLocalDateString(yesterday);

    if (dateStr === yesterdayStr) {
        return i18n.t('common:timezone.yesterday');
    }

    const dayKeys = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = i18n.t(`common:timezone.days.${dayKeys[date.getDay()]}`);
    const dateFormat = i18n.t('common:timezone.dateFormat');
    
    return `${dayName}, ${dateFormat.replace('{day}', String(day)).replace('{month}', String(month))}`;
};

/**
 * Format month-year (e.g., "Tháng 1 2024")
 */
export const formatMonthYear = (monthKey: string): string => {
    const [year, month] = monthKey.split('-');
    const monthNum = parseInt(month);
    const monthKeys = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
    const monthName = i18n.t(`common:timezone.months.${monthKeys[monthNum - 1]}`);
    return `${monthName} ${year}`;
};


export const utcToLocalDate = (utcStr: string): Date => {
    const d = new Date(utcStr);
    if (isNaN(d.getTime())) return d;

    // d is interpreted as UTC → we convert to local by shifting timezone
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local;
};