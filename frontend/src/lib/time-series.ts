import type { ChartPoint } from './api';

export function timeSeries(points: ChartPoint[], metric: 'temperature' | 'humidity') {
  const values = points
    .flatMap((point) => {
      const time = Date.parse(point.timestamp);
      const value = point[metric];
      return Number.isFinite(time) && typeof value === 'number' && Number.isFinite(value)
        ? [{ point, time, value }]
        : [];
    })
    .sort((a, b) => a.time - b.time);
  const start = values[0]?.time ?? 0;
  const duration = (values.at(-1)?.time ?? start) - start;
  return values.map((sample) => ({
    ...sample,
    position: duration ? (sample.time - start) / duration : 0.5,
  }));
}

export function timeTicks(start: number, end: number, width: number) {
  if (start === end) return [{ position: 0.5, time: start }];
  const intervals = Math.max(
    1,
    Math.min(8, Math.floor(width / 56), Math.floor((end - start) / 60000)),
  );
  return Array.from({ length: intervals + 1 }, (_, index) => ({
    position: index / intervals,
    time: start + Math.round(((end - start) * index) / intervals),
  }));
}
