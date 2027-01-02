import {
  BatteryMedium,
  ArrowUpRight,
  Sofa,
  BedDouble,
  Monitor,
  CookingPot,
  Bath,
  Thermometer,
  Droplet,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useEffect, useState } from 'react';
import Svg, { Path } from 'react-native-svg';
import { AppText } from '@/components/ui/text';
import { Measurement, ChartPoint, fetchChartData } from '@/lib/api';
import { timeSeries } from '@/lib/time-series';
import { formatDateTime, formatTick } from '@/lib/dates';
import { getMeasurementHealth } from '@/lib/status';
import { RoomId, roomById, useAppearance } from '@/lib/theme';
import { formatMetric } from '@/lib/utils';

const icons = {
  livingroom: Sofa,
  bedroom: BedDouble,
  office: Monitor,
  kitchen: CookingPot,
  toilet: Bath,
};

function Trend({ points, metric }: { points: ChartPoint[]; metric: 'temperature' | 'humidity' }) {
  const color = useAppearance().palette[metric];
  const samples = timeSeries(points, metric);
  if (samples.length < 2 || samples[0].time === samples[samples.length - 1].time) return null;
  const values = samples.map((sample) => sample.value);
  const low = Math.min(...values),
    spread = Math.max(...values) - low;
  const path = values
    .map(
      (v, i) =>
        `${i ? 'L' : 'M'} ${samples[i].position * 120} ${spread ? 28 - (24 * (v - low)) / spread : 16}`,
    )
    .join(' ');
  return (
    <>
      {' '}
      <Svg width="100%" height={34} viewBox="0 0 120 34" preserveAspectRatio="none">
        <Path d={path + ' L120 34 H0 Z'} fill={color} opacity={0.09} />
        <Path d={path} fill="none" stroke={color} strokeLinejoin="round" strokeWidth={2} />
      </Svg>
      <View className="flex-row justify-between">
        {[samples[0], samples[samples.length - 1]].map((sample) => (
          <AppText key={sample.time} variant="caption" style={{ fontSize: 11, lineHeight: 15 }}>
            {formatTick(sample.time)}
          </AppText>
        ))}
      </View>
    </>
  );
}

type Props = {
  room: RoomId;
  measurement: Measurement | null;
  onPress: () => void;
  status: 'loading' | 'ready' | 'empty' | 'error';
};
export function RoomCard({ room, measurement, onPress, status }: Props) {
  const { palette } = useAppearance();
  const Icon = icons[room];
  const health = getMeasurementHealth(measurement);
  const accent = health.tone === 'good' ? palette.primary : palette[health.tone];
  const [points, setPoints] = useState<ChartPoint[]>([]);
  useEffect(() => {
    if (!measurement) return;
    const controller = new AbortController();
    fetchChartData(room, 'day', new Date().toISOString(), controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setPoints(result.points);
      })
      .catch(() => {
        if (!controller.signal.aborted) setPoints([]);
      });
    return () => controller.abort();
  }, [room, measurement]);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-1 rounded-card bg-dashboard-surface p-5"
      style={({ pressed }) => ({
        minHeight: 268,
        transitionProperty: ['opacity', 'transform'],
        transitionDuration: 150,
        transform: [{ scale: pressed ? 0.98 : 1 }],
        opacity: pressed ? 0.75 : 1,
        boxShadow: '0 4px 18px rgba(9,53,52,0.05)',
      })}>
      <View className="flex-row items-center gap-3">
        <View className="rounded-full bg-dashboard-soft p-3">
          <Icon size={21} color={palette.primary} />
        </View>
        <View className="flex-1">
          <AppText variant="subtitle">{roomById[room].label}</AppText>
          <AppText
            variant="caption"
            style={{ color: status === 'error' ? palette.danger : accent, fontSize: 13 }}>
            {status === 'error'
              ? 'Connection error'
              : status === 'loading'
                ? 'Updating…'
                : health.label}
          </AppText>
        </View>
        <ArrowUpRight color={palette.muted} size={20} />
      </View>
      <View className="my-5 flex-row gap-3">
        {(['temperature', 'humidity'] as const).map((key) => {
          const Symbol = key === 'temperature' ? Thermometer : Droplet;
          return (
            <View key={key} className="flex-1 gap-1">
              <View className="flex-row items-center gap-1">
                <Symbol size={16} color={palette[key]} />
                <AppText variant="caption" style={{ fontSize: 12 }}>
                  {key === 'temperature' ? 'Temperature' : 'Humidity'}
                </AppText>
              </View>
              <AppText variant="metric">
                {formatMetric(measurement?.[key])}
                <AppText className="text-dashboard-muted">
                  {' '}
                  {key === 'temperature' ? '°C' : '%'}
                </AppText>
              </AppText>
              {measurement && <Trend points={points} metric={key} />}
            </View>
          );
        })}
      </View>
      <View className="mt-auto flex-row items-center gap-2 border-t border-dashboard-border pt-3">
        <AppText className="flex-1" variant="caption">
          {measurement
            ? formatDateTime(measurement.ts)
            : status === 'error'
              ? 'Unable to load reading'
              : status === 'loading'
                ? 'Checking sensor…'
                : 'No readings yet'}
        </AppText>
        {measurement?.batteryPercentage != null && (
          <>
            <BatteryMedium color={palette.muted} size={17} />
            <AppText variant="caption">{measurement.batteryPercentage}%</AppText>
          </>
        )}
      </View>
    </Pressable>
  );
}
