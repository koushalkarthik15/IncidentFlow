const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
const exact = new Intl.DateTimeFormat('en-US', { dateStyle: 'long', timeStyle: 'long' });

export function timestamp(value: string, withTime = false) {
  const date = new Date(value);
  return {
    text: day.format(date) + (withTime ? ' · ' + clock.format(date) : ''),
    title: exact.format(date),
  };
}
