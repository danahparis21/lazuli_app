import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import React from 'react';
import { Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

interface GlassCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  borderRadius?: number;
  variant?: 'clear' | 'regular';
  interactive?: boolean;
}

export function GlassCard({
  children,
  style,
  intensity,
  borderRadius = 22,
  variant = 'clear',
  interactive = false,
}: GlassCardProps) {
  if (Platform.OS === 'web') {
    return (
      <View style={[styles.webFallback, { borderRadius }, style]}>
        {children}
      </View>
    );
  }

  if (Platform.OS === 'ios' && isLiquidGlassAvailable()) {
    return (
      <GlassView
        glassEffectStyle={variant}
        isInteractive={interactive}
        colorScheme="light"
        style={[styles.liquidOuter, { borderRadius }, style]}>
        {children}
      </GlassView>
    );
  }

  const blurAmount = intensity ?? (variant === 'clear' ? 20 : 40);

  return (
    <View style={[styles.outer, { borderRadius }, style]}>
      <BlurView intensity={blurAmount} tint="light" style={[styles.blur, { borderRadius }]}>
        <View
          style={[
            variant === 'clear' ? styles.clearOverlay : styles.regularOverlay,
            { borderRadius },
          ]}>
          {children}
        </View>
      </BlurView>
    </View>
  );
}

const styles = StyleSheet.create({
  liquidOuter: {
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#1B3B6F',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 18,
      },
    }),
  },
  outer: {
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    ...Platform.select({
      ios: {
        shadowColor: '#1B3B6F',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 18,
      },
      android: { elevation: 3 },
    }),
  },
  blur: {
    overflow: 'hidden',
  },
  clearOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
  },
  regularOverlay: {
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  webFallback: {
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.85)',
    overflow: 'hidden',
  },
});
