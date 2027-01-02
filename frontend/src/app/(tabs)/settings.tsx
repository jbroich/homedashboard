import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card } from '@/components/ui/card';
import { AppText } from '@/components/ui/text';
import { API_BASE_URL } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { rooms, useAppearance } from '@/lib/theme';

export default function SettingsScreen() {
  const { mode, setMode } = useAppearance();
  return (
    <SafeAreaView className="flex-1 bg-dashboard-background" edges={['top', 'left', 'right']}>
      <ScrollView contentContainerClassName="mx-auto w-full max-w-2xl gap-5 px-5 pb-28 pt-8">
        <View>
          <AppText variant="title">Settings</AppText>
          <AppText variant="caption">Appearance, connection and rooms</AppText>
        </View>

        <Card className="gap-3">
          <AppText variant="label">Appearance</AppText>
          <View className="flex-row gap-1">
            {(['system', 'light', 'dark'] as const).map((item) => (
              <Button
                key={item}
                className="flex-1 px-1"
                accessibilityState={{ selected: item === mode }}
                variant={item === mode ? 'primary' : 'ghost'}
                label={item[0].toUpperCase() + item.slice(1)}
                onPress={() => setMode(item)}
              />
            ))}
          </View>
        </Card>
        <Card className="gap-3">
          <AppText variant="label">API base URL</AppText>
          <AppText className="font-mono text-sm" selectable>
            {API_BASE_URL}
          </AppText>
        </Card>

        <Card className="gap-3">
          <AppText variant="label">Rooms</AppText>
          {rooms.map((room) => (
            <View className="flex-row items-center justify-between" key={room.id}>
              <AppText>{room.label}</AppText>
              <AppText variant="caption">{room.id}</AppText>
            </View>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}
