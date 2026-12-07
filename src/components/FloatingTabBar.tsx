import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Href, Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ROUTES: Record<string, Href> = {
  index: '/',
  goal: '/goal',
  bottle: '/bottle',
  history: '/history',
  settings: '/settings',
};

const TAB_ICONS: Record<string, { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap; label: string }> = {
  goal: { active: 'disc', inactive: 'disc-outline', label: 'Goal' },
  bottle: { active: 'pint', inactive: 'pint-outline', label: 'Tumbler' },
  index: { active: 'water', inactive: 'water-outline', label: 'Hydration' },
  history: { active: 'list', inactive: 'list-outline', label: 'History' },
  settings: { active: 'settings', inactive: 'settings-outline', label: 'Settings' },
};

export function FloatingTabBar({ state, descriptors }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: Math.max(insets.bottom, 12) + 4,
        },
      ]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;
          const isCenter = route.name === 'index';
          const iconMeta = TAB_ICONS[route.name] ?? {
            active: 'ellipse',
            inactive: 'ellipse-outline',
            label: route.name,
          };

          const onPress = () => {
            if (!isFocused) {
              router.navigate(TAB_ROUTES[route.name] ?? '/');
            }
          };

          if (isCenter) {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? iconMeta.label}
                onPress={onPress}
                style={({ pressed }) => [styles.centerBtnWrap, pressed && styles.pressed]}>
                <LinearGradient
                  colors={['#4DB5FF', '#1456C8']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.centerBtn}>
                  <Ionicons name="water" size={28} color="#FFFFFF" />
                </LinearGradient>
              </Pressable>
            );
          }

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? iconMeta.label}
              onPress={onPress}
              style={({ pressed }) => [
                styles.tabBtn,
                isFocused && styles.tabBtnActive,
                pressed && styles.pressed,
              ]}>
              <Ionicons
                name={isFocused ? iconMeta.active : iconMeta.inactive}
                size={23}
                color={isFocused ? '#1E6FE0' : '#4D6A96'}
              />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 20,
    right: 20,
    alignItems: 'center',
    zIndex: 50,
  },
  bar: {
    width: '100%',
    maxWidth: 420,
    height: 64,
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#0B2A5B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.2,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
      default: {
        boxShadow: '0 10px 30px rgba(11,42,91,0.2)',
      },
    }),
  },
  tabBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#E4F0FF',
  },
  centerBtnWrap: {
    marginTop: -28,
  },
  centerBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 4,
    borderColor: '#EAF4FF',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#1456C8',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
      },
      android: {
        elevation: 10,
      },
      default: {
        boxShadow: '0 12px 24px rgba(20,86,200,0.45)',
      },
    }),
  },
  pressed: {
    transform: [{ scale: 0.94 }],
  },
});
