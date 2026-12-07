import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useHydration } from '@/context/HydrationContext';

type FlowStage = 'slides' | 'connect' | 'name';

const SLIDES = [
  {
    key: 'meet',
    badge: '01 · WELCOME TO ORBYTE',
    title: 'Meet LAZULI',
    body: 'Smart Hydration for a Brighter You. Your intelligent tumbler companion that keeps every sip effortless.',
    image: require('@/assets/images/LAZULI.png'),
  },
  {
    key: 'layers',
    badge: '02 · SMART DESIGN',
    title: 'Smart Display & Sensors',
    body: 'Insulated stainless body, live temperature display, and hydration monitoring designed to keep your water just right.',
    image: require('@/assets/images/lazuli-exploded.png'),
  },
  {
    key: 'goals',
    badge: '03 · DAILY HABITS',
    title: 'Personalized Goals',
    body: 'Calculate your ideal daily intake, log simulated sips with one tap, and get gentle reminders when it is hot.',
    image: require('@/assets/images/lazuli-mark.png'),
  },
];

const NAME_SUGGESTIONS = ['My Lazuli', 'Desk Tumbler', 'Gym Bottle', 'Travel Cup'];

export function OnboardingFlow() {
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useHydration();

  const [stage, setStage] = useState<FlowStage>('slides');
  const [slideIndex, setSlideIndex] = useState(0);
  const [connectState, setConnectState] = useState<'idle' | 'scanning' | 'connected'>('idle');
  const [tumblerName, setTumblerName] = useState('My Lazuli');

  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (stage === 'connect' && connectState === 'scanning') {
      const loop = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.12,
            duration: 550,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 550,
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
      return () => loop.stop();
    } else {
      pulseAnim.setValue(1);
    }
  }, [connectState, pulseAnim, stage]);

  const handleNextSlide = () => {
    if (slideIndex < SLIDES.length - 1) {
      setSlideIndex((prev) => prev + 1);
    } else {
      setStage('connect');
    }
  };

  const handleConnect = () => {
    if (connectState !== 'idle') return;
    setConnectState('scanning');
    setTimeout(() => {
      setConnectState('connected');
    }, 1200);
  };

  const currentSlide = SLIDES[slideIndex];

  return (
    <LinearGradient
      colors={['#BFE0FF', '#E6F2FF', '#F2F8FF']}
      locations={[0, 0.45, 1]}
      style={styles.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingTop: Math.max(insets.top + 16, 54),
              paddingBottom: Math.max(insets.bottom + 24, 36),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          {stage === 'slides' && (
            <>
              {/* Top Bar */}
              <View style={styles.topRow}>
                <View style={styles.brandMini}>
                  <Image
                    source={require('@/assets/images/orbyte-logo.png')}
                    style={styles.miniLogo}
                    resizeMode="contain"
                  />
                  <Text style={styles.brandMiniText}>ORBYTE · LAZULI</Text>
                </View>
                <Pressable onPress={() => setStage('connect')} style={styles.skipBtn}>
                  <Text style={styles.skipText}>Skip</Text>
                </Pressable>
              </View>

              {/* Slide Visual */}
              <View style={styles.visualCard}>
                <Image
                  source={currentSlide.image}
                  style={
                    currentSlide.key === 'goals'
                      ? styles.slideImageMark
                      : styles.slideImageTumbler
                  }
                  resizeMode="contain"
                />
              </View>

              {/* Slide Copy */}
              <View style={styles.copyBlock}>
                <Text style={styles.eyebrow}>{currentSlide.badge}</Text>
                <Text style={styles.heading}>{currentSlide.title}</Text>
                <Text style={styles.body}>{currentSlide.body}</Text>
              </View>

              {/* Dots */}
              <View style={styles.dotsRow}>
                {SLIDES.map((s, idx) => (
                  <Pressable
                    key={s.key}
                    onPress={() => setSlideIndex(idx)}
                    style={[styles.dot, idx === slideIndex && styles.dotActive]}
                  />
                ))}
              </View>

              {/* Actions */}
              <View style={styles.actionsRow}>
                {slideIndex > 0 && (
                  <Pressable
                    onPress={() => setSlideIndex((prev) => prev - 1)}
                    style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
                    <Text style={styles.secondaryBtnText}>Back</Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={handleNextSlide}
                  style={({ pressed }) => [styles.flex, pressed && styles.pressed]}>
                  <LinearGradient
                    colors={['#3C9BFF', '#1456C8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>
                      {slideIndex === SLIDES.length - 1 ? 'Connect Tumbler' : 'Next'}
                    </Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </LinearGradient>
                </Pressable>
              </View>
            </>
          )}

          {stage === 'connect' && (
            <>
              <View style={styles.topRow}>
                <Pressable onPress={() => setStage('slides')} style={styles.backLink}>
                  <Ionicons name="chevron-back" size={20} color="#1E6FE0" />
                  <Text style={styles.backLinkText}>Intro</Text>
                </Pressable>
                <Text style={styles.stepPill}>Step 1 of 2</Text>
              </View>

              <View style={styles.connectVisualWrap}>
                <Animated.View
                  style={[
                    styles.connectRing,
                    connectState === 'connected' && styles.connectRingSuccess,
                    { transform: [{ scale: pulseAnim }] },
                  ]}>
                  <Image
                    source={require('@/assets/images/LAZULI.png')}
                    style={styles.connectImage}
                    resizeMode="contain"
                  />
                </Animated.View>

                {connectState === 'connected' && (
                  <View style={styles.connectedBadge}>
                    <Ionicons name="checkmark-circle" size={18} color="#2E9E6B" />
                    <Text style={styles.connectedBadgeText}>LAZULI Tumbler Paired</Text>
                  </View>
                )}
              </View>

              <View style={styles.copyBlock}>
                <Text style={styles.eyebrow}>SIMULATED BLUETOOTH PAIRING</Text>
                <Text style={styles.heading}>
                  {connectState === 'connected'
                    ? 'Tumbler Connected!'
                    : 'Connect your tumbler'}
                </Text>
                <Text style={styles.body}>
                  {connectState === 'connected'
                    ? 'Your Lazuli smart tumbler is ready to sync simulated water levels and temperature.'
                    : 'Pair your Lazuli tumbler so the app can track your hydration progress and water temperature.'}
                </Text>
              </View>

              {connectState === 'idle' && (
                <Pressable
                  onPress={handleConnect}
                  style={({ pressed }) => [pressed && styles.pressed]}>
                  <LinearGradient
                    colors={['#3C9BFF', '#1456C8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryBtn}>
                    <Ionicons name="bluetooth" size={20} color="#FFFFFF" />
                    <Text style={styles.primaryBtnText}>Connect Tumbler</Text>
                  </LinearGradient>
                </Pressable>
              )}

              {connectState === 'scanning' && (
                <View style={styles.scanningBox}>
                  <ActivityIndicator size="small" color="#1E6FE0" />
                  <Text style={styles.scanningText}>Searching for nearby Lazuli tumbler…</Text>
                </View>
              )}

              {connectState === 'connected' && (
                <Pressable
                  onPress={() => setStage('name')}
                  style={({ pressed }) => [pressed && styles.pressed]}>
                  <LinearGradient
                    colors={['#3C9BFF', '#1456C8']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.primaryBtn}>
                    <Text style={styles.primaryBtnText}>Name Your Tumbler</Text>
                    <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                  </LinearGradient>
                </Pressable>
              )}
            </>
          )}

          {stage === 'name' && (
            <>
              <View style={styles.topRow}>
                <Pressable onPress={() => setStage('connect')} style={styles.backLink}>
                  <Ionicons name="chevron-back" size={20} color="#1E6FE0" />
                  <Text style={styles.backLinkText}>Back</Text>
                </Pressable>
                <Text style={styles.stepPill}>Step 2 of 2</Text>
              </View>

              <View style={styles.nameVisualWrap}>
                <Image
                  source={require('@/assets/images/LAZULI.png')}
                  style={styles.nameImage}
                  resizeMode="contain"
                />
              </View>

              <View style={styles.copyBlock}>
                <Text style={styles.eyebrow}>PERSONALIZE YOUR TUMBLER</Text>
                <Text style={styles.heading}>Give it a name</Text>
                <Text style={styles.body}>
                  This name will appear on your Hydration screen, Tumbler tab, and Settings.
                </Text>
              </View>

              <View style={styles.inputCard}>
                <Text style={styles.inputLabel}>Tumbler name</Text>
                <TextInput
                  value={tumblerName}
                  onChangeText={setTumblerName}
                  placeholder="e.g. My Lazuli"
                  placeholderTextColor="#7A95BA"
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
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {preset}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <Pressable
                onPress={() => completeOnboarding(tumblerName)}
                style={({ pressed }) => [pressed && styles.pressed]}>
                <LinearGradient
                  colors={['#3C9BFF', '#1456C8']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.primaryBtn}>
                  <Text style={styles.primaryBtnText}>Start Hydrating</Text>
                  <Ionicons name="water" size={18} color="#FFFFFF" />
                </LinearGradient>
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    gap: 18,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandMini: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniLogo: {
    width: 24,
    height: 24,
  },
  brandMiniText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    color: '#0B2A5B',
  },
  skipBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  skipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E6FE0',
  },
  visualCard: {
    height: 290,
    borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    shadowColor: '#1E6FE0',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 20,
    elevation: 4,
  },
  slideImageTumbler: {
    width: '100%',
    height: 240,
  },
  slideImageMark: {
    width: 150,
    height: 150,
  },
  copyBlock: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 6,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    color: '#1E6FE0',
  },
  heading: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0B2A5B',
    textAlign: 'center',
  },
  body: {
    fontSize: 14,
    color: '#2F4F80',
    textAlign: 'center',
    lineHeight: 21,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#B3D1F5',
  },
  dotActive: {
    width: 24,
    backgroundColor: '#1E6FE0',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  primaryBtn: {
    height: 54,
    borderRadius: 27,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryBtn: {
    height: 54,
    paddingHorizontal: 22,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#C9DDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  backLinkText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E6FE0',
  },
  stepPill: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2F4F80',
    backgroundColor: 'rgba(255,255,255,0.75)',
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  connectVisualWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    marginVertical: 8,
  },
  connectRing: {
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderWidth: 3,
    borderColor: '#90C4FF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  connectRingSuccess: {
    borderColor: '#2E9E6B',
  },
  connectImage: {
    width: 185,
    height: 185,
  },
  connectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E6F7EF',
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 16,
  },
  connectedBadgeText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1D7A50',
  },
  scanningBox: {
    height: 54,
    borderRadius: 27,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  scanningText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2F4F80',
  },
  nameVisualWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 180,
  },
  nameImage: {
    width: 170,
    height: 170,
  },
  inputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    gap: 12,
    shadowColor: '#1E6FE0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2F4F80',
  },
  textInput: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F2F8FF',
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#F2F8FF',
    borderWidth: 1,
    borderColor: '#C9DDF5',
  },
  chipActive: {
    backgroundColor: '#E4F0FF',
    borderColor: '#1E6FE0',
  },
  chipText: {
    fontSize: 12,
    color: '#2F4F80',
  },
  chipTextActive: {
    fontWeight: '600',
    color: '#0B2A5B',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});
