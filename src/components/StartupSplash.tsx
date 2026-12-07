import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, Easing, Image, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';

import { useHydration } from '@/context/HydrationContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export function StartupSplash({ onFinish }: { onFinish: () => void }) {
  const { hasCompletedOnboarding, bottleName } = useHydration();
  const logoScale = useRef(new Animated.Value(0.75)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const textOpacity = useRef(new Animated.Value(0)).current;
  const textTranslate = useRef(new Animated.Value(16)).current;
  const waveTranslateX = useRef(new Animated.Value(0)).current;
  const waveRise = useRef(new Animated.Value(120)).current;
  const bubble1 = useRef(new Animated.Value(0)).current;
  const bubble2 = useRef(new Animated.Value(0)).current;
  const screenOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 550,
        useNativeDriver: true,
      }),
      Animated.timing(waveRise, {
        toValue: 0,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.sequence([
      Animated.delay(350),
      Animated.parallel([
        Animated.timing(textOpacity, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(textTranslate, {
          toValue: 0,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    Animated.loop(
      Animated.timing(waveTranslateX, {
        toValue: -SCREEN_WIDTH,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(bubble1, {
          toValue: 1,
          duration: 2000,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(bubble1, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.delay(600),
        Animated.timing(bubble2, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(bubble2, {
          toValue: 0,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    const timer = setTimeout(() => {
      Animated.timing(screenOpacity, {
        toValue: 0,
        duration: 380,
        useNativeDriver: true,
      }).start(() => onFinish());
    }, 2300);

    return () => clearTimeout(timer);
  }, [
    bubble1,
    bubble2,
    logoOpacity,
    logoScale,
    onFinish,
    screenOpacity,
    textOpacity,
    textTranslate,
    waveRise,
    waveTranslateX,
  ]);

  const b1Y = bubble1.interpolate({ inputRange: [0, 1], outputRange: [0, -110] });
  const b1Opacity = bubble1.interpolate({ inputRange: [0, 0.2, 0.85, 1], outputRange: [0, 0.85, 0.85, 0] });
  const b2Y = bubble2.interpolate({ inputRange: [0, 1], outputRange: [0, -130] });
  const b2Opacity = bubble2.interpolate({ inputRange: [0, 0.2, 0.85, 1], outputRange: [0, 0.75, 0.75, 0] });

  return (
    <Animated.View style={[styles.root, { opacity: screenOpacity }]}>
      <LinearGradient
        colors={['#BFE0FF', '#E6F2FF', '#F2F8FF']}
        locations={[0, 0.5, 1]}
        style={styles.gradient}>
        {/* Ambient Bubbles */}
        <Animated.View
          style={[
            styles.bubble,
            styles.bubbleLeft,
            { opacity: b1Opacity, transform: [{ translateY: b1Y }] },
          ]}
        />
        <Animated.View
          style={[
            styles.bubble,
            styles.bubbleRight,
            { opacity: b2Opacity, transform: [{ translateY: b2Y }] },
          ]}
        />

        {/* Center Logo & Brand */}
        <View style={styles.centerContent}>
          <Animated.View
            style={[
              styles.logoBadge,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}>
            <Image
              source={require('@/assets/images/lazuli-mark.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </Animated.View>

          <Animated.View
            style={{
              alignItems: 'center',
              opacity: textOpacity,
              transform: [{ translateY: textTranslate }],
            }}>
            <Text style={styles.brandTitle}>L A Z U L I</Text>
            <Text style={styles.brandTagline}>
              {hasCompletedOnboarding
                ? `Welcome back · Your tumbler: ${bottleName}`
                : 'Smart Hydration for a Brighter You'}
            </Text>
          </Animated.View>
        </View>

        {/* Bottom Animated Water Wave */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.waveContainer,
            {
              transform: [{ translateY: waveRise }],
            },
          ]}>
          <Animated.View
            style={{
              width: SCREEN_WIDTH * 2,
              flexDirection: 'row',
              transform: [{ translateX: waveTranslateX }],
            }}>
            <Svg width={SCREEN_WIDTH * 2} height={190} viewBox="0 0 800 190" preserveAspectRatio="none">
              <Defs>
                <SvgLinearGradient id="splashWave" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#6EC7FF" stopOpacity="0.9" />
                  <Stop offset="55%" stopColor="#2F86F0" stopOpacity="0.95" />
                  <Stop offset="100%" stopColor="#1456C8" stopOpacity="1" />
                </SvgLinearGradient>
              </Defs>
              <Path
                d="M0 40 Q 100 10 200 40 T 400 40 T 600 40 T 800 40 L 800 190 L 0 190 Z"
                fill="url(#splashWave)"
              />
              <Path
                d="M0 54 Q 100 76 200 54 T 400 54 T 600 54 T 800 54 L 800 190 L 0 190 Z"
                fill="#4DB5FF"
                opacity={0.35}
              />
            </Svg>
          </Animated.View>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContent: {
    alignItems: 'center',
    marginTop: -60,
    zIndex: 10,
  },
  logoBadge: {
    width: 124,
    height: 124,
    borderRadius: 62,
    backgroundColor: 'rgba(255,255,255,0.88)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
    shadowColor: '#1E6FE0',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  logoImage: {
    width: 78,
    height: 78,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 6,
    color: '#0B2A5B',
  },
  brandTagline: {
    fontSize: 14,
    color: '#2F4F80',
    marginTop: 8,
    fontWeight: '500',
  },
  waveContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 190,
    overflow: 'hidden',
  },
  bubble: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.75)',
  },
  bubbleLeft: {
    width: 18,
    height: 18,
    bottom: 130,
    left: '24%',
  },
  bubbleRight: {
    width: 14,
    height: 14,
    bottom: 110,
    right: '26%',
  },
});
