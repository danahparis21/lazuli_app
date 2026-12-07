import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function ScreenShell({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();

  return (
    <LinearGradient
      colors={['#BFE0FF', '#E6F2FF', '#F2F8FF']}
      locations={[0, 0.4, 1]}
      style={styles.container}>
      <View pointerEvents="none" style={styles.decorCircle} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 12, 52),
            paddingBottom: 116 + insets.bottom,
          },
        ]}>
        {children}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  decorCircle: {
    position: 'absolute',
    top: -60,
    right: -50,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.45)',
  },
  scrollContent: {
    paddingHorizontal: 24,
    gap: 14,
  },
});
