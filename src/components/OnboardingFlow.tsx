import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Animated, {
  Easing as REasing,
  FadeIn,
  FadeInDown,
  FadeOut,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AquaBackdrop } from '@/components/AquaBackdrop';
import { TumblerParts, fitTumblerWidth } from '@/components/TumblerParts';
import { PAD, WaterDrop } from '@/components/WaterDrop';
import { ORBYTE_LOGO } from '@/constants/lazuliAssets';
import { useHydration } from '@/context/HydrationContext';

const NAVY = '#0B1B4D';
const ROYAL = '#1F4FD0';
const MUTED = '#5B6A8C';
const LINE = 'rgba(31,79,208,0.14)';

type FlowStage = 'slides' | 'connect' | 'name';

const SLIDES = [
  {
    key: 'meet',
    badge: '01 · WELCOME TO ORBYTE',
    title: 'Meet ',
    accent: 'LAZULI.',
    body: 'Smart Hydration for a Brighter You. Your intelligent tumbler companion that keeps every sip effortless.',
  },
  {
    key: 'layers',
    badge: '02 · SMART DESIGN',
    title: 'Every layer, ',
    accent: 'in order.',
    body: 'Insulated stainless body, a smart display and hydration sensing. Tap the tumbler to take it apart.',
  },
  {
    key: 'goals',
    badge: '03 · DAILY HABITS',
    title: 'Goals that ',
    accent: 'fit you.',
    body: 'Get a daily target that follows the weather, log sips with one tap and receive gentle reminders.',
  },
];

const NAME_SUGGESTIONS = ['My Lazuli', 'Desk Tumbler', 'Gym Bottle', 'Travel Cup'];

/* ------------------------------------------------------------------ */
/* Small floating bubbles (like the website hero)                      */
/* ------------------------------------------------------------------ */
function FloatBubble({
  x,
  y,
  size,
  ring,
  delay,
}: {
  x: number;
  y: number;
  size: number;
  ring?: boolean;
  delay: number;
}) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 2600, easing: REasing.inOut(REasing.sin) }),
          withTiming(0, { duration: 2600, easing: REasing.inOut(REasing.sin) }),
        ),
        -1,
      ),
    );
  }, [v, delay]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: -14 * v.value }] }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: x,
          top: y,
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: ring ? 'transparent' : 'rgba(190,220,250,0.7)',
          borderWidth: ring ? 1.5 : 0,
          borderColor: 'rgba(63,111,224,0.55)',
        },
        style,
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Slide visuals                                                       */
/* ------------------------------------------------------------------ */
function HeroVisual({ w, h }: { w: number; h: number }) {
  const progress = useSharedValue(0);
  const bob = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(300, withTiming(1, { duration: 2200, easing: REasing.out(REasing.cubic) }));
    bob.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 2600, easing: REasing.inOut(REasing.sin) }),
        withTiming(0, { duration: 2600, easing: REasing.inOut(REasing.sin) }),
      ),
      -1,
    );
  }, [progress, bob]);
  const bobStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -8 * bob.value }] }));
  const tw = fitTumblerWidth(w * 0.5, h - 10, 0.06);

  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <Text numberOfLines={1} style={styles.ghost}>
        LAZULI
      </Text>
      <FloatBubble x={w * 0.12} y={h * 0.12} size={26} ring delay={0} />
      <FloatBubble x={w * 0.2} y={h * 0.62} size={12} delay={500} />
      <FloatBubble x={w * 0.82} y={h * 0.2} size={16} delay={900} />
      <FloatBubble x={w * 0.78} y={h * 0.7} size={30} ring delay={300} />
      <Animated.View style={bobStyle}>
        <TumblerParts width={tw} gap={0.06} progress={progress} />
      </Animated.View>
    </View>
  );
}

function ExplodeVisual({ w, h }: { w: number; h: number }) {
  const progress = useSharedValue(1);
  const open = useRef(false);
  useEffect(() => {
    const t = setTimeout(() => {
      open.current = true;
      progress.value = withTiming(0, { duration: 1700, easing: REasing.inOut(REasing.cubic) });
    }, 450);
    return () => clearTimeout(t);
  }, [progress]);

  const toggle = () => {
    open.current = !open.current;
    progress.value = withTiming(open.current ? 0 : 1, {
      duration: 1500,
      easing: REasing.inOut(REasing.cubic),
    });
  };

  const tw = fitTumblerWidth(w * 0.42, h - 8, 0.1);
  return (
    <Pressable onPress={toggle} style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ marginRight: w * 0.1 }}>
        <TumblerParts width={tw} gap={0.1} progress={progress} labels />
      </View>
      <Text style={styles.tapHint}>Tap to explode / assemble</Text>
    </Pressable>
  );
}

function GoalVisual({ w, h }: { w: number; h: number }) {
  const goal = 2400;
  const level = useSharedValue(0);
  const tilt = useSharedValue(0);
  const kick = useSharedValue(0);
  const surge = useSharedValue(0);
  const drink = useSharedValue(1);
  const count = useSharedValue(0);
  const total = useRef(0);

  useEffect(() => {
    const sip = () => {
      total.current = total.current >= 1800 ? 300 : total.current + 300;
      level.value = withSpring(0.03 + 0.95 * Math.min(1, total.current / goal), { damping: 12, stiffness: 55 });
      count.value = withTiming(total.current, { duration: 1100, easing: REasing.out(REasing.cubic) });
      drink.value = 0;
      drink.value = withTiming(1, { duration: 1400, easing: REasing.linear });
      surge.value = withSequence(withTiming(5, { duration: 220 }), withTiming(0, { duration: 1500 }));
      kick.value = withSequence(withTiming(0.28, { duration: 160 }), withSpring(0, { damping: 4, stiffness: 70 }));
    };
    const first = setTimeout(sip, 500);
    const id = setInterval(sip, 2600);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [count, drink, kick, level, surge]);

  const k = Math.max(0.5, Math.min((w - PAD * 2) / 200, (h - PAD * 2) / 240, 1.5));
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <WaterDrop k={k} goal={goal} level={level} tilt={tilt} kick={kick} surge={surge} drink={drink} count={count} />
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Pairing rings                                                       */
/* ------------------------------------------------------------------ */
function Ring({ active, delay, size }: { active: boolean; delay: number; size: number }) {
  const v = useSharedValue(0);
  useEffect(() => {
    if (active) {
      v.value = 0;
      v.value = withDelay(
        delay,
        withRepeat(withTiming(1, { duration: 2000, easing: REasing.out(REasing.quad) }), -1, false),
      );
    } else {
      cancelAnimation(v);
      v.value = 0;
    }
  }, [active, delay, v]);
  const style = useAnimatedStyle(() => ({
    opacity: active ? 0.55 * (1 - v.value) : 0,
    transform: [{ scale: 0.55 + v.value * 1.0 }],
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: ROYAL,
        },
        style,
      ]}
    />
  );
}

function ConnectVisual({
  w,
  h,
  scanning,
  connected,
}: {
  w: number;
  h: number;
  scanning: boolean;
  connected: boolean;
}) {
  const progress = useSharedValue(1);
  const tw = fitTumblerWidth(w * 0.3, h - 20, 0);
  const ring = Math.min(w, h) * 0.86;
  return (
    <View style={{ width: w, height: h, alignItems: 'center', justifyContent: 'center' }}>
      <Ring active={scanning} delay={0} size={ring} />
      <Ring active={scanning} delay={650} size={ring} />
      <Ring active={scanning} delay={1300} size={ring} />
      <View
        style={[
          styles.connectDisc,
          { width: ring * 0.8, height: ring * 0.8, borderRadius: ring * 0.4 },
          connected && { borderColor: ROYAL, borderWidth: 2.5 },
        ]}
      />
      <TumblerParts width={tw} gap={0} progress={progress} />
      {connected && (
        <Animated.View entering={FadeInDown.duration(450)} style={styles.pairedBadge}>
          <Ionicons name="checkmark-circle" size={18} color={ROYAL} />
          <Text style={styles.pairedText}>LAZULI paired</Text>
        </Animated.View>
      )}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */
function PrimaryButton({
  label,
  icon,
  iconLeft,
  onPress,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconLeft?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.primaryWrap, pressed && styles.pressed]}>
      <LinearGradient
        colors={['#3A74EE', '#1B3FA6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.primaryBtn}>
        {icon && iconLeft ? <Ionicons name={icon} size={20} color="#FFFFFF" /> : null}
        <Text style={styles.primaryText}>{label}</Text>
        {icon && !iconLeft ? <Ionicons name={icon} size={18} color="#FFFFFF" /> : null}
      </LinearGradient>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Flow                                                                */
/* ------------------------------------------------------------------ */
export function OnboardingFlow() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const { completeOnboarding } = useHydration();

  const [stage, setStage] = useState<FlowStage>('slides');
  const [slideIndex, setSlideIndex] = useState(0);
  const [connectState, setConnectState] = useState<'idle' | 'scanning' | 'connected'>('idle');
  const [tumblerName, setTumblerName] = useState('My Lazuli');

  const visualW = width - 48;
  const visualH = Math.min(400, Math.max(300, height * 0.42));

  const handleNextSlide = () => {
    if (slideIndex < SLIDES.length - 1) setSlideIndex((p) => p + 1);
    else setStage('connect');
  };

  const handleConnect = () => {
    if (connectState !== 'idle') return;
    setConnectState('scanning');
    setTimeout(() => setConnectState('connected'), 2400);
  };

  const slide = SLIDES[slideIndex];

  return (
    <View style={styles.root}>
      <AquaBackdrop />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingTop: Math.max(insets.top + 8, 50), paddingBottom: Math.max(insets.bottom + 20, 32) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {/* glass top bar, like the website */}
          <View style={styles.topBar}>
            <View style={styles.brandRow}>
              <Image source={ORBYTE_LOGO} style={styles.miniLogo} resizeMode="contain" />
              <Text style={styles.brandText}>ORBYTE</Text>
            </View>
            {stage === 'slides' ? (
              <Pressable onPress={() => setStage('connect')} style={styles.pill}>
                <Text style={styles.pillText}>Skip</Text>
              </Pressable>
            ) : (
              <View style={styles.pill}>
                <Text style={styles.pillText}>Step {stage === 'connect' ? 1 : 2} of 2</Text>
              </View>
            )}
          </View>

          {stage === 'slides' && (
            <>
              <Animated.View key={slide.key + 'v'} entering={FadeIn.duration(500)} exiting={FadeOut.duration(150)}>
                {slide.key === 'meet' && <HeroVisual w={visualW} h={visualH} />}
                {slide.key === 'layers' && <ExplodeVisual w={visualW} h={visualH} />}
                {slide.key === 'goals' && <GoalVisual w={visualW} h={visualH} />}
              </Animated.View>

              <Animated.View key={slide.key + 'c'} entering={FadeInDown.duration(500)} style={styles.copy}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{slide.badge}</Text>
                </View>
                <Text style={styles.heading}>
                  {slide.title}
                  <Text style={{ color: ROYAL }}>{slide.accent}</Text>
                </Text>
                <Text style={styles.body}>{slide.body}</Text>
              </Animated.View>

              <View style={styles.dotsRow}>
                {SLIDES.map((s, idx) => (
                  <Pressable
                    key={s.key}
                    onPress={() => setSlideIndex(idx)}
                    hitSlop={8}
                    style={[styles.dot, idx === slideIndex && styles.dotActive]}
                  />
                ))}
              </View>

              <View style={styles.actions}>
                {slideIndex > 0 && (
                  <Pressable
                    onPress={() => setSlideIndex((p) => p - 1)}
                    style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
                    <Text style={styles.secondaryText}>Back</Text>
                  </Pressable>
                )}
                <View style={styles.flex}>
                  <PrimaryButton
                    label={slideIndex === SLIDES.length - 1 ? 'Connect Tumbler' : 'Next'}
                    icon="arrow-forward"
                    onPress={handleNextSlide}
                  />
                </View>
              </View>
            </>
          )}

          {stage === 'connect' && (
            <>
              <Animated.View entering={FadeIn.duration(500)}>
                <ConnectVisual
                  w={visualW}
                  h={visualH}
                  scanning={connectState === 'scanning'}
                  connected={connectState === 'connected'}
                />
              </Animated.View>

              <Animated.View entering={FadeInDown.duration(500)} style={styles.copy}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>SIMULATED BLUETOOTH PAIRING</Text>
                </View>
                <Text style={styles.heading}>
                  {connectState === 'connected' ? (
                    <>
                      Tumbler <Text style={{ color: ROYAL }}>connected.</Text>
                    </>
                  ) : (
                    <>
                      Connect your <Text style={{ color: ROYAL }}>tumbler.</Text>
                    </>
                  )}
                </Text>
                <Text style={styles.body}>
                  {connectState === 'connected'
                    ? 'Your Lazuli smart tumbler is ready to sync simulated water levels and temperature.'
                    : 'Pair your Lazuli tumbler so the app can track your hydration progress and water temperature.'}
                </Text>
              </Animated.View>

              <View style={styles.actions}>
                <Pressable
                  onPress={() => setStage('slides')}
                  style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
                  <Text style={styles.secondaryText}>Intro</Text>
                </Pressable>
                <View style={styles.flex}>
                  {connectState === 'idle' && (
                    <PrimaryButton label="Connect Tumbler" icon="bluetooth" iconLeft onPress={handleConnect} />
                  )}
                  {connectState === 'scanning' && (
                    <View style={styles.scanBox}>
                      <ActivityIndicator size="small" color={ROYAL} />
                      <Text style={styles.scanText}>Searching for nearby Lazuli…</Text>
                    </View>
                  )}
                  {connectState === 'connected' && (
                    <PrimaryButton label="Name Your Tumbler" icon="arrow-forward" onPress={() => setStage('name')} />
                  )}
                </View>
              </View>
            </>
          )}

          {stage === 'name' && (
            <>
              <Animated.View entering={FadeIn.duration(500)} style={styles.nameVisual}>
                <NameTumbler name={tumblerName} />
              </Animated.View>

              <Animated.View entering={FadeInDown.duration(500)} style={styles.copy}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>PERSONALIZE YOUR TUMBLER</Text>
                </View>
                <Text style={styles.heading}>
                  Give it a <Text style={{ color: ROYAL }}>name.</Text>
                </Text>
                <Text style={styles.body}>
                  This name will appear on your Hydration screen, Tumbler tab and Settings.
                </Text>
              </Animated.View>

              <View style={styles.inputCard}>
                <Text style={styles.inputLabel}>Tumbler name</Text>
                <TextInput
                  value={tumblerName}
                  onChangeText={setTumblerName}
                  placeholder="e.g. My Lazuli"
                  placeholderTextColor="#8A97B5"
                  maxLength={24}
                  style={styles.textInput}
                />
                <View style={styles.chipsRow}>
                  {NAME_SUGGESTIONS.map((preset) => {
                    const active = tumblerName.trim() === preset;
                    return (
                      <Pressable
                        key={preset}
                        onPress={() => setTumblerName(preset)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>{preset}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.actions}>
                <Pressable
                  onPress={() => setStage('connect')}
                  style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
                  <Text style={styles.secondaryText}>Back</Text>
                </Pressable>
                <View style={styles.flex}>
                  <PrimaryButton label="Start Hydrating" icon="water" onPress={() => completeOnboarding(tumblerName)} />
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function NameTumbler({ name }: { name: string }) {
  const progress = useSharedValue(1);
  const tw = fitTumblerWidth(120, 170, 0);
  return (
    <View style={{ alignItems: 'center', gap: 22 }}>
      <TumblerParts width={tw} gap={0} progress={progress} />
      <View style={styles.nameTag}>
        <Ionicons name="pint-outline" size={14} color={ROYAL} />
        <Text style={styles.nameTagText}>{name.trim() || 'My Lazuli'}</Text>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Styles                                                              */
/* ------------------------------------------------------------------ */
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#E6F2FB' },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    gap: 16,
  },
  topBar: {
    height: 56,
    borderRadius: 28,
    paddingLeft: 18,
    paddingRight: 8,
    backgroundColor: 'rgba(255,255,255,0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Platform.select({
      ios: { shadowColor: '#2A3B66', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 18 },
      android: { elevation: 3 },
      default: {},
    }),
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  miniLogo: { width: 38, height: 24 },
  brandText: { fontSize: 15, fontWeight: '800', letterSpacing: 3, color: NAVY },
  pill: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 20,
    backgroundColor: 'rgba(31,79,208,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: { fontSize: 13, fontWeight: '700', color: ROYAL },
  ghost: {
    position: 'absolute',
    fontSize: 112,
    fontWeight: '900',
    letterSpacing: -4,
    color: 'rgba(31,79,208,0.07)',
  },
  tapHint: {
    position: 'absolute',
    bottom: 0,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    color: MUTED,
  },
  copy: { alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  badge: {
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.8)',
  },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 2, color: ROYAL },
  heading: {
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '800',
    color: NAVY,
    letterSpacing: -1,
    textAlign: 'center',
  },
  body: { fontSize: 15, lineHeight: 22, color: MUTED, textAlign: 'center' },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(31,79,208,0.22)' },
  dotActive: { width: 26, backgroundColor: ROYAL },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  primaryWrap: {
    borderRadius: 30,
    ...Platform.select({
      ios: { shadowColor: '#1B3FA6', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.3, shadowRadius: 18 },
      android: { elevation: 6 },
      default: {},
    }),
  },
  primaryBtn: {
    height: 58,
    borderRadius: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingHorizontal: 20,
  },
  primaryText: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  secondaryBtn: {
    height: 58,
    paddingHorizontal: 24,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: LINE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 15, fontWeight: '700', color: NAVY },
  connectDisc: {
    position: 'absolute',
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.95)',
  },
  pairedBadge: {
    position: 'absolute',
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.9)',
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  pairedText: { fontSize: 13, fontWeight: '700', color: ROYAL },
  scanBox: {
    height: 58,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.85)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  scanText: { fontSize: 14, fontWeight: '600', color: MUTED },
  nameVisual: { alignItems: 'center', justifyContent: 'center', minHeight: 230 },
  nameTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  nameTagText: { fontSize: 13, fontWeight: '700', color: NAVY },
  inputCard: {
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.95)',
    borderRadius: 24,
    padding: 16,
    gap: 12,
  },
  inputLabel: { fontSize: 12, fontWeight: '700', color: MUTED, letterSpacing: 0.5 },
  textInput: {
    height: 50,
    borderRadius: 16,
    backgroundColor: '#EEF4FB',
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '700',
    color: NAVY,
  },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#EEF4FB',
    borderWidth: 1,
    borderColor: LINE,
  },
  chipActive: { backgroundColor: 'rgba(31,79,208,0.12)', borderColor: ROYAL },
  chipText: { fontSize: 12, color: MUTED, fontWeight: '600' },
  chipTextActive: { color: NAVY, fontWeight: '700' },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.92 },
});