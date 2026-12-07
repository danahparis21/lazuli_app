import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Alert, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  LinearGradient as SvgLinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
  Text as SvgText,
} from 'react-native-svg';

import { HydrationWidget } from '@/components/HydrationWidget';
import { ScreenShell } from '@/components/ScreenShell';
import { useHydration } from '@/context/HydrationContext';
import { sendTestHydrationNotification } from '@/utils/notifications';

export default function HomeScreen() {
  const router = useRouter();
  const {
    bottleName,
    currentIntake,
    dailyGoal,
    bottleRemaining,
    bottleCapacity,
    lastSipTime,
    nextReminder,
    logSip,
  } = useHydration();

  const percent = Math.min(100, Math.round((currentIntake / dailyGoal) * 100));
  const remaining = Math.max(0, dailyGoal - currentIntake);
  // Water level Y inside 240-tall droplet viewBox: 225 is empty, 55 is full
  const waterTopY = 225 - (percent / 100) * 170;

  const todayStr = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const handleDropletPress = () => {
    logSip(150, false);
  };

  return (
    <ScreenShell>
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Stay hydrated</Text>
          <Text style={styles.subtitle}>{todayStr}</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            accessibilityLabel="Open My Tumbler"
            onPress={() => router.navigate('/bottle')}
            style={({ pressed }) => [styles.bellBtn, pressed && styles.pressed]}>
            <Ionicons name="pint-outline" size={21} color="#1E6FE0" />
          </Pressable>
          <Pressable
            accessibilityLabel="Hydration reminders"
            onPress={() =>
              Alert.alert(
                'Hydration Reminder',
                `Next reminder is set for ${nextReminder}. Want to test a phone notification in 5 seconds?`,
                [
                  { text: 'Close', style: 'cancel' },
                  {
                    text: 'Send Test (5s)',
                    onPress: () => {
                      sendTestHydrationNotification();
                    },
                  },
                ],
              )
            }
            style={({ pressed }) => [styles.bellBtn, pressed && styles.pressed]}>
            <Ionicons name="notifications-outline" size={22} color="#1E6FE0" />
            <View style={styles.notifDot} />
          </Pressable>
        </View>
      </View>

      {/* Weather Banner */}
      <Pressable
        onPress={() =>
          Alert.alert('Weather Adjustment', '34°C sunny · Goal adjusted +200 ml for hot weather.')
        }
        style={({ pressed }) => [styles.card, styles.weatherCard, pressed && styles.pressed]}>
        <View style={styles.weatherIconWrap}>
          <Ionicons name="sunny-outline" size={20} color="#B85C00" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.weatherTitle}>34°C, very hot today.</Text>
          <Text style={styles.weatherSub}>Time for a sip. Tap droplet to log +150 ml!</Text>
        </View>
      </Pressable>

      {/* Interactive Water Droplet */}
      <Pressable
        accessibilityLabel={`Water droplet filled ${percent} percent. Tap to log a sip`}
        onPress={handleDropletPress}
        style={({ pressed }) => [styles.dropletWrap, pressed && styles.pressed]}>
        <Svg width={240} height={288} viewBox="0 0 200 240">
          <Defs>
            <SvgLinearGradient id="wg" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#7CD0FF" />
              <Stop offset="50%" stopColor="#2F86F0" />
              <Stop offset="100%" stopColor="#0B4DB8" />
            </SvgLinearGradient>
            <RadialGradient id="gl2" cx="0.35" cy="0.3" r="0.9">
              <Stop offset="0%" stopColor="#FFFFFF" />
              <Stop offset="100%" stopColor="#CFE5FF" />
            </RadialGradient>
            <ClipPath id="dp">
              <Path d="M100 8 C100 8 22 98 22 150 a78 78 0 0 0 156 0 C178 98 100 8 100 8 Z" />
            </ClipPath>
          </Defs>

          {/* Droplet Glass Body */}
          <Path
            d="M100 8 C100 8 22 98 22 150 a78 78 0 0 0 156 0 C178 98 100 8 100 8 Z"
            fill="url(#gl2)"
            stroke="#FFFFFF"
            strokeWidth={3.5}
          />

          {/* Clipped Water */}
          <G clipPath="url(#dp)">
            <Rect x={0} y={waterTopY} width={200} height={240 - waterTopY} fill="url(#wg)" />
            <Path
              d={`M0 ${waterTopY} Q 50 ${waterTopY - 8} 100 ${waterTopY} T 200 ${waterTopY} L 200 240 L 0 240 Z`}
              fill="#8FD6FF"
              opacity={0.45}
            />
            <Circle cx={70} cy={200} r={4} fill="#FFFFFF" opacity={0.7} />
            <Circle cx={118} cy={190} r={3} fill="#FFFFFF" opacity={0.7} />
            <Circle cx={95} cy={210} r={5} fill="#FFFFFF" opacity={0.65} />
          </G>

          {/* Specular Glass Highlights */}
          <Path
            d="M56 126 C50 102 62 74 80 50"
            stroke="#FFFFFF"
            strokeWidth={6.5}
            strokeLinecap="round"
            fill="none"
            opacity={0.85}
          />
          <Circle cx={86} cy={40} r={3} fill="#FFFFFF" opacity={0.75} />

          {/* Value Text */}
          <SvgText
            x={100}
            y={156}
            textAnchor="middle"
            fontWeight="700"
            fontSize={34}
            fill={percent > 35 ? '#FFFFFF' : '#0B2A5B'}>
            {currentIntake.toLocaleString()}
          </SvgText>
          <SvgText
            x={100}
            y={178}
            textAnchor="middle"
            fontWeight="500"
            fontSize={15}
            fill={percent > 28 ? '#FFFFFF' : '#2F4F80'}>
            ml
          </SvgText>
        </Svg>
      </Pressable>

      {/* Progress Summary */}
      <View style={styles.progressSummary}>
        <Text style={styles.progressTitle}>
          {percent}% of your {dailyGoal.toLocaleString()} ml goal
        </Text>
        <Text style={styles.progressSub}>
          {remaining > 0 ? `${remaining.toLocaleString()} ml to go` : 'Goal achieved today!'}
        </Text>
      </View>

      {/* Sip & Reminder Cards */}
      <View style={styles.twoColRow}>
        <View style={[styles.card, styles.halfCard]}>
          <Text style={styles.statLabel}>Last sip detected</Text>
          <Text style={styles.statValue}>{lastSipTime}</Text>
        </View>
        <View style={[styles.card, styles.halfCard]}>
          <Text style={styles.statLabel}>Next reminder</Text>
          <Text style={styles.statValue}>{nextReminder}</Text>
        </View>
      </View>

      {/* In-app Hydration & History Widget */}
      <HydrationWidget />

      {/* Quick-switch to Tumbler tab */}
      <Pressable
        accessibilityLabel="Go to My Lazuli Tumbler"
        onPress={() => router.navigate('/bottle')}
        style={({ pressed }) => [styles.tumblerPill, pressed && styles.pressed]}>
        <View style={styles.greenDot} />
        <Ionicons name="pint-outline" size={16} color="#1E6FE0" />
        <Text style={styles.statusText}>
          {bottleName} · {bottleRemaining}/{bottleCapacity} ml
        </Text>
        <Ionicons name="chevron-forward" size={15} color="#2F4F80" />
      </Pressable>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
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
  bellBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...cardShadow,
  },
  notifDot: {
    position: 'absolute',
    top: 11,
    right: 12,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#D9822B',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    ...cardShadow,
  },
  weatherCard: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  weatherIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFE7CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weatherTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0B2A5B',
  },
  weatherSub: {
    fontSize: 13,
    color: '#2F4F80',
  },
  dropletWrap: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  progressSummary: {
    alignItems: 'center',
    marginTop: -6,
  },
  progressTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0B2A5B',
  },
  progressSub: {
    fontSize: 14,
    color: '#2F4F80',
    marginTop: 2,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
  },
  halfCard: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  statLabel: {
    fontSize: 12,
    color: '#2F4F80',
  },
  statValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#0B2A5B',
    marginTop: 2,
  },
  tumblerPill: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFFFFF',
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginTop: 2,
    ...cardShadow,
  },
  greenDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2E9E6B',
  },
  statusText: {
    fontSize: 13,
    color: '#2F4F80',
  },
  pressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});
