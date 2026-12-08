import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Href, Tabs, useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

type TabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const TAB_ROUTES: Record<string, Href> = {
  goal: '/goal',
  bottle: '/bottle',
  index: '/',
  history: '/history',
  settings: '/settings',
};

const TAB_ICONS: Record<
  string,
  { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap; label: string }
> = {
  goal: { active: 'disc', inactive: 'disc-outline', label: 'Goal' },
  bottle: { active: 'pint', inactive: 'pint-outline', label: 'Tumbler' },
  index: { active: 'water', inactive: 'water-outline', label: 'Hydration' },
  history: { active: 'list', inactive: 'list-outline', label: 'History' },
  settings: { active: 'settings', inactive: 'settings-outline', label: 'Settings' },
};

export function FloatingTabBar({ state, descriptors }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const barContent = (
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

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel ?? iconMeta.label}
            onPress={onPress}
            style={({ pressed }) => [
              styles.tabBtn,
              isFocused && (isCenter ? styles.centerTabActive : styles.tabBtnActive),
              pressed && styles.pressed,
            ]}>
            <Ionicons
              name={isFocused ? iconMeta.active : iconMeta.inactive}
              size={isCenter ? 26 : 22}
              color={isFocused ? (isCenter ? '#FFFFFF' : '#1E6FE0') : '#4D6A96'}
            />
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          bottom: Math.max(insets.bottom, 12) + 4,
        },
      ]}>
      {Platform.OS === 'ios' && isLiquidGlassAvailable() ? (
        <GlassView
          glassEffectStyle="clear"
          isInteractive
          colorScheme="light"
          style={styles.barBlur}>
          {barContent}
        </GlassView>
      ) : (
        <BlurView intensity={28} tint="light" style={styles.barBlur}>
          {barContent}
        </BlurView>
      )}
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
  barBlur: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 32,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.88)',
    ...Platform.select({
      ios: {
        shadowColor: '#0B2A5B',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.16,
        shadowRadius: 20,
      },
      android: {
        elevation: 12,
      },
      default: {
        boxShadow: '0 10px 30px rgba(11,42,91,0.16)',
      },
    }),
  },
  bar: {
    width: '100%',
    height: 62,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 32,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  tabBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: 'rgba(30, 111, 224, 0.14)',
  },
  centerTabActive: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#1E6FE0',
    shadowColor: '#1E6FE0',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  pressed: {
    transform: [{ scale: 0.93 }],
  },
});
