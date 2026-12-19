const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
const exact = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'long' });

export function duration(minutes: number | null) {
  if (minutes === null) return 'N/A';
  if (minutes === 0) return '0m';
  if (minutes < 1) return '<1m';
  const rounded = Math.round(minutes);
  const days = Math.floor(rounded / 1440);
  const hours = Math.floor(rounded / 60) % 24;
  const rest = rounded % 60;
  return [days && days + 'd', hours && hours + 'h', rest && rest + 'm'].filter(Boolean).join(' ');
}

export function timestamp(value: string, withTime = false) {
  const date = new Date(value);
  return {
    text: day.format(date) + (withTime ? ' · ' + clock.format(date) : ''),
    title: exact.format(date),
  };
}
