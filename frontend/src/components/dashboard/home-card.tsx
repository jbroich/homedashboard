import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';
import Svg, { G, Path, Circle, Rect, Defs, LinearGradient, Stop } from 'react-native-svg';
import { AppText } from '@/components/ui/text';
import { Measurement } from '@/lib/api';
import { getMeasurementHealth } from '@/lib/status';
import { rooms } from '@/lib/theme';
import { formatMetric } from '@/lib/utils';

function localHour() {
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}

function useLocalHour() {
  // Start with the same scene on the server and during web hydration.
  const [hour, setHour] = useState(12);
  useEffect(() => {
    const update = () => setHour(localHour());
    const frame = requestAnimationFrame(update);
    const timer = setInterval(update, 60000);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => {
      cancelAnimationFrame(frame);
      clearInterval(timer);
      subscription.remove();
    };
  }, []);
  return hour;
}

function Landscape({ hour }: { hour: number }) {
  const night = hour < 6 || hour >= 20;
  const dawn = hour >= 6 && hour < 8;
  const dusk = hour >= 18 && hour < 20;
  const progress = night ? ((hour + 4) % 24) / 10 : (hour - 6) / 14;
  const x = 225 + 95 * progress;
  const y = 52 - 24 * Math.sin(Math.PI * progress);
  const horizon = night ? '#536DA4' : dawn ? '#FFD798' : dusk ? '#FF9075' : '#ABEDCB';
  return (
    <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 148 }}>
      <Svg width="100%" height="100%" viewBox="0 0 360 148" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="sky" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#52D7C6" stopOpacity={0} />
            <Stop offset="1" stopColor={horizon} stopOpacity={night ? 0.5 : 0.95} />
          </LinearGradient>
        </Defs>
        <Rect width="360" height="148" fill="url(#sky)" />
        {night &&
          [
            [26, 58],
            [67, 42],
            [117, 60],
            [154, 35],
            [201, 19],
            [338, 25],
            [172, 50],
          ].map(([cx, cy]) => (
            <Circle key={cx} cx={cx} cy={cy} r={1.3} fill="#E7FFF9" opacity={0.8} />
          ))}
        <G transform={`translate(${x} ${y})`}>
          <Circle r={28} fill="#FFF6CF" opacity={0.12} />
          {night ? (
            <Path d="M-5 -19 A20 20 0 1 1 -19 6 A17 17 0 0 0 -5 -19Z" fill="#E7FFF9" />
          ) : (
            <Circle r={20} fill={dusk ? '#FFBD83' : '#FFDF9F'} />
          )}
        </G>
        <Path
          d="M0 94L71 70L112 84L191 42L210 49L232 39L297 76L360 47V148H0Z"
          fill={night ? '#285568' : '#489E91'}
        />
        <Path
          d="M0 116L86 89L127 95L202 63L242 78L323 54L360 70V148H0Z"
          fill={night ? '#194653' : '#237B74'}
        />
        <Path d="M0 87Q84 127 182 99T360 83V148H0Z" fill="#115953" />
        <G transform="translate(201 62)">
          <Path d="M0 30L34 2L68 30V61H0Z" fill="#FFF0CF" />
          <Path d="M68 28H116V60H68Z" fill="#D9B889" />
          <Path d="M34 0H84L123 31H65Z M-7 32L34 0L40 4L1 35Z" fill="#122F38" />
          <Path d="M12 33H26V57H12Z M40 29H56V46H40Z M77 36H105V50H77Z" fill="#19434B" />
          <Path
            d="M43 32H53V43H43Z M80 39H90V47H80Z M92 39H102V47H92Z"
            fill={night || dusk ? '#FFB567' : '#BCE7E3'}
          />
        </G>
        {[
          [-2, 72],
          [27, 52],
          [53, 37],
          [143, 44],
          [165, 65],
          [185, 42],
          [324, 62],
          [345, 88],
        ].map(([x, h]) => (
          <Path
            key={x}
            transform={`translate(${x} ${126 - h}) scale(${h / 70})`}
            d="M0 0L-13 30H-8L-19 49H-12L-24 70H24L12 49H19L8 30H13Z"
            fill="#0B4243"
          />
        ))}
        <Path d="M0 108Q66 95 148 116T360 100V148H0Z" fill="#0A393C" />
        <Path d="M0 136Q114 111 198 127T360 119V148H0Z" fill="#082F34" />
      </Svg>
    </View>
  );
}

export function HomeCard({ readings }: { readings: Measurement[] }) {
  const hour = useLocalHour();
  const sky =
    hour < 6 || hour >= 20 ? '#12334C' : hour < 8 ? '#286270' : hour >= 18 ? '#62465E' : '#086961';
  const fresh = readings.filter(
    (m) => m.ts && !isNaN(Date.parse(m.ts)) && getMeasurementHealth(m).tone !== 'danger',
  );
  function average(key: 'temperature' | 'humidity') {
    const values = fresh.map((m) => m[key]).filter((v): v is number => typeof v === 'number');
    return formatMetric(
      values.length ? values.reduce((a, b) => a + b) / values.length : null,
      key === 'humidity' ? 0 : 1,
    );
  }
  return (
    <View
      className="flex-1 overflow-hidden rounded-card p-5"
      style={{
        minHeight: 268,
        backgroundColor: sky,
      }}>
      <Landscape hour={hour} />
      <AppText style={{ color: '#C8FFF1' }} variant="label">
        Home average
      </AppText>
      <View className="mt-4 flex-row gap-8">
        {(['temperature', 'humidity'] as const).map((key) => (
          <View key={key}>
            <AppText
              style={{
                color: 'white',
                fontSize: 34,
                lineHeight: 42,
                fontWeight: '700',
                letterSpacing: -1,
              }}>
              {average(key)}
              <AppText style={{ color: '#C8FFF1' }}> {key === 'temperature' ? '°C' : '%'}</AppText>
            </AppText>
            <AppText variant="caption" style={{ color: '#E2FFFA' }}>
              {key === 'temperature' ? 'Temperature' : 'Humidity'}
            </AppText>
          </View>
        ))}
      </View>
      <AppText variant="caption" style={{ marginTop: 12, color: 'white' }}>
        {fresh.length} of {rooms.length} sensors reporting
      </AppText>
    </View>
  );
}
