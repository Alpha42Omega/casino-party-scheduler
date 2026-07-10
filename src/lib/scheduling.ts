type TimeRange = { date: Date; startTime: string; endTime: string };

function sameCalendarDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

// Times are zero-padded "HH:MM" strings, so lexicographic comparison matches
// chronological order for same-day ranges. Doesn't handle events that cross
// midnight (end time earlier than start time).
export function rangesOverlap(a: TimeRange, b: TimeRange) {
  if (!sameCalendarDay(a.date, b.date)) return false;
  return a.startTime < b.endTime && b.startTime < a.endTime;
}
