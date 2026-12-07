import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { ActivityLevel, HealthCondition, useHydration } from '@/context/HydrationContext';

const ACTIVITY_OPTIONS: { value: ActivityLevel; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'moderate', label: 'Moderate' },
  { value: 'active', label: 'Active' },
];

const HEALTH_OPTIONS: { value: HealthCondition; label: string }[] = [
  { value: 'none', label: 'None' },
  { value: 'kidney', label: 'Kidney' },
  { value: 'heart', label: 'Heart' },
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'pregnant', label: 'Pregnant / nursing' },
];

export default function GoalScreen() {
  const {
    dailyGoal,
    glasses,
    mlPerGlass,
    heightCm,
    weightKg,
    activityLevel,
    healthCondition,
    setHeightCm,
    setWeightKg,
    setActivityLevel,
    setHealthCondition,
    adjustGlasses,
  } = useHydration();

  return (
    <ScreenShell>
      {/* Header */}
      <View>
        <Text style={styles.title}>Your goal</Text>
        <Text style={styles.subtitle}>How much water should I drink?</Text>
      </View>

      {/* Recommended Banner */}
      <LinearGradient
        colors={['#3C9BFF', '#1456C8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroBanner}>
        <Text style={styles.heroLabel}>Recommended for you</Text>
        <Text style={styles.heroTarget}>
          {dailyGoal.toLocaleString()} <Text style={styles.heroUnit}>ml / day</Text>
        </Text>
        <Text style={styles.heroDesc}>
          About {glasses} glasses ({mlPerGlass} ml each), adjusted for your size and hot weather.
        </Text>
      </LinearGradient>

      {/* Personal Metrics Form */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>About you</Text>

        <View style={styles.twoColRow}>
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

      {/* Target Adjuster */}
      <View style={[styles.card, styles.targetRow]}>
        <View>
          <Text style={styles.sectionTitle}>My daily target</Text>
          <Text style={styles.targetSub}>
            {glasses} glasses · {dailyGoal.toLocaleString()} ml
          </Text>
        </View>
        <View style={styles.stepperRow}>
          <Pressable
            accessibilityLabel="Fewer glasses"
            onPress={() => adjustGlasses(-1)}
            style={({ pressed }) => [styles.stepMinus, pressed && styles.pressed]}>
            <Text style={styles.stepMinusText}>−</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="More glasses"
            onPress={() => adjustGlasses(1)}
            style={({ pressed }) => [styles.stepPlus, pressed && styles.pressed]}>
            <Text style={styles.stepPlusText}>+</Text>
          </Pressable>
        </View>
      </View>

      {/* Save Goal Button */}
      <Pressable
        onPress={() =>
          Alert.alert('Goal Saved', `Daily hydration goal set to ${dailyGoal.toLocaleString()} ml!`)
        }
        style={({ pressed }) => [pressed && styles.pressed]}>
        <LinearGradient
          colors={['#3C9BFF', '#1456C8']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.saveBtn}>
          <Text style={styles.saveBtnText}>Save my goal</Text>
        </LinearGradient>
      </Pressable>

      <Text style={styles.disclaimer}>
        This is a guide, not medical advice. If you have a health condition, ask your doctor about
        your water intake.
      </Text>
    </ScreenShell>
  );
}

const cardShadow = Platform.select({
  ios: {
    shadowColor: '#1E6FE0',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
  },
  android: { elevation: 4 },
  default: { boxShadow: '0 8px 24px rgba(30,111,224,0.12)' },
});

const styles = StyleSheet.create({
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0B2A5B',
    lineHeight: 34,
  },
  subtitle: {
    fontSize: 14,
    color: '#2F4F80',
    marginTop: 2,
  },
  heroBanner: {
    borderRadius: 24,
    padding: 18,
    gap: 4,
    ...Platform.select({
      ios: {
        shadowColor: '#1456C8',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.3,
        shadowRadius: 18,
      },
      android: { elevation: 8 },
      default: { boxShadow: '0 14px 28px rgba(20,86,200,0.35)' },
    }),
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: '#E6F2FF',
  },
  heroTarget: {
    fontSize: 38,
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 46,
  },
  heroUnit: {
    fontSize: 18,
    fontWeight: '600',
  },
  heroDesc: {
    fontSize: 14,
    color: '#EAF4FF',
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    gap: 14,
    ...cardShadow,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  fieldLabel: {
    fontSize: 12,
    color: '#2F4F80',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F2F8FF',
    paddingHorizontal: 12,
    marginTop: 4,
    gap: 6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  unitText: {
    fontSize: 13,
    color: '#2F4F80',
  },
  groupLabel: {
    fontSize: 12,
    color: '#2F4F80',
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    height: 40,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: '#C9DDF5',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  chipActive: {
    borderColor: '#1E6FE0',
    backgroundColor: '#E4F0FF',
  },
  chipText: {
    fontSize: 13,
    color: '#0B2A5B',
  },
  chipTextActive: {
    fontWeight: '600',
  },
  targetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  targetSub: {
    fontSize: 13,
    color: '#2F4F80',
    marginTop: 2,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepMinus: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: '#1E6FE0',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMinusText: {
    fontSize: 22,
    color: '#1E6FE0',
    lineHeight: 24,
  },
  stepPlus: {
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
  saveBtn: {
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  disclaimer: {
    fontSize: 12,
    color: '#2F4F80',
    textAlign: 'center',
    lineHeight: 17,
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.9,
  },
});
