// Datetime-local strings are Vietnam wall times. Slice multi-day entries at midnight.
export function daySegments<T extends { date: string; endDate?: string; allDay?: boolean }>(
  items: T[],
  day: string
) {
  const midnight = Date.parse(day + 'T00:00+07:00');
  const rows = items
    .flatMap((item) => {
      if (item.allDay || !item.date.includes('T')) return [];
      const minutes = (value: string) => (Date.parse(value.slice(0, 16) + '+07:00') - midnight) / 60000;
      const start = minutes(item.date);
      const end = item.endDate ? minutes(item.endDate) : start + 60;
      if (!(start < 1440 && end > 0 && end > start)) return [];
      return [{ item, start: Math.max(0, start), end: Math.min(1440, end), lane: 0, columns: 1 }];
    })
    .sort((a, b) => a.start - b.start || b.end - a.end);
  let lanes: number[] = [];
  let first = 0;
  function finish(until: number) {
    for (let i = first; i < until; i++) rows[i].columns = lanes.length;
    first = until;
    lanes = [];
  }
  rows.forEach((row, index) => {
    if (lanes.every((end) => end <= row.start)) finish(index);
    const lane = lanes.findIndex((end) => end <= row.start);
    row.lane = lane < 0 ? lanes.length : lane;
    lanes[row.lane] = Math.max(row.end, row.start + 25);
  });
  finish(rows.length);
  return rows;
}
