import { useAppearance } from '@/lib/theme';
import { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, View } from 'react-native';
import Svg, { Circle, G, Line, Path, Text as SvgText } from 'react-native-svg';

import { AppText } from '@/components/ui/text';
import { ChartPoint } from '@/lib/api';
import { timeSeries, timeTicks } from '@/lib/time-series';
import { formatTick, formatTickDate } from '@/lib/dates';
import { getMetricStats } from '@/lib/status';
import { formatMetric } from '@/lib/utils';

type MetricLineChartProps = {
  color: string;
  points: ChartPoint[];
  title: string;
  unit: string;
  valueKey: 'temperature' | 'humidity';
};

const chartHeight = 188;
const chartPadding = {
  top: 18,
  right: 22,
  bottom: 52,
  left: 42,
};

export function MetricLineChart({ color, points, title, unit, valueKey }: MetricLineChartProps) {
  const { palette } = useAppearance();
  const [selected, select] = useState<ChartPoint | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);

  const values = useMemo(() => timeSeries(points, valueKey), [points, valueKey]);
  const latest = values.at(-1)?.value;
  const stats = getMetricStats(points, valueKey);
  const chartWidth = viewportWidth || 320;
  const plotWidth = chartWidth - chartPadding.left - chartPadding.right;
  const plotHeight = chartHeight - chartPadding.top - chartPadding.bottom;
  const minValue = values.length ? Math.min(...values.map((point) => point.value)) : 0;
  const maxValue = values.length ? Math.max(...values.map((point) => point.value)) : 0;
  const range = maxValue - minValue || 1;
  const paddedMin = minValue - range * 0.12;
  const paddedMax = maxValue + range * 0.12;
  const paddedRange = paddedMax - paddedMin || 1;

  const ticks = values.length
    ? timeTicks(values[0].time, values[values.length - 1].time, plotWidth)
    : [];
  const coordinates = values.map((point) => {
    const x = chartPadding.left + point.position * plotWidth;
    const y = chartPadding.top + ((paddedMax - point.value) / paddedRange) * plotHeight;

    return { ...point, x, y };
  });

  const path = coordinates
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ');

  function onLayout(event: LayoutChangeEvent) {
    setViewportWidth(event.nativeEvent.layout.width);
  }

  return (
    <View className="gap-3 rounded-card border border-dashboard-border bg-dashboard-surface p-4">
      <View className="flex-row items-start justify-between gap-3">
        <View>
          <AppText variant="label">{title}</AppText>
          <AppText variant="metric">
            {formatMetric(latest)}
            <AppText className="text-xl text-dashboard-muted"> {unit}</AppText>
          </AppText>
        </View>
        {stats ? (
          <View className="items-end">
            <AppText variant="caption">
              Avg {formatMetric(stats.average)} {unit}
            </AppText>
            <AppText variant="caption">
              High {formatMetric(stats.high)} {unit}
            </AppText>
            <AppText variant="caption">
              Low {formatMetric(stats.low)} {unit}
            </AppText>
          </View>
        ) : null}
      </View>

      {values.length ? (
        <View onLayout={onLayout}>
          <Pressable
            accessibilityLabel="Inspect chart"
            onPress={(event) => {
              const native = event.nativeEvent;
              const x =
                'offsetX' in native && typeof native.offsetX === 'number'
                  ? native.offsetX
                  : native.locationX;
              const nearest = coordinates.reduce((best, current) =>
                Math.abs(current.x - x) < Math.abs(best.x - x) ? current : best,
              );
              select(nearest.point);
            }}>
            <Svg pointerEvents="none" height={chartHeight} width={chartWidth}>
              {[0, 0.5, 1].map((ratio) => {
                const y = chartPadding.top + ratio * plotHeight;
                const value = paddedMax - ratio * paddedRange;

                return (
                  <G key={ratio}>
                    <Line
                      stroke={palette.border}
                      strokeDasharray="4 6"
                      strokeWidth={1}
                      x1={chartPadding.left}
                      x2={chartWidth - chartPadding.right}
                      y1={y}
                      y2={y}
                    />
                    <SvgText
                      fill={palette.muted}
                      fontSize={11}
                      textAnchor="end"
                      x={chartPadding.left - 8}
                      y={y + 4}>
                      {formatMetric(value)}
                    </SvgText>
                  </G>
                );
              })}

              {ticks.map(({ time, position }) => {
                const x = chartPadding.left + position * plotWidth;
                return (
                  <G key={time}>
                    <Line
                      x1={x}
                      x2={x}
                      y1={chartPadding.top}
                      y2={chartHeight - chartPadding.bottom + 5}
                      stroke={palette.border}
                      strokeDasharray="3 5"
                    />
                    <SvgText
                      x={x}
                      y={chartHeight - 27}
                      textAnchor="middle"
                      fill={palette.text}
                      fontSize={12}>
                      {formatTick(time)}
                    </SvgText>
                    <SvgText
                      x={x}
                      y={chartHeight - 10}
                      textAnchor="middle"
                      fill={palette.muted}
                      fontSize={11}>
                      {formatTickDate(time)}
                    </SvgText>
                  </G>
                );
              })}
              <Path
                d={path}
                fill="none"
                stroke={color}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth={3}
              />

              {coordinates.map((point, index) =>
                index === coordinates.length - 1 || point.point === selected ? (
                  <Circle
                    key={index}
                    cx={point.x}
                    cy={point.y}
                    r={5}
                    fill={color}
                    stroke={palette.surface}
                    strokeWidth={2}
                  />
                ) : null,
              )}
            </Svg>
          </Pressable>
          {selected && points.includes(selected) && (
            <AppText variant="caption">
              {new Date(selected.timestamp).toLocaleDateString()} ·{' '}
              {formatTick(Date.parse(selected.timestamp))} · {formatMetric(selected[valueKey])}{' '}
              {unit}
            </AppText>
          )}
        </View>
      ) : (
        <View className="h-36 items-center justify-center rounded-card bg-dashboard-soft px-4">
          <AppText className="text-center" variant="caption">
            No chart points yet.
          </AppText>
        </View>
      )}
    </View>
  );
}
