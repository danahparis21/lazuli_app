import { Ionicons } from '@expo/vector-icons';
import {
  Blur,
  Canvas,
  Circle,
  Group,
  LinearGradient as SkLinearGradient,
  Oval,
  Path,
  Shadow,
  Skia,
  Text as SkText,
  matchFont,
  rect,
  useClock,
  vec,
} from '@shopify/react-native-skia';
import { Accelerometer } from 'expo-sensors';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Animated,
  Easing,
  LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import {
  Easing as REasing,
  SharedValue,
  useDerivedValue,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { GlassCard } from '@/components/GlassCard';
import { ScreenShell } from '@/components/ScreenShell';
import { WorriedOrb } from '@/components/WorriedOrb';
import { useHydration } from '@/context/HydrationContext';
import { sendTestHydrationNotification } from '@/utils/notifications';

/* ------------------------------------------------------------------ */
/* Design tokens                                                       */
/* ------------------------------------------------------------------ */
const INK = '#171B22';
const MUTED = '#7A7F88';
const STEEL = '#3F78B3'; // desaturated accent
const STEEL_DEEP = '#2B5A93';
const GLASS = 'rgba(255,255,255,0.7)';
const GLASS_BORDER = 'rgba(255,255,255,0.95)';
const AMOUNTS = [100, 150, 250];

// Flip to -1 if the water tilts the wrong way on your phone.
const TILT_SIGN = 1;

// Water colours: softer + see-through. Pale near the surface, deeper below.
const WATER_FRONT = [
  'rgba(168,216,236,0.80)',
  'rgba(79,154,208,0.82)',
  'rgba(38,92,160,0.88)',
];
const WATER_BACK = [
  'rgba(190,226,242,0.55)',
  'rgba(110,172,218,0.55)',
  'rgba(60,112,175,0.6)',
];

const softShadow = Platform.select({
  ios: {
    shadowColor: '#2A3B66',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 22,
  },
  android: { elevation: 3 },
  default: { boxShadow: '0 10px 30px rgba(42,59,102,0.10)' },
});

/* ------------------------------------------------------------------ */
/* Water-drop geometry (drawn in a 200 x 240 box, scaled to fit)       */
/* ------------------------------------------------------------------ */
const DROP = Skia.Path.MakeFromSVGString(
  'M100 8 C100 8 22 98 22 150 A78 78 0 0 0 178 150 C178 98 100 8 100 8 Z',
)!;
const STREAK = Skia.Path.MakeFromSVGString('M56 128 C50 104 62 76 80 52')!;
const STREAK_R = Skia.Path.MakeFromSVGString('M160 162 C160 180 152 198 136 208')!;

const BOTTOM_Y = 232;
const LEVEL_RANGE = 224;
const PAD = 10;

function fmt(n: number) {
  'worklet';
  const s = String(Math.round(n));
  let out = '';
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 === 0) out += ',';
    out += s[i];
  }
  return out;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

/* ------------------------------------------------------------------ */
/* Water drop (Skia)                                                   */
/* ------------------------------------------------------------------ */
type DropProps = {
  k: number;
  goal: number;
  level: SharedValue<number>;
  tilt: SharedValue<number>;
  kick: SharedValue<number>;
  surge: SharedValue<number>;
  drink: SharedValue<number>;
  count: SharedValue<number>;
};

function WaterDrop({ k, goal, level, tilt, kick, surge, drink, count }: DropProps) {
  const clock = useClock();

  const bigFont = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
        fontSize: 46,
        fontWeight: '700',
      }),
    [],
  );
  const midFont = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
        fontSize: 17,
        fontWeight: '600',
      }),
    [],
  );
  const smallFont = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
        fontSize: 11.5,
        fontWeight: '500',
      }),
    [],
  );

  const goalText = `of ${goal.toLocaleString()} ml`;
  const mlX = 100 - midFont.measureText('ml').width / 2;
  const goalX = 100 - smallFont.measureText(goalText).width / 2;

  // Surface height + moving text
  const surfaceY = useDerivedValue(() => BOTTOM_Y - level.value * LEVEL_RANGE);
  const countText = useDerivedValue(() => fmt(count.value));
  const numX = useDerivedValue(() => {
    const s = fmt(count.value);
    let w = 0;
    for (let i = 0; i < s.length; i++) w += s[i] === ',' ? 0.28 * 46 : 0.56 * 46;
    return 100 - w / 2;
  });

  // Animated water surfaces (follow phone tilt + a gentle idle sway)
  const frontPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = clock.value / 1000;
    const slope = tilt.value + kick.value + Math.sin(t * 0.8) * 0.035;
    const amp = 2.4 + surge.value;
    const base = BOTTOM_Y - level.value * LEVEL_RANGE;
    for (let x = -4; x <= 204; x += 4) {
      const y =
        base -
        (x - 100) * slope +
        amp * Math.sin(x * 0.06 + t * 1.9) +
        amp * 0.45 * Math.sin(x * 0.13 - t * 1.3);
      if (x === -4) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.lineTo(204, 280);
    p.lineTo(-4, 280);
    p.close();
    return p.build();
  });

  const backPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = clock.value / 1000;
    const slope = tilt.value * 0.9 + kick.value * 1.2 + Math.sin(t * 0.8 + 0.6) * 0.035;
    const amp = 3 + surge.value * 1.3;
    const base = BOTTOM_Y - level.value * LEVEL_RANGE - 4;
    for (let x = -4; x <= 204; x += 4) {
      const y =
        base -
        (x - 100) * slope +
        amp * Math.sin(x * 0.045 - t * 1.4 + 2) +
        amp * 0.5 * Math.sin(x * 0.1 + t * 1.1);
      if (x === -4) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.lineTo(204, 280);
    p.lineTo(-4, 280);
    p.close();
    return p.build();
  });

  const gStart = useDerivedValue(() => vec(100, surfaceY.value - 4));
  const gEnd = useDerivedValue(() => vec(100, surfaceY.value + 150));

  // Drifting light + shade blobs (the soft, blurry movement from the references)
  const lens = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = 100 + 34 * Math.sin(t * 0.45);
    const cy = surfaceY.value + 28 + 5 * Math.sin(t * 0.9);
    const w = 66 + 12 * Math.sin(t * 0.7);
    const h = 12 + 3 * Math.sin(t * 1.1);
    return rect(cx - w / 2, cy - h / 2, w, h);
  });
  const shade = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = 100 + 40 * Math.sin(t * 0.3 + 2);
    const cy = surfaceY.value + 95 + 8 * Math.sin(t * 0.6);
    return rect(cx - 60, cy - 32, 120, 64);
  });
  const glow = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = 100 - 38 * Math.sin(t * 0.35 + 1);
    const cy = surfaceY.value + 60 + 6 * Math.sin(t * 0.5);
    return rect(cx - 45, cy - 22, 90, 44);
  });

  // Drinking effect: a droplet falls in, then a ripple spreads on the surface
  const dropletY = useDerivedValue(() =>
    drink.value < 0.3 ? 14 + (drink.value / 0.3) * (surfaceY.value - 14) : -80,
  );
  const rippleRect = useDerivedValue(() => {
    const r = Math.min(1, Math.max(0, (drink.value - 0.28) / 0.72));
    const w = 14 + r * 140;
    const h = 3 + r * 24;
    return rect(100 - w / 2, surfaceY.value - h / 2, w, h);
  });
  const rippleOpacity = useDerivedValue(() => {
    const d = drink.value;
    if (d <= 0.28 || d >= 1) return 0;
    const r = (d - 0.28) / 0.72;
    return (1 - r) * 0.9;
  });

  const numberLayer = (main: string, sub: string, glass: boolean) => {
    const shadow = glass ? <Shadow dx={0} dy={2} blur={3} color="rgba(10,40,100,0.35)" /> : null;
    return (
      <>
        <SkText x={numX} y={146} text={countText} font={bigFont} color={main}>
          {shadow}
        </SkText>
        <SkText x={mlX} y={168} text="ml" font={midFont} color={sub} />
        <SkText x={goalX} y={190} text={goalText} font={smallFont} color={sub} />
      </>
    );
  };

  return (
    <Canvas style={{ width: 200 * k + PAD * 2, height: 240 * k + PAD * 2 }}>
      <Group transform={[{ translateX: PAD }, { translateY: PAD }, { scale: k }]}>
        {/* Ground reflection */}
        <Oval rect={rect(46, 230, 108, 14)} color="rgba(50,90,150,0.28)">
          <Blur blur={5} />
        </Oval>

        {/* Glass body */}
        <Path path={DROP}>
          <SkLinearGradient
            start={vec(40, 10)}
            end={vec(170, 232)}
            colors={['rgba(255,255,255,0.95)', 'rgba(222,231,240,0.88)']}
          />
          <Shadow dx={0} dy={12} blur={14} color="rgba(45,95,160,0.28)" />
        </Path>

        <Group clip={DROP}>
          {/* Number above the water */}
          {numberLayer('#1A2433', '#6A7280', false)}

          {/* Back water layer */}
          <Path path={backPath}>
            <SkLinearGradient start={gStart} end={gEnd} colors={WATER_BACK} />
          </Path>

          {/* Front water layer */}
          <Path path={frontPath}>
            <SkLinearGradient start={gStart} end={gEnd} colors={WATER_FRONT} />
            <Blur blur={0.7} />
          </Path>

          {/* Soft drifting light and shade inside the water */}
          <Group clip={frontPath}>
            <Oval rect={shade} color="rgba(20,50,120,0.30)">
              <Blur blur={16} />
            </Oval>
            <Oval rect={glow} color="rgba(170,222,245,0.38)">
              <Blur blur={14} />
            </Oval>
            <Oval rect={lens} color="rgba(238,250,255,0.7)">
              <Blur blur={5} />
            </Oval>

            {/* Number inside the water: white, glassy */}
            {numberLayer('#FFFFFF', 'rgba(255,255,255,0.85)', true)}

            {/* Drinking ripple */}
            <Oval rect={rippleRect} style="stroke" strokeWidth={1.6} color="#FFFFFF" opacity={rippleOpacity} />
          </Group>

          {/* Falling droplet */}
          <Circle cx={100} cy={dropletY} r={4.2} color="rgba(225,244,255,0.95)" />

          {/* Glass sheen + edge shading */}
          <Path path={DROP}>
            <SkLinearGradient
              start={vec(30, 20)}
              end={vec(150, 160)}
              colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']}
              positions={[0, 0.45, 0.7]}
            />
          </Path>
          <Path path={DROP}>
            <SkLinearGradient
              start={vec(100, 120)}
              end={vec(100, 236)}
              colors={['rgba(20,50,110,0)', 'rgba(20,50,110,0.16)']}
            />
          </Path>
        </Group>

        {/* Rim + reflections */}
        <Path path={DROP} style="stroke" strokeWidth={2.4} color="rgba(255,255,255,0.95)" />
        <Path path={STREAK} style="stroke" strokeWidth={5} strokeCap="round" color="rgba(255,255,255,0.85)" />
        <Path path={STREAK_R} style="stroke" strokeWidth={3} strokeCap="round" color="rgba(255,255,255,0.4)" />
        <Circle cx={86} cy={41} r={3} color="rgba(255,255,255,0.8)" />
      </Group>
    </Canvas>
  );
}

/* ------------------------------------------------------------------ */
/* Full-page expanded 3D water (Skia)                                  */
/* ------------------------------------------------------------------ */
type FullWaterProps = {
  level: SharedValue<number>;
  tilt: SharedValue<number>;
  kick: SharedValue<number>;
  surge: SharedValue<number>;
  drink: SharedValue<number>;
};

function FullPageWater({ level, tilt, kick, surge, drink }: FullWaterProps) {
  const { width: W, height: H } = useWindowDimensions();
  const clock = useClock();

  const surfaceY = useDerivedValue(() => H - level.value * (H * 0.88));

  const frontPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = clock.value / 1000;
    const slope = tilt.value + kick.value + Math.sin(t * 0.8) * 0.035;
    const amp = 4.2 + surge.value * 1.4;
    const base = H - level.value * (H * 0.88);
    const step = 10;
    for (let x = -10; x <= W + 10; x += step) {
      const y =
        base -
        (x - W / 2) * slope +
        amp * Math.sin(x * 0.028 + t * 1.9) +
        amp * 0.45 * Math.sin(x * 0.06 - t * 1.3);
      if (x === -10) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.lineTo(W + 10, H + 40);
    p.lineTo(-10, H + 40);
    p.close();
    return p.build();
  });

  const backPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = clock.value / 1000;
    const slope = tilt.value * 0.9 + kick.value * 1.2 + Math.sin(t * 0.8 + 0.6) * 0.035;
    const amp = 5 + surge.value * 1.8;
    const base = H - level.value * (H * 0.88) - 8;
    const step = 10;
    for (let x = -10; x <= W + 10; x += step) {
      const y =
        base -
        (x - W / 2) * slope +
        amp * Math.sin(x * 0.022 - t * 1.4 + 2) +
        amp * 0.5 * Math.sin(x * 0.05 + t * 1.1);
      if (x === -10) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.lineTo(W + 10, H + 40);
    p.lineTo(-10, H + 40);
    p.close();
    return p.build();
  });

  const gStart = useDerivedValue(() => vec(W / 2, surfaceY.value - 8));
  const gEnd = useDerivedValue(() => vec(W / 2, H));

  const lens = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = W / 2 + 65 * Math.sin(t * 0.45);
    const cy = surfaceY.value + 44 + 8 * Math.sin(t * 0.9);
    const w = 130 + 24 * Math.sin(t * 0.7);
    const h = 18 + 5 * Math.sin(t * 1.1);
    return rect(cx - w / 2, cy - h / 2, w, h);
  });
  const shade = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = W / 2 + 80 * Math.sin(t * 0.3 + 2);
    const cy = surfaceY.value + 180 + 14 * Math.sin(t * 0.6);
    return rect(cx - 110, cy - 55, 220, 110);
  });
  const glow = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = W / 2 - 70 * Math.sin(t * 0.35 + 1);
    const cy = surfaceY.value + 110 + 10 * Math.sin(t * 0.5);
    return rect(cx - 90, cy - 42, 180, 84);
  });

  const dropletY = useDerivedValue(() =>
    drink.value < 0.3 ? 40 + (drink.value / 0.3) * (surfaceY.value - 40) : -80,
  );
  const rippleRect = useDerivedValue(() => {
    const r = Math.min(1, Math.max(0, (drink.value - 0.28) / 0.72));
    const w = 24 + r * 240;
    const h = 6 + r * 38;
    return rect(W / 2 - w / 2, surfaceY.value - h / 2, w, h);
  });
  const rippleOpacity = useDerivedValue(() => {
    const d = drink.value;
    if (d <= 0.28 || d >= 1) return 0;
    const r = (d - 0.28) / 0.72;
    return (1 - r) * 0.9;
  });

  return (
    <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Path path={backPath}>
        <SkLinearGradient start={gStart} end={gEnd} colors={WATER_BACK} />
      </Path>
      <Path path={frontPath}>
        <SkLinearGradient start={gStart} end={gEnd} colors={WATER_FRONT} />
        <Blur blur={0.8} />
      </Path>
      <Group clip={frontPath}>
        <Oval rect={shade} color="rgba(20,50,120,0.28)">
          <Blur blur={24} />
        </Oval>
        <Oval rect={glow} color="rgba(170,222,245,0.36)">
          <Blur blur={20} />
        </Oval>
        <Oval rect={lens} color="rgba(238,250,255,0.65)">
          <Blur blur={8} />
        </Oval>
        <Oval rect={rippleRect} style="stroke" strokeWidth={2} color="#FFFFFF" opacity={rippleOpacity} />
      </Group>
      <Circle cx={W / 2} cy={dropletY} r={5.5} color="rgba(168,216,236,0.95)" />
    </Canvas>
  );
}

/* ------------------------------------------------------------------ */
/* Home screen                                                         */
/* ------------------------------------------------------------------ */
export default function HomeScreen() {
  const router = useRouter();
  const {
    currentIntake,
    dailyGoal,
    bottleRemaining,
    bottleCapacity,
    lastSipTime,
    nextReminder,
    evaluation,
    weatherTempC,
    isHotWeather,
    logSip,
  } = useHydration();

  const [amount, setAmount] = useState(150);
  const [expanded, setExpanded] = useState(false);
  const [notifModalVisible, setNotifModalVisible] = useState(false);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [shown, setShown] = useState(0);
  const [chipText, setChipText] = useState('');

  // Skia / Reanimated values
  const level = useSharedValue(0);
  const rawTilt = useSharedValue(0);
  const kick = useSharedValue(0);
  const surge = useSharedValue(0);
  const drink = useSharedValue(1);
  const countSV = useSharedValue(0);

  // Percent counter + floating chip (plain Animated)
  const count = useRef(new Animated.Value(0)).current;
  const chip = useRef(new Animated.Value(0)).current;
  const tooMuchAnim = useRef(new Animated.Value(0)).current;
  const prev = useRef(0);
  const first = useRef(true);

  const k = Math.max(
    0.7,
    Math.min((stage.w - PAD * 2) / 200, (stage.h - PAD * 2) / 240, 2.25),
  );
  const shownPercent = Math.min(100, Math.round((shown / dailyGoal) * 100));
  const remaining = Math.max(0, dailyGoal - currentIntake);
  const waterRatio = currentIntake / Math.max(1, dailyGoal);
  const waterAtBottom = expanded && waterRatio > 0.22;
  const waterAtSummary = expanded && waterRatio > 0.34;

  // Phone movement -> water tilt (real device only; simulators have no accelerometer)
  useEffect(() => {
    let sub: { remove: () => void } | undefined;
    let cancelled = false;
    Accelerometer.isAvailableAsync()
      .then((ok) => {
        if (!ok || cancelled) return;
        Accelerometer.setUpdateInterval(40);
        sub = Accelerometer.addListener(({ x }) => {
          const v = Math.max(-0.8, Math.min(0.8, x * TILT_SIGN));
          rawTilt.value = withSpring(v, { damping: 9, stiffness: 80, mass: 0.6 });
        });
      })
      .catch(() => { });
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, [rawTilt]);

  useEffect(() => {
    const id = count.addListener(({ value }) => setShown(Math.round(value)));
    return () => count.removeListener(id);
  }, [count]);

  useEffect(() => {
    const target = 0.03 + 0.95 * Math.min(1, currentIntake / dailyGoal);
    const diff = currentIntake - prev.current;
    prev.current = currentIntake;
    const isFirst = first.current;

    if (isFirst || diff <= 0) {
      level.value = withTiming(target, {
        duration: isFirst ? 1600 : 700,
        easing: REasing.out(REasing.cubic),
      });
    } else {
      level.value = withSpring(target, { damping: 12, stiffness: 55 });
    }

    countSV.value = withTiming(currentIntake, {
      duration: isFirst ? 1600 : 1200,
      easing: REasing.out(REasing.cubic),
    });
    Animated.timing(count, {
      toValue: currentIntake,
      duration: isFirst ? 1600 : 1200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    if (!isFirst && diff > 0) {
      setChipText(`+${diff} ml`);
      chip.setValue(0);
      Animated.timing(chip, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();

      drink.value = 0;
      drink.value = withTiming(1, { duration: 1400, easing: REasing.linear });
      surge.value = withSequence(withTiming(5, { duration: 220 }), withTiming(0, { duration: 1500 }));
      kick.value = withSequence(
        withTiming(0.28, { duration: 160 }),
        withSpring(0, { damping: 4, stiffness: 70 }),
      );
    }
    first.current = false;
  }, [currentIntake, dailyGoal, level, countSV, count, chip, drink, surge, kick]);

  // Combined tilt (device motion); kick is added inside the water path
  const tilt = rawTilt;

  const onStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setStage((s) => (s.w === width && s.h === height ? s : { w: width, h: height }));
  };

  const handleLog = () => {
    if (
      evaluation.state === 'rapid_intake' ||
      evaluation.state === 'very_high_intake' ||
      evaluation.state === 'goal_exceeded'
    ) {
      tooMuchAnim.setValue(0);
      Animated.timing(tooMuchAnim, {
        toValue: 1,
        duration: 1850,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
    logSip(amount, false);
  };

  return (
    <View style={styles.screenRoot}>
      {/* Expanded Full-Page 3D Water (edge-to-edge behind clear glass UI) */}
      {expanded && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <LinearGradient
            colors={['#FFFFFF', '#F5FAFF', '#E8F3FF']}
            style={StyleSheet.absoluteFill}
          />
          <FullPageWater
            level={level}
            tilt={tilt}
            kick={kick}
            surge={surge}
            drink={drink}
          />
        </View>
      )}

      <ScreenShell scroll={false} transparent={expanded}>

        {/* Header */}
        <View style={styles.headerRow}>
          <View style={[styles.headerTitleWrap, expanded && styles.expandedHeaderPill]}>
            <Text style={styles.greeting}>{greeting()}</Text>
            <Text style={styles.title}>Hydration</Text>
            <Pressable
              onPress={() => Alert.alert(evaluation.title, evaluation.message)}
              style={({ pressed }) => [styles.statusPillTouch, pressed && styles.pressed]}>
              <GlassCard borderRadius={16} variant="clear" interactive>
                <View
                  style={[
                    styles.statusPillInner,
                    evaluation.tone === 'success' && styles.pillSuccessTint,
                    evaluation.tone === 'caution' && styles.pillCautionTint,
                    evaluation.tone === 'warning' && styles.pillWarningTint,
                  ]}>
                  {evaluation.tone === 'warning' || evaluation.tone === 'caution' ? (
                    <WorriedOrb size={16} />
                  ) : (
                    <Ionicons
                      name={evaluation.tone === 'success' ? 'checkmark-circle' : 'sunny'}
                      size={13}
                      color={evaluation.tone === 'success' ? '#1D7A50' : '#B9770E'}
                    />
                  )}
                  <Text
                    style={[
                      styles.weatherText,
                      evaluation.tone === 'warning' && { color: '#A8322D' },
                      evaluation.tone === 'caution' && { color: '#9A5B13' },
                      evaluation.tone === 'success' && { color: '#1D7A50' },
                    ]}>
                    {evaluation.state === 'below_goal'
                      ? weatherTempC !== null
                        ? `${weatherTempC}°C · every ${evaluation.recommendedIntervalMinutes}m`
                        : `Reminder every ${evaluation.recommendedIntervalMinutes}m`
                      : evaluation.title}
                  </Text>
                </View>
              </GlassCard>
            </Pressable>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              accessibilityLabel={expanded ? 'Collapse water view' : 'Expand water full screen'}
              onPress={() => setExpanded((prev) => !prev)}
              style={({ pressed }) => [
                styles.iconBtn,
                expanded && styles.iconBtnActive,
                pressed && styles.pressed,
              ]}>
              <Ionicons
                name={expanded ? 'contract-outline' : 'expand-outline'}
                size={19}
                color={expanded ? '#FFFFFF' : INK}
              />
            </Pressable>
            <Pressable
              accessibilityLabel="Hydration reminders"
              onPress={() => setNotifModalVisible(true)}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
              <Ionicons name="notifications-outline" size={19} color={INK} />
              <View style={styles.notifDot} />
            </Pressable>
          </View>
        </View>

        {/* Hero: water drop OR expanded center readout */}
        <View style={styles.stage} onLayout={onStageLayout}>
          {!expanded && stage.w > 0 && (
            <Pressable
              accessibilityLabel={`${shownPercent} percent of daily goal. Tap to log ${amount} millilitres`}
              onPress={handleLog}>
              <WaterDrop
                k={k}
                goal={dailyGoal}
                level={level}
                tilt={tilt}
                kick={kick}
                surge={surge}
                drink={drink}
                count={countSV}
              />
            </Pressable>
          )}

          {expanded && (
            <Pressable
              accessibilityLabel={`${shownPercent} percent of daily goal. Tap to log ${amount} millilitres`}
              onPress={handleLog}
              style={({ pressed }) => [pressed && styles.pressed]}>
              <GlassCard borderRadius={34} variant="clear" interactive>
                <View style={styles.expandedReadout}>
                  <Text style={styles.expandedMl}>{shown.toLocaleString()}</Text>
                  <Text style={styles.expandedUnit}>ml</Text>
                  <Text style={styles.expandedGoal}>
                    of {dailyGoal.toLocaleString()} ml · Tap to sip
                  </Text>
                </View>
              </GlassCard>
            </Pressable>
          )}

          {/* Floating +ml */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.floatChip,
              {
                opacity: chip.interpolate({
                  inputRange: [0, 0.15, 0.7, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  { translateY: chip.interpolate({ inputRange: [0, 1], outputRange: [10, -54] }) },
                  { scale: chip.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.7, 1.08, 1] }) },
                ],
              },
            ]}>
            <Text style={styles.floatChipText}>{chipText}</Text>
          </Animated.View>

          {/* Rising & fading Worried Mascot "Consuming too much water!" popup */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.tooMuchFloatWrap,
              {
                opacity: tooMuchAnim.interpolate({
                  inputRange: [0, 0.12, 0.72, 1],
                  outputRange: [0, 1, 1, 0],
                }),
                transform: [
                  {
                    translateY: tooMuchAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [24, -76],
                    }),
                  },
                  {
                    scale: tooMuchAnim.interpolate({
                      inputRange: [0, 0.18, 1],
                      outputRange: [0.8, 1.05, 1],
                    }),
                  },
                ],
              },
            ]}>
            <GlassCard borderRadius={22} variant="regular">
              <View style={styles.tooMuchFloatInner}>
                <WorriedOrb size={24} />
                <Text style={styles.tooMuchFloatText}>Consuming too much water!</Text>
              </View>
            </GlassCard>
          </Animated.View>
        </View>

        {/* Summary */}
        {expanded ? (
          <GlassCard borderRadius={22} variant="clear" style={styles.expandedSummaryWrap}>
            <View style={styles.summaryInner}>
              <Text style={[styles.percent, waterAtSummary && styles.textWhite]}>
                {shownPercent}
                <Text style={[styles.percentSign, waterAtSummary && styles.textWhiteMuted]}>%</Text>
              </Text>
              <View
                style={[
                  styles.summaryDivider,
                  waterAtSummary && { backgroundColor: 'rgba(255,255,255,0.35)' },
                ]}
              />
              <View>
                <Text style={[styles.summaryTitle, waterAtSummary && styles.textWhite]}>
                  {remaining > 0 ? `${remaining.toLocaleString()} ml to go` : 'Goal reached'}
                </Text>
                <Text style={[styles.summarySub, waterAtSummary && styles.textWhiteMuted]}>
                  Daily goal {dailyGoal.toLocaleString()} ml
                </Text>
              </View>
            </View>
          </GlassCard>
        ) : (
          <View style={styles.summary}>
            <Text style={styles.percent}>
              {shownPercent}
              <Text style={styles.percentSign}>%</Text>
            </Text>
            <View style={styles.summaryDivider} />
            <View>
              <Text style={styles.summaryTitle}>
                {remaining > 0 ? `${remaining.toLocaleString()} ml to go` : 'Goal reached'}
              </Text>
              <Text style={styles.summarySub}>Daily goal {dailyGoal.toLocaleString()} ml</Text>
            </View>
          </View>
        )}

        {/* Amount selector */}
        <View style={styles.amountRow}>
          {AMOUNTS.map((a) => {
            const active = a === amount;
            return (
              <Pressable
                key={a}
                accessibilityLabel={`Select ${a} millilitres`}
                onPress={() => setAmount(a)}
                style={({ pressed }) => [
                  styles.amountChip,
                  expanded && !active && styles.amountChipExpanded,
                  active && styles.amountChipActive,
                  pressed && styles.pressed,
                ]}>
                <Text
                  style={[
                    styles.amountText,
                    waterAtBottom && !active && styles.textWhite,
                    active && styles.amountTextActive,
                  ]}>
                  {a} ml
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Primary action: Blue Clear Glass Log a sip */}
        <Pressable
          accessibilityLabel={`Log a sip of ${amount} millilitres`}
          onPress={handleLog}
          style={({ pressed }) => [pressed && styles.pressed]}>
          <GlassCard borderRadius={28} variant="clear" interactive>
            <View style={[styles.logBar, styles.logBlueTint]}>
              <View style={styles.logIcon}>
                <Ionicons name="water" size={18} color="#1E6FE0" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.logTitle}>Log a sip</Text>
                <Text style={styles.logSub}>+{amount} ml</Text>
              </View>
              <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.65)" />
              <Ionicons
                name="chevron-forward"
                size={16}
                color="#FFFFFF"
                style={{ marginLeft: -10 }}
              />
            </View>
          </GlassCard>
        </Pressable>

        {/* Quiet clear-glass stats */}
        <GlassCard borderRadius={22} variant="clear" interactive>
          <View style={styles.statsCardInner}>
            <View style={styles.statCol}>
              <Text style={[styles.statLabel, waterAtBottom && styles.textWhiteMuted]}>Last sip</Text>
              <Text style={[styles.statValue, waterAtBottom && styles.textWhite]}>
                {lastSipTime}
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                waterAtBottom && { backgroundColor: 'rgba(255,255,255,0.28)' },
              ]}
            />
            <View style={styles.statCol}>
              <Text style={[styles.statLabel, waterAtBottom && styles.textWhiteMuted]}>
                Next reminder
              </Text>
              <Text style={[styles.statValue, waterAtBottom && styles.textWhite]}>
                {nextReminder}
              </Text>
            </View>
            <View
              style={[
                styles.statDivider,
                waterAtBottom && { backgroundColor: 'rgba(255,255,255,0.28)' },
              ]}
            />
            <Pressable
              accessibilityLabel="Open My Tumbler"
              onPress={() => router.navigate('/bottle')}
              style={({ pressed }) => [styles.statCol, pressed && styles.pressed]}>
              <Text style={[styles.statLabel, waterAtBottom && styles.textWhiteMuted]}>Tumbler</Text>
              <Text style={[styles.statValue, waterAtBottom && styles.textWhite]}>
                {bottleRemaining}/{bottleCapacity} ml
              </Text>
            </Pressable>
          </View>
        </GlassCard>
      </ScreenShell>

      {/* Notifications List Modal */}
      <Modal
        visible={notifModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNotifModalVisible(false)}>
        <Pressable
          style={styles.notifBackdrop}
          onPress={() => setNotifModalVisible(false)}>
          <Pressable onPress={() => {}} style={styles.notifModalCardWrap}>
            <GlassCard borderRadius={28} variant="regular">
              <View style={styles.notifModalInner}>
                <View style={styles.notifModalHeader}>
                  <Text style={styles.notifModalTitle}>Notifications</Text>
                  <Pressable
                    onPress={() => setNotifModalVisible(false)}
                    style={styles.notifCloseBtn}>
                    <Ionicons name="close" size={18} color={INK} />
                  </Pressable>
                </View>

                <View style={styles.notifList}>
                  {/* Hot weather alert (only if location allowed & >= 30°C) */}
                  {isHotWeather && weatherTempC !== null && (
                    <View style={styles.notifItem}>
                      <View style={[styles.notifItemIcon, { backgroundColor: '#FFE7CC' }]}>
                        <Ionicons name="sunny" size={18} color="#B85C00" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.notifItemTitle}>
                          Weather today is too hot ({weatherTempC}°C)
                        </Text>
                        <Text style={styles.notifItemBody}>
                          Warm weather increases fluid loss — sip regularly when thirsty today.
                        </Text>
                        <Text style={styles.notifItemTime}>Live local weather</Text>
                      </View>
                    </View>
                  )}

                  {/* 1. Time to Drink / Smart Reminder */}
                  <View style={styles.notifItem}>
                    <View style={[styles.notifItemIcon, { backgroundColor: '#E4F0FF' }]}>
                      <Ionicons name="water" size={18} color="#1E6FE0" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifItemTitle}>
                        {evaluation.state === 'below_goal' ? 'Time to Drink' : evaluation.title}
                      </Text>
                      <Text style={styles.notifItemBody}>
                        {evaluation.state === 'below_goal'
                          ? `Next smart reminder at ${nextReminder} (${evaluation.recommendedIntervalMinutes} min pace).`
                          : evaluation.message}
                      </Text>
                      <Text style={styles.notifItemTime}>Just now</Text>
                    </View>
                  </View>

                  {/* 2. Tumbler Empty / Refill */}
                  <View style={styles.notifItem}>
                    <View
                      style={[
                        styles.notifItemIcon,
                        { backgroundColor: bottleRemaining <= 150 ? '#FFF4E5' : '#E6F7EF' },
                      ]}>
                      <Ionicons
                        name="pint-outline"
                        size={18}
                        color={bottleRemaining <= 150 ? '#B85C00' : '#1D7A50'}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifItemTitle}>
                        {bottleRemaining <= 150
                          ? 'Tumbler is empty, time to refill'
                          : 'Tumbler synced'}
                      </Text>
                      <Text style={styles.notifItemBody}>
                        {bottleRemaining <= 150
                          ? `Only ${bottleRemaining} ml left in your ${bottleCapacity} ml Lazuli tumbler.`
                          : `${bottleRemaining} of ${bottleCapacity} ml remaining in your tumbler.`}
                      </Text>
                      <Text style={styles.notifItemTime}>Active</Text>
                    </View>
                  </View>

                  {/* 3. Daily Reset */}
                  <View style={[styles.notifItem, { borderBottomWidth: 0 }]}>
                    <View style={[styles.notifItemIcon, { backgroundColor: '#F2F4F8' }]}>
                      <Ionicons name="sunny-outline" size={18} color={STEEL} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.notifItemTitle}>
                        A new day began, hydration intake reset
                      </Text>
                      <Text style={styles.notifItemBody}>
                        Daily target set to {dailyGoal.toLocaleString()} ml.
                      </Text>
                      <Text style={styles.notifItemTime}>Today · 12:00 AM</Text>
                    </View>
                  </View>
                </View>

                <Pressable
                  onPress={() => {
                    sendTestHydrationNotification();
                    setNotifModalVisible(false);
                    Alert.alert(
                      'Test Notification Scheduled',
                      'Check your phone banner in 5 seconds!',
                    );
                  }}
                  style={({ pressed }) => [styles.notifTestBtn, pressed && styles.pressed]}>
                  <Ionicons name="notifications" size={16} color="#FFFFFF" />
                  <Text style={styles.notifTestBtnText}>Send Test Phone Alert (5s)</Text>
                </Pressable>
              </View>
            </GlassCard>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */
const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerTitleWrap: {
    flex: 1,
    alignSelf: 'flex-start',
  },
  expandedHeaderPill: {
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: GLASS_BORDER,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greeting: {
    fontSize: 12,
    color: MUTED,
    fontWeight: '500',
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: INK,
    letterSpacing: -0.8,
    lineHeight: 30,
  },
  weatherChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: GLASS_BORDER,
  },
  statusPillTouch: {
    alignSelf: 'flex-start',
    marginTop: 5,
  },
  statusPillInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  weatherText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#5A4A2E',
  },
  pillSuccessTint: {
    backgroundColor: 'rgba(230,247,239,0.45)',
  },
  pillCautionTint: {
    backgroundColor: 'rgba(255,244,229,0.52)',
  },
  pillWarningTint: {
    backgroundColor: 'rgba(253,236,234,0.55)',
  },
  tooMuchFloatWrap: {
    position: 'absolute',
    alignSelf: 'center',
    top: '44%',
  },
  tooMuchFloatInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  tooMuchFloatText: {
    fontSize: 13,
    fontWeight: '700',
    color: INK,
  },
  textWhite: {
    color: '#FFFFFF',
  },
  textWhiteMuted: {
    color: 'rgba(255,255,255,0.85)',
  },
  logBlueTint: {
    backgroundColor: 'rgba(30, 111, 224, 0.36)',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.88)',
    borderWidth: 1,
    borderColor: GLASS_BORDER,
    alignItems: 'center',
    justifyContent: 'center',
    ...softShadow,
  },
  iconBtnActive: {
    backgroundColor: STEEL,
    borderColor: STEEL,
  },
  notifDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: STEEL,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedReadout: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 34,
  },
  expandedMl: {
    fontSize: 54,
    fontWeight: '800',
    color: INK,
    letterSpacing: -2,
    lineHeight: 58,
  },
  expandedUnit: {
    fontSize: 16,
    fontWeight: '600',
    color: STEEL_DEEP,
    marginTop: -2,
  },
  expandedGoal: {
    fontSize: 12,
    fontWeight: '500',
    color: MUTED,
    marginTop: 4,
  },
  floatChip: {
    position: 'absolute',
    alignSelf: 'center',
    top: '30%',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: INK,
  },
  floatChipText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  expandedSummaryWrap: {
    alignSelf: 'center',
  },
  summaryInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  percent: {
    fontSize: 34,
    fontWeight: '800',
    color: INK,
    letterSpacing: -1.5,
    fontVariant: ['tabular-nums'],
  },
  percentSign: {
    fontSize: 18,
    fontWeight: '700',
    color: MUTED,
    letterSpacing: 0,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(23,27,34,0.12)',
  },
  summaryTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: INK,
  },
  summarySub: {
    fontSize: 11.5,
    color: MUTED,
    marginTop: 1,
  },
  amountRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  amountChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: GLASS_BORDER,
  },
  amountChipExpanded: {
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  amountChipActive: {
    backgroundColor: INK,
    borderColor: INK,
  },
  amountText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: MUTED,
  },
  amountTextActive: {
    color: '#FFFFFF',
  },
  logWrap: {
    borderRadius: 28,
    ...Platform.select({
      ios: {
        shadowColor: STEEL_DEEP,
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
      },
      android: { elevation: 6 },
      default: { boxShadow: '0 10px 24px rgba(43,90,147,0.28)' },
    }),
  },
  logBar: {
    height: 54,
    borderRadius: 28,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  logIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  logSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 11.5,
    marginTop: 1,
  },
  statsCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(23,27,34,0.08)',
  },
  statLabel: {
    fontSize: 10.5,
    color: MUTED,
  },
  statValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: INK,
    marginTop: 1,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
  notifBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 24, 48, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  notifModalCardWrap: {
    width: '100%',
    maxWidth: 380,
  },
  notifModalInner: {
    padding: 18,
    gap: 14,
  },
  notifModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  notifModalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: INK,
  },
  notifCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifList: {
    gap: 4,
  },
  notifItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(23,27,34,0.08)',
  },
  notifItemIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  notifItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: INK,
  },
  notifItemBody: {
    fontSize: 12,
    color: MUTED,
    lineHeight: 17,
    marginTop: 2,
  },
  notifItemTime: {
    fontSize: 11,
    color: STEEL,
    fontWeight: '600',
    marginTop: 3,
  },
  notifTestBtn: {
    height: 46,
    borderRadius: 23,
    backgroundColor: '#1E6FE0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  notifTestBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});