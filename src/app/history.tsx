import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { useHydration } from '@/context/HydrationContext';

interface DayBar {
  short: string;
  day: string;
  ml: number;
  height: number;
}

const WEEK_DATA: DayBar[] = [
  { short: 'M', day: 'Monday', ml: 2350, height: 98 },
  { short: 'T', day: 'Tuesday', ml: 2010, height: 84 },
  { short: 'W', day: 'Wednesday', ml: 2300, height: 96 },
  { short: 'Th', day: 'Thursday', ml: 2400, height: 100 },
  { short: 'F', day: 'Friday', ml: 2200, height: 92 },
  { short: 'S', day: 'Saturday', ml: 1450, height: 60 },
];

export default function HistoryScreen() {
  const { currentIntake, records } = useHydration();
  const [selectedDay, setSelectedDay] = useState<string>('Today');

  const todayBarHeight = Math.min(110, Math.max(24, Math.round((currentIntake / 2400) * 100)));

  const allBars = [
    ...WEEK_DATA,
    { short: 'Su', day: 'Today', ml: currentIntake, height: todayBarHeight },
  ];

  const activeBar = allBars.find((b) => b.day === selectedDay) ?? allBars[allBars.length - 1];

  return (
    <ScreenShell>
      {/* Header */}
      <View>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>Auto-recorded by your Lazuli</Text>
      </View>

      {/* Weekly Bar Chart */}
      <Text style={styles.sectionHeading}>Insights</Text>
      <View style={styles.card}>
        <View style={styles.chartHeader}>
          <Text style={styles.chartTitle}>This week</Text>
          <Text style={styles.chartInfo}>
            {activeBar.day}: {activeBar.ml.toLocaleString()} ml
          </Text>
        </View>

        <View style={styles.barsRow}>
          {allBars.map((bar) => {
            const isActive = bar.day === activeBar.day;
            return (
              <Pressable
                key={bar.day}
                onPress={() => setSelectedDay(bar.day)}
                style={styles.barCol}>
                <View
                  style={[
                    styles.bar,
                    { height: bar.height },
                    isActive && styles.barActive,
                  ]}
                />
                <Text style={styles.barLabel}>{bar.short}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Average & Peak Stats */}
      <View style={styles.twoColRow}>
        <View style={[styles.card, styles.halfCard]}>
          <Text style={styles.statValue}>2,064 ml</Text>
          <Text style={styles.statLabel}>Daily average</Text>
        </View>
        <View style={[styles.card, styles.halfCard]}>
          <Text style={styles.statValue}>10–12 AM</Text>
          <Text style={styles.statLabel}>Peak drinking time</Text>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.tipText}>
          You drink less between 2 and 5 PM, the hottest part of the day. A reminder at 3:30 PM can
          help.
        </Text>
      </View>

      {/* Drinking Records Feed */}
      <Text style={styles.sectionHeading}>Drinking records</Text>
      <View style={[styles.card, styles.recordsCard]}>
        {records.length === 0 ? (
          <Text style={styles.emptyText}>No sips logged yet today. Tap the droplet on Home!</Text>
        ) : (
          records.map((rec, idx) => (
            <View
              key={rec.id}
              style={[styles.recordRow, idx === records.length - 1 && styles.recordRowLast]}>
              <View style={styles.recordIconWrap}>
                <Ionicons name="water-outline" size={20} color="#1E6FE0" />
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
  sectionHeading: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0B2A5B',
    marginTop: 2,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    ...cardShadow,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  chartTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  chartInfo: {
    fontSize: 12,
    color: '#2F4F80',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    height: 130,
    gap: 6,
    marginTop: 10,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    paddingVertical: 4,
  },
  bar: {
    width: '100%',
    maxWidth: 28,
    borderRadius: 8,
    backgroundColor: '#8FC4FF',
  },
  barActive: {
    backgroundColor: '#1E6FE0',
  },
  barLabel: {
    fontSize: 11,
    color: '#2F4F80',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCard: {
    flex: 1,
    paddingVertical: 14,
    paddingHorizontal: 14,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0B2A5B',
  },
  statLabel: {
    fontSize: 12,
    color: '#2F4F80',
    marginTop: 2,
  },
  tipText: {
    fontSize: 13,
    color: '#0B2A5B',
    lineHeight: 19,
  },
  recordsCard: {
    paddingVertical: 6,
    paddingHorizontal: 16,
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 62,
    borderBottomWidth: 1,
    borderBottomColor: '#E4F0FF',
  },
  recordRowLast: {
    borderBottomWidth: 0,
  },
  recordIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E4F0FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  recordAmount: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  recordTime: {
    fontSize: 12,
    color: '#2F4F80',
  },
  tempBadge: {
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  tempBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    fontSize: 13,
    color: '#2F4F80',
    paddingVertical: 16,
    textAlign: 'center',
  },
});
