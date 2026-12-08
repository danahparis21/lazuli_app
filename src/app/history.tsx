import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { GlassCard } from '@/components/GlassCard';
import { ScreenShell } from '@/components/ScreenShell';
import { useHydration } from '@/context/HydrationContext';

const INK = '#171B22';
const MUTED = '#7A7F88';
const STEEL = '#3F78B3';

interface ChartBar {
  short: string;
  label: string;
  ml: number;
}

const WEEK_DATA: ChartBar[] = [
  { short: 'M', label: 'Monday', ml: 2350 },
  { short: 'T', label: 'Tuesday', ml: 2010 },
  { short: 'W', label: 'Wednesday', ml: 2300 },
  { short: 'Th', label: 'Thursday', ml: 2400 },
  { short: 'F', label: 'Friday', ml: 2200 },
  { short: 'S', label: 'Saturday', ml: 1450 },
];

const MONTH_DATA: ChartBar[] = [
  { short: 'W1', label: 'Week 1', ml: 2150 },
  { short: 'W2', label: 'Week 2', ml: 2320 },
  { short: 'W3', label: 'Week 3', ml: 1980 },
  { short: 'W4', label: 'This Week', ml: 2240 },
];

export default function HistoryScreen() {
  const { currentIntake, dailyGoal, bottleName, records } = useHydration();
  const [range, setRange] = useState<'weekly' | 'monthly'>('weekly');
  const [selectedLabel, setSelectedLabel] = useState<string>('Today');

  const bars: ChartBar[] =
    range === 'weekly'
      ? [...WEEK_DATA, { short: 'Su', label: 'Today', ml: currentIntake }]
      : MONTH_DATA;

  const activeBar =
    bars.find((b) => b.label === selectedLabel) ?? bars[bars.length - 1];

  const maxMl = Math.max(dailyGoal, ...bars.map((b) => b.ml), 1000);

  return (
    <ScreenShell>
      {/* Header */}
      <View>
        <Text style={styles.eyebrow}>INSIGHTS &amp; LOGS</Text>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>Auto-recorded by {bottleName}</Text>
      </View>

      {/* Hero Glassmorphic Bar Chart Widget (Slate-Blue Glow) */}
      <GlassCard borderRadius={28} variant="clear" style={styles.chartWidgetWrap}>
        <View style={styles.chartWidgetInner}>
          {/* Misty slate-blue radial glow behind bars */}
          <Svg
            pointerEvents="none"
            style={StyleSheet.absoluteFill}
            viewBox="0 0 100 100"
            preserveAspectRatio="none">
            <Defs>
              <RadialGradient id="slateGlow" cx="50%" cy="54%" r="58%">
                <Stop offset="0%" stopColor="#6E8EB5" stopOpacity={0.62} />
                <Stop offset="55%" stopColor="#9AB4D3" stopOpacity={0.34} />
                <Stop offset="100%" stopColor="#D6E4F2" stopOpacity={0.12} />
              </RadialGradient>
            </Defs>
            <Circle cx={50} cy={54} r={56} fill="url(#slateGlow)" />
          </Svg>

          {/* Top Segmented Toggle (Weekly / Monthly) */}
          <View style={styles.widgetTopRow}>
            <View style={styles.segmentWrap}>
              <Pressable
                onPress={() => {
                  setRange('weekly');
                  setSelectedLabel('Today');
                }}
                style={[styles.segmentBtn, range === 'weekly' && styles.segmentBtnActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    range === 'weekly' && styles.segmentTextActive,
                  ]}>
                  Weekly
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  setRange('monthly');
                  setSelectedLabel('This Week');
                }}
                style={[styles.segmentBtn, range === 'monthly' && styles.segmentBtnActive]}>
                <Text
                  style={[
                    styles.segmentText,
                    range === 'monthly' && styles.segmentTextActive,
                  ]}>
                  Monthly
                </Text>
              </Pressable>
            </View>

            <View style={styles.selectedPill}>
              <Text style={styles.selectedPillText}>
                {activeBar.ml >= dailyGoal ? 'Goal met' : 'Logged'}
              </Text>
            </View>
          </View>

          {/* Big Selected Value Display */}
          <View style={styles.heroValRow}>
            <Text style={styles.heroDate}>{activeBar.label}</Text>
            <Text style={styles.heroMl}>{activeBar.ml.toLocaleString()} ml</Text>
          </View>

          {/* Glassmorphic Pill Bars */}
          <View style={styles.barsRow}>
            {bars.map((bar) => {
              const isActive = bar.label === activeBar.label;
              const pctHeight = Math.max(22, Math.round((bar.ml / maxMl) * 108));
              return (
                <Pressable
                  key={bar.label}
                  onPress={() => setSelectedLabel(bar.label)}
                  style={styles.barCol}>
                  <View style={styles.barTrack}>
                    {isActive && <View style={styles.barTopGlow} />}
                    <View
                      style={[
                        styles.barPill,
                        { height: pctHeight },
                        isActive && styles.barPillActive,
                      ]}
                    />
                  </View>
                  <View style={[styles.dayBadge, isActive && styles.dayBadgeActive]}>
                    <Text style={[styles.barLabel, isActive && styles.barLabelActive]}>
                      {bar.short}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      </GlassCard>

      {/* Two Side-by-Side Glassmorphic Widget Cards */}
      <View style={styles.twoColRow}>
        <GlassCard borderRadius={24} variant="clear" style={styles.halfWidget}>
          <View style={styles.halfInner}>
            <View style={styles.miniWidgetHead}>
              <Text style={styles.miniWidgetTitle}>Daily average</Text>
              <Ionicons name="water-outline" size={16} color={STEEL} />
            </View>
            <Text style={styles.statValue}>2,064 ml</Text>
            <Text style={styles.statSub}>Steady 7-day pace</Text>
          </View>
        </GlassCard>

        <GlassCard borderRadius={24} variant="clear" style={styles.halfWidget}>
          <View style={styles.halfInner}>
            <View style={styles.miniWidgetHead}>
              <Text style={styles.miniWidgetTitle}>Peak time</Text>
              <Ionicons name="time-outline" size={16} color={STEEL} />
            </View>
            <Text style={styles.statValue}>10–12 AM</Text>
            <Text style={styles.statSub}>Best hydration window</Text>
          </View>
        </GlassCard>
      </View>

      {/* Insight Widget */}
      <GlassCard borderRadius={22} variant="clear">
        <View style={styles.tipInner}>
          <View style={styles.tipIcon}>
            <Ionicons name="sparkles" size={16} color={STEEL} />
          </View>
          <Text style={styles.tipText}>
            You drink less between 2 and 5 PM, the hottest part of the day. Your smart reminders
            help keep your afternoon balanced.
          </Text>
        </View>
      </GlassCard>

      {/* Drinking Records Widget */}
      <Text style={styles.sectionHeading}>Drinking records</Text>
      <GlassCard borderRadius={24} variant="clear">
        <View style={styles.recordsInner}>
          {records.length === 0 ? (
            <Text style={styles.emptyText}>
              No sips logged yet today. Tap the droplet on Hydration!
            </Text>
          ) : (
            records.map((rec, idx) => (
              <View
                key={rec.id}
                style={[styles.recordRow, idx === records.length - 1 && styles.recordRowLast]}>
                <View style={styles.recordIconWrap}>
                  <Ionicons name="water" size={18} color="#1E6FE0" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordAmount}>+{rec.amountMl} ml</Text>
                  <Text style={styles.recordTime}>{rec.timeLabel}</Text>
                </View>
                <View style={[styles.tempBadge, { backgroundColor: rec.tempBg }]}>
                  <Text style={[styles.tempBadgeText, { color: rec.tempColor }]}>
                    {rec.tempC}°C · {rec.tempLabel}
                  </Text>
                </View>
              </View>
            ))
          )}
        </View>
      </GlassCard>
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
  chartWidgetWrap: {
    overflow: 'hidden',
  },
  chartWidgetInner: {
    padding: 16,
    gap: 14,
    backgroundColor: 'rgba(130, 160, 195, 0.25)',
  },
  widgetTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
    borderRadius: 18,
    padding: 3,
    gap: 2,
  },
  segmentBtn: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 15,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  segmentTextActive: {
    color: INK,
  },
  selectedPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.32)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.55)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  selectedPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  heroValRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  heroDate: {
    fontSize: 24,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroMl: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 144,
    gap: 8,
    paddingTop: 10,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  barTopGlow: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    marginBottom: -6,
    shadowColor: '#FFFFFF',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.95,
    shadowRadius: 8,
    zIndex: 2,
  },
  barPill: {
    width: '72%',
    maxWidth: 22,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.36)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  barPillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderColor: '#FFFFFF',
  },
  dayBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayBadgeActive: {
    backgroundColor: '#FFFFFF',
  },
  barLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.88)',
  },
  barLabelActive: {
    color: INK,
    fontWeight: '700',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  halfWidget: {
    flex: 1,
  },
  halfInner: {
    padding: 15,
    gap: 6,
  },
  miniWidgetHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  miniWidgetTitle: {
    fontSize: 12.5,
    fontWeight: '600',
    color: MUTED,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    color: INK,
  },
  statSub: {
    fontSize: 11.5,
    color: STEEL,
    fontWeight: '500',
  },
  tipInner: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tipIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(30, 111, 224, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    color: INK,
    lineHeight: 18,
  },
  sectionHeading: {
    fontSize: 16,
    fontWeight: '700',
    color: INK,
    marginTop: 2,
  },
  recordsInner: {
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(23,27,34,0.06)',
  },
  recordRowLast: {
    borderBottomWidth: 0,
  },
  recordIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(30, 111, 224, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  recordAmount: {
    fontSize: 15,
    fontWeight: '700',
    color: INK,
  },
  recordTime: {
    fontSize: 12,
    color: MUTED,
  },
  tempBadge: {
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 9,
  },
  tempBadgeText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 13,
    color: MUTED,
    paddingVertical: 18,
    textAlign: 'center',
  },
});
