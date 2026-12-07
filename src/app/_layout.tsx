import { Tabs } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { FloatingTabBar } from '@/components/FloatingTabBar';
import { OnboardingFlow } from '@/components/OnboardingFlow';
import { StartupSplash } from '@/components/StartupSplash';
import { HydrationProvider, useHydration } from '@/context/HydrationContext';

SplashScreen.preventAutoHideAsync();

function AppNavigator() {
  const { hasCompletedOnboarding, isHydratingStorage } = useHydration();
  const [showStartup, setShowStartup] = useState(true);

  if (showStartup || isHydratingStorage) {
    return <StartupSplash onFinish={() => setShowStartup(false)} />;
  }

  if (!hasCompletedOnboarding) {
    return <OnboardingFlow />;
  }

  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen name="goal" options={{ title: 'Goal' }} />
      <Tabs.Screen name="bottle" options={{ title: 'Tumbler' }} />
      <Tabs.Screen name="index" options={{ title: 'Hydration' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings' }} />
    </Tabs>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <SafeAreaProvider>
      <HydrationProvider>
        <AppNavigator />
      </HydrationProvider>
    </SafeAreaProvider>
  );
}
