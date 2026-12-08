import { Ionicons } from '@expo/vector-icons';
import {
  Blur,
  Canvas,
  Circle,
  Group,
  LinearGradient as SkLinearGradient,
  Oval,
  Path,
  RoundedRect,
  Shadow,
  Skia,
  Text as SkText,
  matchFont,
  rect,
  useClock,
  vec,
} from '@shopify/react-native-skia';
import { Accelerometer } from 'expo-sensors';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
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
import { useHydration } from '@/context/HydrationContext';

/* ------------------------------------------------------------------ */
/* Design tokens (matching Hydration screen)                           */
/* ------------------------------------------------------------------ */
const INK = '#171B22';
const MUTED = '#7A7F88';
const STEEL = '#3F78B3';
const STEEL_DEEP = '#2B5A93';
const TILT_SIGN = 1;

const WATER_FRONT = [
  'rgba(168,216,236,0.82)',
  'rgba(79,154,208,0.85)',
  'rgba(38,92,160,0.90)',
];
const WATER_BACK = [
  'rgba(190,226,242,0.58)',
  'rgba(110,172,218,0.58)',
  'rgba(60,112,175,0.62)',
];

/* ------------------------------------------------------------------ */
/* Lazuli Tumbler Geometry (200 x 310 viewBox)                         */
/* ------------------------------------------------------------------ */
const TUMBLER_BODY = Skia.Path.MakeFromSVGString(
  'M54 84 H146 Q154 84 154 94 V248 Q154 258 144 258 H56 Q46 258 46 248 V94 Q46 84 54 84 Z',
)!;
const HANDLE_ARCH = Skia.Path.MakeFromSVGString(
  'M64 44 V26 Q64 10 100 10 Q136 10 136 26 V44',
)!;
const STREAK_L = Skia.Path.MakeFromSVGString('M58 106 V232')!;
const BODY_ACCENT = Skia.Path.MakeFromSVGString(
  'M46 146 Q68 188 54 258 H46 V146 Z',
)!;
const BODY_ACCENT_R = Skia.Path.MakeFromSVGString(
  'M154 178 Q128 220 102 258 H154 V178 Z',
)!;

const BODY_BOTTOM_Y = 258;
const BODY_LEVEL_RANGE = 166;
const PAD = 10;

/* ------------------------------------------------------------------ */
/* Skia 3D Lazuli Tumbler                                              */
/* ------------------------------------------------------------------ */
type TumblerCanvasProps = {
  k: number;
  capacity: number;
  temperature: number;
  level: SharedValue<number>;
  tilt: SharedValue<number>;
  kick: SharedValue<number>;
  surge: SharedValue<number>;
  drink: SharedValue<number>;
  count: SharedValue<number>;
};

function LazuliTumblerCanvas({
  k,
  capacity,
  temperature,
  level,
  tilt,
  kick,
  surge,
  drink,
  count,
}: TumblerCanvasProps) {
  const clock = useClock();

  const bigFont = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
        fontSize: 34,
        fontWeight: '700',
      }),
    [],
  );
  const midFont = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
        fontSize: 13,
        fontWeight: '600',
      }),
    [],
  );
  const smallFont = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
        fontSize: 10.5,
        fontWeight: '500',
      }),
    [],
  );
  const oledFont = useMemo(
    () =>
      matchFont({
        fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }) as string,
        fontSize: 12,
        fontWeight: '700',
      }),
    [],
  );

  const capText = `of ${capacity} ml`;
  const mlX = 100 - midFont.measureText('ml').width / 2;
  const capX = 100 - smallFont.measureText(capText).width / 2;
  const tempStr = `${temperature}°`;
  const tempX = 100 - oledFont.measureText(tempStr).width / 2;

  const surfaceY = useDerivedValue(() => BODY_BOTTOM_Y - level.value * BODY_LEVEL_RANGE);
  const countText = useDerivedValue(() => String(Math.round(count.value)));
  const numX = useDerivedValue(() => {
    const s = String(Math.round(count.value));
    return 100 - (s.length * 0.56 * 34) / 2;
  });

  const frontPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = clock.value / 1000;
    const slope = tilt.value + kick.value + Math.sin(t * 0.8) * 0.03;
    const amp = 2.2 + surge.value;
    const base = BODY_BOTTOM_Y - level.value * BODY_LEVEL_RANGE;
    for (let x = 40; x <= 160; x += 4) {
      const y =
        base -
        (x - 100) * slope +
        amp * Math.sin(x * 0.065 + t * 1.9) +
        amp * 0.45 * Math.sin(x * 0.14 - t * 1.3);
      if (x === 40) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.lineTo(160, 270);
    p.lineTo(40, 270);
    p.close();
    return p.build();
  });

  const backPath = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const t = clock.value / 1000;
    const slope = tilt.value * 0.9 + kick.value * 1.2 + Math.sin(t * 0.8 + 0.6) * 0.03;
    const amp = 2.6 + surge.value * 1.2;
    const base = BODY_BOTTOM_Y - level.value * BODY_LEVEL_RANGE - 3;
    for (let x = 40; x <= 160; x += 4) {
      const y =
        base -
        (x - 100) * slope +
        amp * Math.sin(x * 0.05 - t * 1.4 + 2) +
        amp * 0.5 * Math.sin(x * 0.11 + t * 1.1);
      if (x === 40) p.moveTo(x, y);
      else p.lineTo(x, y);
    }
    p.lineTo(160, 270);
    p.lineTo(40, 270);
    p.close();
    return p.build();
  });

  const gStart = useDerivedValue(() => vec(100, surfaceY.value - 4));
  const gEnd = useDerivedValue(() => vec(100, BODY_BOTTOM_Y));

  const lens = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = 100 + 22 * Math.sin(t * 0.45);
    const cy = surfaceY.value + 18 + 4 * Math.sin(t * 0.9);
    const w = 48 + 10 * Math.sin(t * 0.7);
    const h = 10 + 2 * Math.sin(t * 1.1);
    return rect(cx - w / 2, cy - h / 2, w, h);
  });

  const shade = useDerivedValue(() => {
    const t = clock.value / 1000;
    const cx = 100 + 26 * Math.sin(t * 0.3 + 2);
    const cy = surfaceY.value + 70 + 6 * Math.sin(t * 0.6);
    return rect(cx - 45, cy - 22, 90, 44);
  });

  const rippleRect = useDerivedValue(() => {
    const r = Math.min(1, Math.max(0, (drink.value - 0.15) / 0.85));
    const w = 12 + r * 86;
    const h = 3 + r * 14;
    return rect(100 - w / 2, surfaceY.value - h / 2, w, h);
  });

  const rippleOpacity = useDerivedValue(() => {
    const d = drink.value;
    if (d <= 0.15 || d >= 1) return 0;
    const r = (d - 0.15) / 0.85;
    return (1 - r) * 0.9;
  });

  const numberLayer = (main: string, sub: string, glass: boolean) => {
    const shadow = glass ? <Shadow dx={0} dy={2} blur={3} color="rgba(10,40,100,0.35)" /> : null;
    return (
      <>
        <SkText x={numX} y={170} text={countText} font={bigFont} color={main}>
          {shadow}
        </SkText>
        <SkText x={mlX} y={187} text="ml" font={midFont} color={sub} />
        <SkText x={capX} y={204} text={capText} font={smallFont} color={sub} />
      </>
    );
  };

  return (
    <Canvas style={{ width: 200 * k + PAD * 2, height: 306 * k + PAD * 2 }}>
      <Group transform={[{ translateX: PAD }, { translateY: PAD }, { scale: k }]}>
        {/* Ground shadow */}
        <Oval rect={rect(52, 294, 96, 12)} color="rgba(30,70,130,0.22)">
          <Blur blur={5} />
        </Oval>

        {/* Top Carrying Handle Arch */}
        <Path
          path={HANDLE_ARCH}
          style="stroke"
          strokeWidth={11}
          strokeCap="round"
          color="#1E6FE0"
        />
        <Path
          path={HANDLE_ARCH}
          style="stroke"
          strokeWidth={4}
          strokeCap="round"
          color="rgba(130,200,255,0.45)"
        />

        {/* Lid Collar */}
        <RoundedRect x={58} y={38} width={84} height={24} r={8} color="#EAF2FA">
          <Shadow dx={0} dy={2} blur={4} color="rgba(20,50,100,0.18)" />
        </RoundedRect>
        {/* LED light strip on lid */}
        <RoundedRect x={66} y={48} width={68} height={3} r={1.5} color="#7CD0FF" />
        {/* Left glowing star pivot */}
        <Circle cx={63} cy={46} r={10} color="#1456C8" />
        <Circle cx={63} cy={46} r={4.5} color="#7CD0FF" />

        {/* Metallic Neck */}
        <RoundedRect x={64} y={62} width={72} height={22} r={4} color="#CBD6E4" />
        <RoundedRect x={70} y={64} width={16} height={18} r={2} color="rgba(255,255,255,0.65)" />

        {/* Main Tumbler Glass Body */}
        <Path path={TUMBLER_BODY}>
          <SkLinearGradient
            start={vec(46, 84)}
            end={vec(154, 258)}
            colors={['rgba(255,255,255,0.96)', 'rgba(224,234,244,0.90)']}
          />
          <Shadow dx={0} dy={10} blur={14} color="rgba(35,85,150,0.22)" />
        </Path>

        {/* Clipped Body Contents (Accents + 3D Water + Readout) */}
        <Group clip={TUMBLER_BODY}>
          {/* Subtle royal blue signature curves from Lazuli tumbler */}
          <Path path={BODY_ACCENT} color="rgba(30,111,224,0.16)" />
          <Path path={BODY_ACCENT_R} color="rgba(30,111,224,0.20)" />

          {/* Number above water */}
          {numberLayer('#1A2433', '#6A7280', false)}

          {/* Back water layer */}
          <Path path={backPath}>
            <SkLinearGradient start={gStart} end={gEnd} colors={WATER_BACK} />
          </Path>

          {/* Front water layer */}
          <Path path={frontPath}>
            <SkLinearGradient start={gStart} end={gEnd} colors={WATER_FRONT} />
            <Blur blur={0.6} />
          </Path>

          {/* Soft light & shade inside water */}
          <Group clip={frontPath}>
            <Oval rect={shade} color="rgba(20,50,120,0.28)">
              <Blur blur={14} />
            </Oval>
            <Oval rect={lens} color="rgba(238,250,255,0.68)">
              <Blur blur={5} />
            </Oval>
            {numberLayer('#FFFFFF', 'rgba(255,255,255,0.88)', true)}
            <Oval
              rect={rippleRect}
              style="stroke"
              strokeWidth={1.6}
              color="#FFFFFF"
              opacity={rippleOpacity}
            />
          </Group>

          {/* Specular Glass Highlight */}
          <Path
            path={STREAK_L}
            style="stroke"
            strokeWidth={4.5}
            strokeCap="round"
            color="rgba(255,255,255,0.75)"
          />
        </Group>

        {/* Tumbler Rim */}
        <Path path={TUMBLER_BODY} style="stroke" strokeWidth={2.2} color="rgba(255,255,255,0.95)" />

        {/* Smart Digital Base */}
        <RoundedRect x={48} y={262} width={104} height={26} r={8} color="#1E6FE0">
          <SkLinearGradient
            start={vec(48, 262)}
            end={vec(152, 288)}
            colors={['#3A8CF2', '#1456C8']}
          />
        </RoundedRect>
        {/* OLED Display Window */}
        <RoundedRect x={76} y={266} width={48} height={18} r={5} color="#0E141E" />
        <SkText x={tempX} y={279} text={tempStr} font={oledFont} color="#E6F4FF" />
        {/* Power & Droplet dots on base */}
        <Circle cx={62} cy={275} r={4} color="rgba(255,255,255,0.75)" />
        <Circle cx={138} cy={275} r={4} color="rgba(255,255,255,0.75)" />

        {/* Silver Base Foot */}
        <RoundedRect x={54} y={288} width={92} height={7} r={3.5} color="#B8C4D4" />
      </Group>
    </Canvas>
  );
}

/* ------------------------------------------------------------------ */
/* Bottle / Tumbler Screen                                             */
/* ------------------------------------------------------------------ */
export default function BottleScreen() {
  const {
    bottleName,
    bottleRemaining,
    bottleCapacity,
    temperature,
    logSip,
    refillBottle,
  } = useHydration();

  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [shown, setShown] = useState(bottleRemaining);
  const [recalibrating, setRecalibrating] = useState(false);
  const [chipText, setChipText] = useState('');

  const level = useSharedValue(bottleRemaining / Math.max(1, bottleCapacity));
  const rawTilt = useSharedValue(0);
  const kick = useSharedValue(0);
  const surge = useSharedValue(0);
  const drink = useSharedValue(1);
  const countSV = useSharedValue(bottleRemaining);

  const count = useRef(new Animated.Value(bottleRemaining)).current;
  const chip = useRef(new Animated.Value(0)).current;
  const prev = useRef(bottleRemaining);
  const first = useRef(true);

  const k = Math.max(
    0.65,
    Math.min((stage.w - PAD * 2) / 200, (stage.h - PAD * 2) / 306, 1.45),
  );
  const pct = Math.round((bottleRemaining / Math.max(1, bottleCapacity)) * 100);

  // Live phone tilt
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
      .catch(() => {});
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
    const target = 0.04 + 0.92 * Math.min(1, bottleRemaining / Math.max(1, bottleCapacity));
    const diff = bottleRemaining - prev.current;
    prev.current = bottleRemaining;
    const isFirst = first.current;

    level.value = withSpring(target, { damping: 12, stiffness: 60 });
    countSV.value = withTiming(bottleRemaining, {
      duration: isFirst ? 900 : 750,
      easing: REasing.out(REasing.cubic),
    });
    Animated.timing(count, {
      toValue: bottleRemaining,
      duration: isFirst ? 900 : 750,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();

    if (!isFirst && diff !== 0) {
      setChipText(diff > 0 ? 'Refilled!' : `${diff} ml`);
      chip.setValue(0);
      Animated.timing(chip, {
        toValue: 1,
        duration: 1300,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }).start();

      drink.value = 0;
      drink.value = withTiming(1, { duration: 1200, easing: REasing.linear });
      surge.value = withSequence(withTiming(4, { duration: 200 }), withTiming(0, { duration: 1200 }));
      kick.value = withSequence(
        withTiming(diff > 0 ? -0.22 : 0.24, { duration: 150 }),
        withSpring(0, { damping: 5, stiffness: 70 }),
      );
    }
    first.current = false;
  }, [bottleRemaining, bottleCapacity, level, countSV, count, chip, drink, surge, kick]);

  const onStageLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setStage((s) => (s.w === width && s.h === height ? s : { w: width, h: height }));
  };

  const handleTumblerSip = () => {
    logSip(150, true);
  };

  const handleRecalibrate = () => {
    if (recalibrating) return;
    setRecalibrating(true);
    kick.value = withSequence(
      withTiming(0.18, { duration: 140 }),
      withTiming(-0.18, { duration: 180 }),
      withSpring(0, { damping: 6, stiffness: 80 }),
    );
    setTimeout(() => {
      setRecalibrating(false);
      Alert.alert(
        'Scale Recalibrated',
        `Weighed ${bottleName}: ${bottleRemaining} ml remaining (${pct}% of ${bottleCapacity} ml).`,
      );
    }, 950);
  };

  return (
    <ScreenShell scroll={false}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.eyebrow}>SMART TUMBLER</Text>
          <Text style={styles.title}>{bottleName}</Text>
          <View style={styles.statusChip}>
            <View style={styles.greenDot} />
            <Text style={styles.statusChipText}>
              {recalibrating ? 'Weighing water…' : `${shown} ml · ${pct}% full`}
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityLabel="Recalibrate tumbler weight sensor"
          onPress={handleRecalibrate}
          style={({ pressed }) => [pressed && styles.pressed]}>
          <GlassCard borderRadius={20} variant="clear" interactive>
            <View style={styles.iconBtnInner}>
              {recalibrating ? (
                <ActivityIndicator size="small" color={STEEL} />
              ) : (
                <Ionicons name="scale-outline" size={19} color={INK} />
              )}
            </View>
          </GlassCard>
        </Pressable>
      </View>

      {/* Hero: 3D Skia Lazuli Tumbler */}
      <View style={styles.stage} onLayout={onStageLayout}>
        {stage.w > 0 && (
          <Pressable
            accessibilityLabel={`${bottleName} with ${bottleRemaining} ml remaining. Tap to log a sip`}
            onPress={handleTumblerSip}>
            <LazuliTumblerCanvas
              k={k}
              capacity={bottleCapacity}
              temperature={temperature}
              level={level}
              tilt={rawTilt}
              kick={kick}
              surge={surge}
              drink={drink}
              count={countSV}
            />
          </Pressable>
        )}

        {/* Floating sip / refill chip */}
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
      </View>

      {/* Action Buttons: Sip / Refill / Recalibrate */}
      <View style={styles.actionRow}>
        <Pressable
          onPress={handleTumblerSip}
          style={({ pressed }) => [styles.actionFlex, pressed && styles.pressed]}>
          <GlassCard borderRadius={22} variant="clear" interactive>
            <View style={[styles.actionBtn, styles.actionBlueTint]}>
              <Ionicons name="water" size={17} color="#FFFFFF" />
              <Text style={styles.actionBlueText}>Sip −150 ml</Text>
            </View>
          </GlassCard>
        </Pressable>

        <Pressable
          onPress={refillBottle}
          style={({ pressed }) => [styles.actionFlex, pressed && styles.pressed]}>
          <GlassCard borderRadius={22} variant="clear" interactive>
            <View style={styles.actionBtn}>
              <Ionicons name="refresh" size={17} color={STEEL} />
              <Text style={styles.actionText}>Refill</Text>
            </View>
          </GlassCard>
        </Pressable>

        <Pressable
          onPress={handleRecalibrate}
          style={({ pressed }) => [styles.actionFlex, pressed && styles.pressed]}>
          <GlassCard borderRadius={22} variant="clear" interactive>
            <View style={styles.actionBtn}>
              <Ionicons name="scale-outline" size={17} color={STEEL} />
              <Text style={styles.actionText}>Weigh</Text>
            </View>
          </GlassCard>
        </Pressable>
      </View>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: STEEL,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: INK,
    letterSpacing: -0.8,
    lineHeight: 30,
  },
  statusChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.85)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
  },
  greenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#2E9E6B',
  },
  statusChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#2F4F80',
  },
  iconBtnInner: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatChip: {
    position: 'absolute',
    alignSelf: 'center',
    top: '32%',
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
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionFlex: {
    flex: 1,
  },
  actionBtn: {
    height: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
  },
  actionBlueTint: {
    backgroundColor: 'rgba(30, 111, 224, 0.72)',
  },
  actionBlueText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '700',
    color: INK,
  },
  tempCardInner: {
    padding: 12,
    gap: 8,
  },
  tempHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tempHeaderTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: MUTED,
  },
  tempHeaderVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: INK,
  },
  tempPillsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  tempPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
  },
  tempPillActive: {
    backgroundColor: INK,
    borderColor: INK,
  },
  tempPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: INK,
  },
  tempPillTextActive: {
    color: '#FFFFFF',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});
