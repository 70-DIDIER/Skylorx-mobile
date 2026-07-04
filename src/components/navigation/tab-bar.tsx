import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { Icon, type IconName } from '@/components/ui/icon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ICONS: Record<string, { active: IconName; inactive: IconName; label: string }> = {
  home: { active: 'home-variant', inactive: 'home-variant-outline', label: 'Accueil' },
  devices: { active: 'devices', inactive: 'devices', label: 'Appareils' },
  automations: { active: 'flash', inactive: 'flash-outline', label: 'Scènes' },
  profile: { active: 'account', inactive: 'account-outline', label: 'Profil' },
};

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const routes = state.routes.filter((r) => ICONS[r.name]);
  const left = routes.slice(0, 2);
  const right = routes.slice(2);

  const renderTab = (route: (typeof routes)[number]) => {
    const index = state.routes.findIndex((r) => r.key === route.key);
    const focused = state.index === index;
    const cfg = ICONS[route.name];

    return (
      <Pressable
        key={route.key}
        onPress={() => {
          if (Platform.OS === 'ios') Haptics.selectionAsync();
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) navigation.navigate(route.name);
        }}
        style={{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: Spacing.two }}>
        <Icon
          name={focused ? cfg.active : cfg.inactive}
          size={24}
          color={focused ? theme.primary : theme.textSecondary}
        />
        <ThemedText
          type="caption"
          style={{
            color: focused ? theme.primary : theme.textSecondary,
            fontWeight: focused ? '700' : '500',
            fontSize: 11,
          }}>
          {cfg.label}
        </ThemedText>
      </Pressable>
    );
  };

  return (
    <View
      style={{
        position: 'absolute',
        left: Spacing.four,
        right: Spacing.four,
        bottom: Math.max(insets.bottom, Spacing.three),
      }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: theme.card,
          borderRadius: Radius.xl,
          borderCurve: 'continuous',
          paddingHorizontal: Spacing.three,
          height: 66,
          boxShadow: '0 12px 30px rgba(15, 26, 20, 0.18)',
        }}>
        {left.map(renderTab)}

        {/* FAB central — assistant vocal */}
        <View style={{ width: 64, alignItems: 'center' }}>
          <Pressable
            onPress={() => {
              if (Platform.OS === 'ios') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push('/voice');
            }}
            style={{
              position: 'absolute',
              bottom: 6,
              width: 58,
              height: 58,
              borderRadius: 29,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.primary,
              boxShadow: '0 10px 22px rgba(27, 122, 67, 0.45)',
            }}>
            <Icon name="microphone" size={26} color="#fff" />
          </Pressable>
        </View>

        {right.map(renderTab)}
      </View>
    </View>
  );
}
