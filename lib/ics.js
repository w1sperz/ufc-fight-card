const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function downloadIcs(event) {
  const start = new Date(event.date);
  const end = new Date(start.getTime() + 3 * 3600 * 1000);
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fight Card//RU', 'BEGIN:VEVENT',
    `UID:${event.id}@fight-card`, `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
    `SUMMARY:${event.title}`, 'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'fight-night.ics';
  a.click();
  URL.revokeObjectURL(a.href);
}
