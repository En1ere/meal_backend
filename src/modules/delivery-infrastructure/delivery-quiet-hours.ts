function localMinutes(at: Date, timezone: string) {
    const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: timezone,
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
    }).formatToParts(at);
    const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return Number(value.hour) * 60 + Number(value.minute);
}

function timeMinutes(value: unknown, fallback: string) {
    const text = typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : fallback;
    const [hour = '0', minute = '0'] = text.split(':');
    return Number(hour) * 60 + Number(minute);
}

export function nextQuietHoursEnd(
    at: Date,
    timezone: string,
    quiet: unknown,
    defaultStart: string,
    defaultEnd: string,
) {
    const source =
        quiet && typeof quiet === 'object' && !Array.isArray(quiet) ? (quiet as Record<string, unknown>) : {};
    const start = timeMinutes(source.start, defaultStart);
    const end = timeMinutes(source.end, defaultEnd);
    const isQuiet = (value: Date) => {
        const minute = localMinutes(value, timezone);
        return start < end ? minute >= start && minute < end : minute >= start || minute < end;
    };
    if (!isQuiet(at)) return null;
    const candidate = new Date(at);
    candidate.setUTCSeconds(0, 0);
    for (let offset = 1; offset <= 36 * 60; offset += 1) {
        candidate.setUTCMinutes(candidate.getUTCMinutes() + 1);
        if (!isQuiet(candidate)) return new Date(candidate);
    }
    return new Date(at.getTime() + 36 * 60 * 60 * 1000);
}
