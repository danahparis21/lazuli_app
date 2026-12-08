import {
  Blur,
  Canvas,
  Circle,
  LinearGradient as SkLinearGradient,
  Path,
  RadialGradient,
  Skia,
  useClock,
  vec,
} from '@shopify/react-native-skia';
import React, { useEffect } from 'react';
import { Image, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, {
  Easing as REasing,
  SharedValue,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { AquaBackdrop } from '@/components/AquaBackdrop';
import { ORBYTE_LOGO } from '@/constants/lazuliAssets';
import { useHydration } from '@/context/HydrationContext';

const NAVY = '#0B1B4D';
const ROYAL = '#1F4FD0';
const MUTED = '#5B6A8C';
const LETTERS = ['L', 'A', 'Z', 'U', 'L', 'I'];

/* ------------------------------------------------------------------ */
/* Rising bubble inside the water                                      */
/* ------------------------------------------------------------------ */
function SkBubble({
  seed,
  width,
  height,
  surfaceY,
  clock,
}: {
  seed: number;
  width: number;
  height: number;
  surfaceY: SharedValue<number>;
  clock: SharedValue<number>;
}) {
  const baseX = ((seed * 0.6180339) % 1) * width;
  const speed = 0.05 + (seed % 5) * 0.012;
  const size = 2.5 + (seed % 4) * 1.6;

  const cy = useDerivedValue(() => {
    const f = (clock.value / 1000) * speed + seed * 0.137;
    const frac = f - Math.floor(f);
    return height - frac * Math.max(0, height - surfaceY.value);
  });
  const cx = useDerivedValue(() => baseX + Math.sin(clock.value / 900 + seed) * 8);
  const opacity = useDerivedValue(() => (surfaceY.value < height - 20 ? 0.55 : 0));

  return <Circle cx={cx} cy={cy} r={size} color="#FFFFFF" opacity={opacity} />;
}

/* ------------------------------------------------------------------ */
/* One letter of the wordmark                                          */
/* ------------------------------------------------------------------ */
function Letter({ ch, index }: { ch: string; index: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(650 + index * 90, withTiming(1, { duration: 650, easing: REasing.out(REasing.cubic) }));
  }, [v, index]);
  const style = useAnimatedStyle(() => ({
    opacity: v.value,
    transform: [{ translateY: (1 - v.value) * 16 }],
  }));
  return <Animated.Text style={[styles.letter, style]}>{ch}</Animated.Text>;
}

/* ------------------------------------------------------------------ */
/* Splash                                                              */
/* ------------------------------------------------------------------ */
export function StartupSplash({ onFinish }: { onFinish: () => void }) {
  const { hasCompletedOnboarding, bottleName } = useHydration();
  const { width, height } = useWindowDimensions();
  const clock = useClock();

  const level = useSharedValue(0); // 0 empty -> 1 full screen
  const logoIn = useSharedValue(0);
  const tagIn = useSharedValue(0);
  const content = useSharedValue(1);
  const root = useSharedValue(1);
  const float = useSharedValue(0);
  const pulse = useSharedValue(0);

  useEffect(() => {
    logoIn.value = withSpring(1, { damping: 12, stiffness: 70 });
    tagIn.value = withDelay(1250, withTiming(1, { duration: 700 }));
    float.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2200, easing: REasing.inOut(REasing.sin) }),
        withTiming(0, { duration: 2200, easing: REasing.inOut(REasing.sin) }),
      ),
      -1,
    );
    pulse.value = withRepeat(withTiming(1, { duration: 2400, easing: REasing.inOut(REasing.quad) }), -1, true);

    // the water rises, settles, then floods the screen and fades into onboarding
    level.value = withSequence(
      withTiming(0.3, { duration: 1900, easing: REasing.out(REasing.cubic) }),
      withDelay(700, withTiming(1.14, { duration: 1000, easing: REasing.inOut(REasing.cubic) })),
    );
    content.value = withDelay(2550, withTiming(0, { duration: 450 }));
    root.value = withDelay(3350, withTiming(0, { duration: 400 }));

    const timer = setTimeout(onFinish, 3800);
    return () => clearTimeout(timer);
  }, [content, float, level, logoIn, onFinish, pulse, root, tagIn]);

  /* ---- water ---- */
  const surfaceY = useDerivedValue(() => height * (1 - level.value));

  const makeWave = (offset: number, ampScale: number, speed: number, phase: number) => {
    // eslint-disable-next-line react-hooks/rules-of-hooks
    return useDerivedValue(() => {
      const p = Skia.PathBuilder.Make();
      const t = clock.value / 1000;
      const base = height * (1 - level.value) + offset;
      const amp = 9 * ampScale;
      for (let x = -10; x <= width + 10; x += 8) {
        const y =
          base +
          amp * Math.sin(x * 0.012 + t * speed + phase) +
          amp * 0.5 * Math.sin(x * 0.027 - t * speed * 0.7);
        if (x === -10) p.moveTo(x, y);
        else p.lineTo(x, y);
      }
      p.lineTo(width + 10, height + 40);
      p.lineTo(-10, height + 40);
      p.close();
      return p.build();
    });
  };
  const backWave = makeWave(-10, 1.3, 1.1, 2);
  const frontWave = makeWave(0, 1, 1.7, 0);

  const gStart = useDerivedValue(() => vec(0, surfaceY.value - 10));
  const gEnd = useDerivedValue(() => vec(0, surfaceY.value + height * 0.55));

  /* ---- logo glow ---- */
  const logoY = height * 0.4;
  const glowR = useDerivedValue(() => width * (0.42 + 0.05 * pulse.value));

  /* ---- animated styles ---- */
  const rootStyle = useAnimatedStyle(() => ({ opacity: root.value }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: content.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, logoIn.value * 1.4),
    transform: [{ scale: 0.7 + 0.3 * logoIn.value }, { translateY: -6 * float.value }],
  }));
  const tagStyle = useAnimatedStyle(() => ({
    opacity: tagIn.value,
    transform: [{ translateY: (1 - tagIn.value) * 10 }],
  }));

  return (
    <Animated.View style={[styles.root, rootStyle]}>
      <AquaBackdrop />

      <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
        {/* glow behind the logo */}
        <Circle cx={width / 2} cy={logoY} r={glowR}>
          <RadialGradient
            c={vec(width / 2, logoY)}
            r={width * 0.5}
            colors={['rgba(110,160,255,0.55)', 'rgba(110,160,255,0)']}
          />
          <Blur blur={10} />
        </Circle>

        {/* translucent water */}
        <Path path={backWave}>
          <SkLinearGradient
            start={gStart}
            end={gEnd}
            colors={['rgba(205,234,248,0.55)', 'rgba(110,172,218,0.55)', 'rgba(60,112,175,0.6)']}
          />
        </Path>
        <Path path={frontWave}>
          <SkLinearGradient
            start={gStart}
            end={gEnd}
            colors={['rgba(168,216,236,0.82)', 'rgba(79,154,208,0.85)', 'rgba(31,79,170,0.92)']}
          />
          <Blur blur={0.7} />
        </Path>
        {Array.from({ length: 14 }).map((_, i) => (
          <SkBubble key={i} seed={i + 1} width={width} height={height} surfaceY={surfaceY} clock={clock} />
        ))}
      </Canvas>

      {/* brand */}
      <Animated.View style={[styles.content, { top: logoY - 120 }, contentStyle]} pointerEvents="none">
        <Animated.View style={logoStyle}>
          <Image source={ORBYTE_LOGO} style={styles.logo} resizeMode="contain" />
        </Animated.View>

        <View style={styles.wordmark}>
          {LETTERS.map((ch, i) => (
            <Letter key={i} ch={ch} index={i} />
          ))}
        </View>

        <Animated.View style={tagStyle}>
          <Text style={styles.tagline}>
            {hasCompletedOnboarding
              ? `Welcome back · ${bottleName}`
              : 'Smart Hydration for a Brighter You'}
          </Text>
        </Animated.View>
      </Animated.View>

      <Animated.Text style={[styles.footer, tagStyle, contentStyle]}>BY ORBYTE</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#E6F2FB' },
  content: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  logo: { width: 230, height: 140 },
  wordmark: {
    flexDirection: 'row',
    gap: 11,
    marginTop: 20,
  },
  letter: {
    fontSize: 32,
    fontWeight: '800',
    color: NAVY,
  },
  tagline: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '500',
    color: MUTED,
    letterSpacing: 0.3,
  },
  footer: {
    position: 'absolute',
    bottom: 54,
    alignSelf: 'center',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 4,
    color: ROYAL,
  },
});