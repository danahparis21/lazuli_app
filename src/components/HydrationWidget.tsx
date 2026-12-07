import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useHydration } from '@/context/HydrationContext';

const MINI_WEEK = [
  { label: 'M', ratio: 0.95 },
  { label: 'T', ratio: 0.82 },
  { label: 'W', ratio: 0.92 },
  { label: 'T', ratio: 1.0 },
  { label: 'F', ratio: 0.88 },
  { label: 'S', ratio: 0.6 },
];

export function HydrationWidget() {
  const router = useRouter();
  const { currentIntake, dailyGoal, records } = useHydration();

  const percent = Math.min(100, Math.round((currentIntake / dailyGoal) * 100));
  const todayRatio = Math.min(1, currentIntake / Math.max(1, dailyGoal));
  const recentRecords = records.slice(0, 2);

  return (
    <View style={styles.widgetCard}>
      {/* Widget Header */}
      <View style={styles.headerRow}>
        <View style={styles.titleWrap}>
          <View style={styles.iconBadge}>
            <Ionicons name="water" size={14} color="#FFFFFF" />
          </View>
          <Text style={styles.widgetTitle}>Hydration Widget</Text>
        </View>
        <Pressable
          onPress={() => router.navigate('/history')}
          style={({ pressed }) => [styles.seeAllBtn, pressed && { opacity: 0.7 }]}>
          <Text style={styles.seeAllText}>History</Text>
          <Ionicons name="chevron-forward" size={14} color="#1E6FE0" />
        </Pressable>
      </View>

      {/* ML Progress Bar */}
      <View style={styles.progressRow}>
        <Text style={styles.mlText}>
          {currentIntake.toLocaleString()}{' '}
          <Text style={styles.goalText}>/ {dailyGoal.toLocaleString()} ml</Text>
        </Text>
        <View style={styles.pctBadge}>
          <Text style={styles.pctText}>{percent}%</Text>
        </View>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${percent}%` }]} />
      </View>

      {/* Split: Mini 7-day bars + Recent sips */}
      <View style={styles.bottomSplit}>
        <View style={styles.miniChart}>
          {[...MINI_WEEK, { label: 'S', ratio: todayRatio, isToday: true }].map((bar, idx) => (
            <View key={idx} style={styles.miniCol}>
              <View style={styles.miniBarBg}>
                <View
                  style={[
                    styles.miniBarFill,
                    { height: `${Math.max(15, Math.round(bar.ratio * 100))}%` },
                    'isToday' in bar && bar.isToday && styles.miniBarToday,
                  ]}
                />
              </View>
              <Text style={styles.miniLabel}>{bar.label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.divider} />

        <View style={styles.recentCol}>
          {recentRecords.length === 0 ? (
            <Text style={styles.emptySip}>No sips yet today</Text>
          ) : (
            recentRecords.map((rec) => (
              <View key={rec.id} style={styles.sipRow}>
                <Text style={styles.sipAmt}>+{rec.amountMl} ml</Text>
                <Text style={styles.sipTime}>{rec.timeLabel.replace('Today · ', '')}</Text>
              </View>
            ))
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  widgetCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#1E6FE0',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
      },
      android: { elevation: 4 },
      default: { boxShadow: '0 8px 24px rgba(30,111,224,0.12)' },
    }),
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1E6FE0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  widgetTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0B2A5B',
  },
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  seeAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E6FE0',
  },
  progressRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  mlText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0B2A5B',
  },
  goalText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#2F4F80',
  },
  pctBadge: {
    backgroundColor: '#E4F0FF',
    paddingVertical: 3,
    paddingHorizontal: 9,
    borderRadius: 10,
  },
  pctText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E6FE0',
  },
  track: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E4F0FF',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: '#1E6FE0',
  },
  bottomSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  miniChart: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 44,
    gap: 4,
  },
  miniCol: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
    height: '100%',
    justifyContent: 'flex-end',
  },
  miniBarBg: {
    width: '100%',
    maxWidth: 12,
    flex: 1,
    borderRadius: 4,
    backgroundColor: '#F2F8FF',
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  miniBarFill: {
    width: '100%',
    borderRadius: 4,
    backgroundColor: '#8FC4FF',
  },
  miniBarToday: {
    backgroundColor: '#1E6FE0',
  },
  miniLabel: {
    fontSize: 10,
    color: '#2F4F80',
  },
  divider: {
    width: 1,
    height: 36,
    backgroundColor: '#E4F0FF',
  },
  recentCol: {
    flex: 1,
    gap: 4,
  },
  sipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sipAmt: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  sipTime: {
    fontSize: 11,
    color: '#2F4F80',
  },
  emptySip: {
    fontSize: 12,
    color: '#2F4F80',
  },
});
