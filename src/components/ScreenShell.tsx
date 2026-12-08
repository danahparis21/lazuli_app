import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

type Props = {
  children: React.ReactNode;
  /** Set to false for a fixed, no-scroll layout (used by the Home screen). */
  scroll?: boolean;
  /** Render transparent background (e.g. when full-page water is behind). */
  transparent?: boolean;
};

export function ScreenShell({ children, scroll = true, transparent = false }: Props) {
  const insets = useSafeAreaInsets();
  const paddingTop = Math.max(insets.top + 8, 48);
  const paddingBottom = 104 + insets.bottom; // clears the floating tab bar

  if (transparent) {
    return (
      <View style={styles.container}>
        {scroll ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scrollContent, { paddingTop, paddingBottom }]}>
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.fixed, { paddingTop, paddingBottom }]}>{children}</View>
        )}
      </View>
    );
  }

  return (
    <LinearGradient
      // light blue at the top, a white band through the middle, sky blue at the bottom
      colors={['#DCEBFC', '#F4F9FF', '#FFFFFF', '#F1F7FE', '#CFE6FB', '#A9D0F5']}
      locations={[0, 0.25, 0.45, 0.58, 0.8, 1]}
      start={{ x: 0.3, y: 0 }}
      end={{ x: 0.7, y: 1 }}
      style={styles.container}>
      {/* Soft blue light: top-right, mid-left and a deeper glow at the bottom */}
      <Svg
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
        viewBox="0 0 100 100"
        preserveAspectRatio="none">
        <Defs>
          <RadialGradient id="hazeTop" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#6FB1F2" stopOpacity={0.5} />
            <Stop offset="100%" stopColor="#6FB1F2" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="hazeMid" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#BFE3FF" stopOpacity={0.7} />
            <Stop offset="100%" stopColor="#BFE3FF" stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id="hazeBottom" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor="#3F86E6" stopOpacity={0.5} />
            <Stop offset="100%" stopColor="#3F86E6" stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={96} cy={2} r={48} fill="url(#hazeTop)" />
        <Circle cx={4} cy={42} r={40} fill="url(#hazeMid)" />
        <Circle cx={55} cy={108} r={62} fill="url(#hazeBottom)" />
      </Svg>

      {scroll ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingTop, paddingBottom }]}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.fixed, { paddingTop, paddingBottom }]}>{children}</View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 22,
    gap: 14,
  },
  fixed: {
    flex: 1,
    paddingHorizontal: 22,
    gap: 14,
  },
});