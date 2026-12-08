import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Stop,
} from 'react-native-svg';

import { GlassCard } from '@/components/GlassCard';
import { ScreenShell } from '@/components/ScreenShell';
import {
  ActivityLevel,
  BiologicalSex,
  ClimateType,
  HealthCondition,
  useHydration,
} from '@/context/HydrationContext';

const INK = '#171B22';
const MUTED = '#7A7F88';
const STEEL = '#3F78B3';
const LIMIT_RED = '#C0392B';

const SEX_OPTIONS: { value: BiologicalSex; label: string }[] = [
  { value: 'female', label: 'Female' },
  { value: 'male', label: 'Male' },
  { value: 'other', label: 'Other' },
];

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'active', label: 'Active' },
];

const CLIMATE_OPTIONS: { value: ClimateType; label: string }[] = [
  { value: 'temperate', label: 'Cool' },
  { value: 'warm', label: 'Warm' },
  { value: 'hot', label: 'Hot & Humid' },
];

const HEALTH_OPTIONS: { value: HealthCondition; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'kidney', label: 'Kidney' },
  { value: 'heart', label: 'Heart' },
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'pregnant', label: 'Pregnant / nursing' },
];

function BodySilhouette() {
  return (
    <Svg width={136} height={240} viewBox="0 0 140 250">
      <Defs>
        <SvgLinearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor="#A6C8EC" stopOpacity="0.85" />
          <Stop offset="55%" stopColor="#5B95D1" stopOpacity="0.88" />
          <Stop offset="100%" stopColor="#8BB7E3" stopOpacity="0.72" />
        </SvgLinearGradient>
        <RadialGradient id="torsoGlow" cx="50%" cy="40%" r="48%">
          <Stop offset="0%" stopColor="#1E6FE0" stopOpacity="0.45" />
          <Stop offset="100%" stopColor="#1E6FE0" stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Soft hydration aura */}
      <Circle cx={70} cy={98} r={54} fill="url(#torsoGlow)" />

      {/* Head */}
      <Circle cx={70} cy={26} r={16} fill="url(#bodyGrad)" />

      {/* Torso + Arms + Legs */}
      <Path
        d="M54 47 Q70 43 86 47 L106 60 Q114 66 112 78 L104 128 Q102 134 96 132 L92 128 L94 84 L89 84 L89 144 L94 234 Q94 242 86 242 Q78 242 78 234 L74 156 L66 156 L62 234 Q62 242 54 242 Q46 242 46 234 L51 144 L51 84 L46 84 L48 128 L44 132 Q38 134 36 128 L28 78 Q26 66 34 60 Z"
        fill="url(#bodyGrad)"
      />
    </Svg>
  );
}

export default function GoalScreen() {
  const {
    dailyGoal,
    bottleCapacity,
    heightCm,
    weightKg,
    age,
    sex,
    climate,
    providerLimitMl,
    activityLevel,
    healthCondition,
    recommendedMl,
    recommendationNote,
    setHeightCm,
    setWeightKg,
    setAge,
    setSex,
    setClimate,
    setProviderLimitMl,
    setActivityLevel,
    setHealthCondition,
    setDailyGoalMl,
    applyRecommendedGoal,
    adjustGoalMl,
  } = useHydration();

  const [goalInput, setGoalInput] = useState(String(dailyGoal));

  useEffect(() => {
    setGoalInput(String(dailyGoal));
  }, [dailyGoal]);

  const isCustomized = dailyGoal !== recommendedMl;
  const tumblersCount = (dailyGoal / Math.max(1, bottleCapacity)).toFixed(1);

  const sexLabel = SEX_OPTIONS.find((s) => s.value === sex)?.label ?? 'Female';
  const activityLabel =
    ACTIVITY_OPTIONS.find((a) => a.value === activityLevel)?.label ?? 'Moderate';
  const climateLabel =
    CLIMATE_OPTIONS.find((c) => c.value === climate)?.label ?? 'Hot & Humid';

  const commitGoalInput = () => {
    const parsed = Number(goalInput.replace(/[^0-9]/g, ''));
    if (!Number.isNaN(parsed) && parsed >= 500) {
      setDailyGoalMl(parsed);
    } else {
      setGoalInput(String(dailyGoal));
    }
  };

  return (
    <ScreenShell>
      {/* Header */}
      <View>
        <Text style={styles.eyebrow}>PERSONALIZED TARGET</Text>
        <Text style={styles.title}>Your Target</Text>
        <Text style={styles.subtitle}>Auto-adjusts from your body &amp; climate</Text>
      </View>

      {/* Body Silhouette + Floating Glass Callout Cards */}
      <View style={styles.bodyStage}>
        <BodySilhouette />

        {/* Top-Left Floating Card: Age & Sex */}
        <GlassCard borderRadius={18} variant="clear" style={[styles.floatCard, styles.floatTL]}>
          <View style={styles.floatInner}>
            <View style={styles.floatHeader}>
              <Text style={styles.floatLabel}>AGE &amp; SEX</Text>
              <View style={styles.anchorDot} />
            </View>
            <Text style={styles.floatVal}>
              {age || '22'} yr · {sexLabel}
            </Text>
          </View>
        </GlassCard>

        {/* Top-Right Floating Card: Body Size */}
        <GlassCard borderRadius={18} variant="clear" style={[styles.floatCard, styles.floatTR]}>
          <View style={styles.floatInner}>
            <View style={styles.floatHeader}>
              <View style={styles.anchorDot} />
              <Text style={styles.floatLabel}>SIZE</Text>
            </View>
            <Text style={styles.floatVal}>
              {weightKg || '58'} kg · {heightCm || '165'} cm
            </Text>
          </View>
        </GlassCard>

        {/* Bottom-Left Floating Card: Activity */}
        <GlassCard borderRadius={18} variant="clear" style={[styles.floatCard, styles.floatBL]}>
          <View style={styles.floatInner}>
            <View style={styles.floatHeader}>
              <Text style={styles.floatLabel}>ACTIVITY</Text>
              <View style={styles.anchorDot} />
            </View>
            <Text style={styles.floatVal}>{activityLabel}</Text>
          </View>
        </GlassCard>

        {/* Bottom-Right Floating Card: Climate */}
        <GlassCard borderRadius={18} variant="clear" style={[styles.floatCard, styles.floatBR]}>
          <View style={styles.floatInner}>
            <View style={styles.floatHeader}>
              <View style={styles.anchorDot} />
              <Text style={styles.floatLabel}>CLIMATE</Text>
            </View>
            <Text style={styles.floatVal}>{climateLabel}</Text>
          </View>
        </GlassCard>
      </View>

      {/* My Daily Target (Auto-adjusted + Editable in ml) */}
      <GlassCard borderRadius={24} variant="clear" interactive>
        <View style={styles.targetCardInner}>
          <View style={styles.targetTopRow}>
            <View>
              <Text style={styles.sectionTitle}>My daily target</Text>
              <Text style={styles.targetMeta}>
                {isCustomized
                  ? `Custom target · ≈ ${tumblersCount} Lazuli tumblers`
                  : `Auto-recommended · ≈ ${tumblersCount} Lazuli tumblers`}
              </Text>
            </View>
            {isCustomized && (
              <Pressable
                onPress={applyRecommendedGoal}
                style={({ pressed }) => [styles.autoResetPill, pressed && styles.pressed]}>
                <Text style={styles.autoResetText}>Auto ({recommendedMl})</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.targetControlRow}>
            <Pressable
              accessibilityLabel="Decrease target by 100 ml"
              onPress={() => adjustGoalMl(-100)}
              style={({ pressed }) => [styles.stepBtn, pressed && styles.pressed]}>
              <Text style={styles.stepMinusText}>−</Text>
            </Pressable>

            <View style={styles.targetInputWrap}>
              <TextInput
                value={goalInput}
                onChangeText={setGoalInput}
                onBlur={commitGoalInput}
                onSubmitEditing={commitGoalInput}
                keyboardType="numeric"
                maxLength={4}
                style={styles.targetBigInput}
              />
              <Text style={styles.targetUnit}>ml / day</Text>
            </View>

            <Pressable
              accessibilityLabel="Increase target by 100 ml"
              onPress={() => adjustGoalMl(100)}
              style={({ pressed }) => [styles.stepBtnPlus, pressed && styles.pressed]}>
              <Text style={styles.stepPlusText}>+</Text>
            </Pressable>
          </View>

          <Text style={styles.noteText}>{recommendationNote}</Text>
        </View>
      </GlassCard>

      {/* Floating Body Metrics Form */}
      <GlassCard borderRadius={24} variant="clear">
        <View style={styles.cardInner}>
          <Text style={styles.sectionTitle}>Body &amp; Lifestyle</Text>

          <View style={styles.threeColRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Age</Text>
              <View style={styles.inputBox}>
                <TextInput
                  value={age}
                  onChangeText={setAge}
                  keyboardType="numeric"
                  style={styles.input}
                  maxLength={3}
                />
                <Text style={styles.unitText}>yr</Text>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Weight</Text>
              <View style={styles.inputBox}>
                <TextInput
                  value={weightKg}
                  onChangeText={setWeightKg}
                  keyboardType="numeric"
                  style={styles.input}
                  maxLength={3}
                />
                <Text style={styles.unitText}>kg</Text>
              </View>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabel}>Height</Text>
              <View style={styles.inputBox}>
                <TextInput
                  value={heightCm}
                  onChangeText={setHeightCm}
                  keyboardType="numeric"
                  style={styles.input}
                  maxLength={3}
                />
                <Text style={styles.unitText}>cm</Text>
              </View>
            </View>
          </View>

          {/* Sex */}
          <View>
            <Text style={styles.groupLabel}>Sex</Text>
            <View style={styles.chipRow}>
              {SEX_OPTIONS.map((opt) => {
                const active = sex === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setSex(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Activity Level */}
          <View>
            <Text style={styles.groupLabel}>Activity level</Text>
            <View style={styles.chipRow}>
              {ACTIVITY_OPTIONS.map((opt) => {
                const active = activityLevel === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setActivityLevel(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Climate */}
          <View>
            <Text style={styles.groupLabel}>Climate</Text>
            <View style={styles.chipRow}>
              {CLIMATE_OPTIONS.map((opt) => {
                const active = climate === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setClimate(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Health Considerations */}
          <View>
            <Text style={styles.groupLabel}>Health considerations</Text>
            <View style={styles.chipRow}>
              {HEALTH_OPTIONS.map((opt) => {
                const active = healthCondition === opt.value;
                return (
                  <Pressable
                    key={opt.value}
                    onPress={() => setHealthCondition(opt.value)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </GlassCard>

      {/* Red Healthcare-Provider Fluid Limit Card */}
      <GlassCard borderRadius={22} variant="clear" style={styles.limitCardWrap}>
        <View style={styles.limitCardInner}>
          <View style={styles.limitHeader}>
            <Ionicons name="medkit" size={16} color={LIMIT_RED} />
            <Text style={styles.limitTitle}>HEALTHCARE PROVIDER FLUID LIMIT</Text>
          </View>
          <Text style={styles.limitSub}>
            Optional maximum daily limit prescribed by your doctor (caps your target &amp; triggers
            an alert if exceeded).
          </Text>
          <View style={styles.limitInputBox}>
            <TextInput
              value={providerLimitMl}
              onChangeText={setProviderLimitMl}
              placeholder="No limit set (e.g. 1500)"
              placeholderTextColor="rgba(192, 57, 43, 0.55)"
              keyboardType="numeric"
              style={styles.limitInput}
              maxLength={4}
            />
            <Text style={styles.limitUnitText}>ml / day max</Text>
          </View>
        </View>
      </GlassCard>

      {/* Save Goal Button */}
      <Pressable
        onPress={() => {
          commitGoalInput();
          Alert.alert(
            'Goal Saved',
            `Daily hydration target (${dailyGoal.toLocaleString()} ml) is synced across all tabs.`,
          );
        }}
        style={({ pressed }) => [pressed && styles.pressed]}>
        <LinearGradient
          colors={['#3C9BFF', '#1456C8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Save my target</Text>
        </LinearGradient>
      </Pressable>

      <Text style={styles.disclaimer}>
        Guided by National Academies, Mayo Clinic &amp; Harvard Health references. Not medical
        advice — follow your healthcare provider’s fluid instructions if you have a medical
        condition.
      </Text>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    color: STEEL,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: INK,
    letterSpacing: -0.8,
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 13.5,
    color: MUTED,
    marginTop: 2,
  },
  bodyStage: {
    height: 252,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  floatCard: {
    position: 'absolute',
    maxWidth: 146,
  },
  floatTL: {
    top: 12,
    left: 0,
  },
  floatTR: {
    top: 22,
    right: 0,
  },
  floatBL: {
    bottom: 24,
    left: 0,
  },
  floatBR: {
    bottom: 14,
    right: 0,
  },
  floatInner: {
    paddingVertical: 9,
    paddingHorizontal: 12,
    gap: 3,
  },
  floatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  anchorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1E6FE0',
  },
  floatLabel: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    color: STEEL,
  },
  floatVal: {
    fontSize: 13,
    fontWeight: '700',
    color: INK,
  },
  targetCardInner: {
    padding: 16,
    gap: 12,
  },
  targetTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: INK,
  },
  targetMeta: {
    fontSize: 12,
    color: MUTED,
    marginTop: 2,
  },
  autoResetPill: {
    backgroundColor: 'rgba(30, 111, 224, 0.12)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  autoResetText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E6FE0',
  },
  targetControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  stepBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#1E6FE0',
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMinusText: {
    fontSize: 22,
    color: '#1E6FE0',
    lineHeight: 24,
  },
  stepBtnPlus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#1E6FE0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepPlusText: {
    fontSize: 22,
    color: '#FFFFFF',
    lineHeight: 24,
  },
  targetInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.65)',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  targetBigInput: {
    fontSize: 28,
    fontWeight: '800',
    color: INK,
    textAlign: 'center',
    minWidth: 74,
  },
  targetUnit: {
    fontSize: 13,
    fontWeight: '600',
    color: MUTED,
  },
  noteText: {
    fontSize: 12,
    color: '#2F4F80',
    lineHeight: 17,
  },
  cardInner: {
    padding: 16,
    gap: 14,
  },
  threeColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fieldLabel: {
    fontSize: 12,
    color: MUTED,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.72)',
    paddingHorizontal: 10,
    marginTop: 4,
    gap: 4,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: INK,
  },
  unitText: {
    fontSize: 12,
    color: MUTED,
  },
  groupLabel: {
    fontSize: 12,
    color: MUTED,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 1.2,
    borderColor: 'rgba(255,255,255,0.9)',
    backgroundColor: 'rgba(255,255,255,0.72)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: {
    borderColor: INK,
    backgroundColor: INK,
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '500',
    color: INK,
  },
  chipTextActive: {
    fontWeight: '600',
    color: '#FFFFFF',
  },
  limitCardWrap: {
    borderWidth: 1.2,
    borderColor: 'rgba(192, 57, 43, 0.45)',
  },
  limitCardInner: {
    padding: 16,
    gap: 8,
    backgroundColor: 'rgba(253, 236, 234, 0.45)',
  },
  limitHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  limitTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
    color: LIMIT_RED,
  },
  limitSub: {
    fontSize: 12,
    color: '#7B241C',
    lineHeight: 17,
  },
  limitInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    borderWidth: 1,
    borderColor: 'rgba(192, 57, 43, 0.35)',
    paddingHorizontal: 12,
    marginTop: 2,
    gap: 6,
  },
  limitInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: LIMIT_RED,
  },
  limitUnitText: {
    fontSize: 12,
    fontWeight: '600',
    color: LIMIT_RED,
  },
  saveBtn: {
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#1456C8',
        shadowOffset: { width: 0, height: 10 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
      },
      android: { elevation: 5 },
    }),
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  disclaimer: {
    fontSize: 11.5,
    color: MUTED,
    textAlign: 'center',
    lineHeight: 16,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
