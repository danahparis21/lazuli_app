import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  ClipPath,
  Defs,
  G,
  Line,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';

import { ScreenShell } from '@/components/ScreenShell';
import { useHydration } from '@/context/HydrationContext';

const TEMP_PRESETS = [
  {
    key: 'cold',
    temp: 12,
    label: 'Cold',
    sub: 'Below 15°C',
    color: '#1E6FE0',
    bg: '#DCE8F3',
    icon: 'snow-outline' as const,
  },
  {
    key: 'good',
    temp: 24,
    label: 'Just Right',
    sub: '15–35°C',
    color: '#7A4A1E',
    bg: '#F6E6D5',
    icon: 'partly-sunny-outline' as const,
  },
  {
    key: 'hot',
    temp: 42,
    label: 'Hot',
    sub: 'Above 35°C',
    color: '#8A3F36',
    bg: '#F3DEDB',
    icon: 'sunny-outline' as const,
  },
];

export default function BottleScreen() {
  const {
    bottleName,
    bottleRemaining,
    bottleCapacity,
    temperature,
    tempLabel,
    tempColor,
    tempBg,
    logSip,
    setTemperaturePreset,
  } = useHydration();

  const pct = Math.round((bottleRemaining / bottleCapacity) * 100);
  // Inside tumbler body: top is y=76, bottom is y=296 (height = 220)
  const waterTopY = 296 - (pct / 100) * 212;

  const activePreset =
    TEMP_PRESETS.find((p) => p.label === tempLabel) ?? TEMP_PRESETS[1];

  return (
    <ScreenShell>
      {/* Header */}
      <View>
        <Text style={styles.title}>{bottleName}</Text>
        <Text style={styles.subtitle}>Tap tumbler to simulate a 150 ml sip</Text>
      </View>

      {/* Interactive Tumbler SVG */}
      <Pressable
        accessibilityLabel={`Tumbler with ${bottleRemaining} ml of ${bottleCapacity} ml remaining`}
        onPress={() => logSip(150, true)}
        style={({ pressed }) => [styles.tumblerWrap, pressed && styles.pressed]}>
        <Svg width={240} height={310} viewBox="0 0 230 310">
          <Defs>
            <SvgLinearGradient id="tw" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#7CD0FF" />
              <Stop offset="50%" stopColor="#2F86F0" />
              <Stop offset="100%" stopColor="#0B4DB8" />
            </SvgLinearGradient>
            <ClipPath id="tb">
              <Path d="M52 70 H148 Q158 70 158 82 V270 Q158 296 132 296 H68 Q42 296 42 270 V82 Q42 70 52 70 Z" />
            </ClipPath>
          </Defs>

          {/* Bottle Handle */}
          <Path
            d="M168 102 h14 a20 20 0 0 1 20 20 v30 a20 20 0 0 1 -20 20 h-14"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={10}
            strokeLinecap="round"
            opacity={0.9}
          />

          <G transform="translate(10,0)">
            {/* Glass Body */}
            <Path
              d="M52 70 H148 Q158 70 158 82 V270 Q158 296 132 296 H68 Q42 296 42 270 V82 Q42 70 52 70 Z"
              fill="rgba(255,255,255,0.72)"
              stroke="#FFFFFF"
              strokeWidth={3.5}
            />

            {/* Clipped Water */}
            <G clipPath="url(#tb)">
              <Rect x={35} y={waterTopY} width={135} height={310 - waterTopY} fill="url(#tw)" />
              <Path
                d={`M35 ${waterTopY} Q 70 ${waterTopY - 6} 100 ${waterTopY} T 165 ${waterTopY} L 165 310 L 35 310 Z`}
                fill="#8FD6FF"
                opacity={0.45}
              />
              <Circle cx={78} cy={272} r={4} fill="#FFFFFF" opacity={0.75} />
              <Circle cx={120} cy={262} r={3} fill="#FFFFFF" opacity={0.75} />
              <Circle cx={98} cy={280} r={3.5} fill="#FFFFFF" opacity={0.7} />
            </G>

            {/* Tumbler Cap / Lid */}
            <Rect
              x={38}
              y={46}
              width={124}
              height={26}
              rx={10}
              fill="#1E6FE0"
              stroke="#FFFFFF"
              strokeWidth={3}
            />
            <Rect
              x={82}
              y={34}
              width={36}
              height={14}
              rx={6}
              fill="#4DB5FF"
              stroke="#FFFFFF"
              strokeWidth={2}
            />

            {/* Gloss Highlights */}
            <Path
              d="M58 96 C56 128 56 168 60 202"
              stroke="#FFFFFF"
              strokeWidth={6.5}
              strokeLinecap="round"
              fill="none"
              opacity={0.85}
            />
            <Path
              d="M58 218 C59 236 60 250 64 262"
              stroke="#FFFFFF"
              strokeWidth={5}
              strokeLinecap="round"
              fill="none"
              opacity={0.5}
            />

            {/* Measurement Ticks */}
            <G stroke="#0B2A5B" strokeWidth={1.5} opacity={0.5}>
              <Line x1={148} y1={96} x2={140} y2={96} />
              <Line x1={148} y1={156} x2={140} y2={156} />
              <Line x1={148} y1={216} x2={140} y2={216} />
              <Line x1={148} y1={270} x2={140} y2={270} />
            </G>
          </G>
        </Svg>
      </Pressable>

      {/* Remaining Volume */}
      <View style={styles.volWrap}>
        <Text style={styles.volLabel}>Water remaining in tumbler</Text>
        <Text style={styles.volValue}>
          {bottleRemaining} <Text style={styles.volUnit}>ml</Text>
        </Text>
        <Text style={styles.volPercent}>
          {pct}% of {bottleCapacity} ml {bottleRemaining < 150 ? '· Tap tumbler to refill' : ''}
        </Text>
      </View>

      {/* Temperature Live Status Card */}
      <View style={[styles.card, styles.tempStatusCard]}>
        <View style={[styles.tempIconWrap, { backgroundColor: tempBg }]}>
          <Ionicons name={activePreset.icon} size={28} color={tempColor} />
        </View>
        <View>
          <Text style={styles.tempCardLabel}>Water temperature</Text>
          <Text style={styles.tempCardVal}>{temperature}°C</Text>
          <Text style={[styles.tempCardStatus, { color: tempColor }]}>{tempLabel}</Text>
        </View>
      </View>

      {/* Temperature Simulator Pills */}
      <View style={styles.tempPillsRow}>
        {TEMP_PRESETS.map((preset) => {
          const isActive = tempLabel === preset.label;
          return (
            <Pressable
              key={preset.key}
              onPress={() =>
                setTemperaturePreset(preset.temp, preset.label, preset.color, preset.bg)
              }
              style={({ pressed }) => [
                styles.tempPill,
                isActive && {
                  backgroundColor: preset.bg,
                  borderColor: preset.color,
                },
                pressed && styles.pressed,
              ]}>
              <Ionicons name={preset.icon} size={20} color={preset.color} />
              <Text style={[styles.tempPillTitle, { color: preset.color }]}>{preset.label}</Text>
              <Text style={[styles.tempPillSub, { color: preset.color }]}>{preset.sub}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.statusRow}>
        <View style={styles.greenDot} />
        <Text style={styles.statusText}>Simulated sensor · updated just now</Text>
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
  tumblerWrap: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  volWrap: {
    alignItems: 'center',
    marginTop: -8,
  },
  volLabel: {
    fontSize: 12,
    color: '#2F4F80',
  },
  volValue: {
    fontSize: 38,
    fontWeight: '700',
    color: '#0B2A5B',
    lineHeight: 44,
  },
  volUnit: {
    fontSize: 18,
    fontWeight: '600',
  },
  volPercent: {
    fontSize: 14,
    color: '#2F4F80',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    ...cardShadow,
  },
  tempStatusCard: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  tempIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tempCardLabel: {
    fontSize: 12,
    color: '#2F4F80',
  },
  tempCardVal: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0B2A5B',
    lineHeight: 28,
  },
  tempCardStatus: {
    fontSize: 14,
    fontWeight: '600',
  },
  tempPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tempPill: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 2,
    ...cardShadow,
  },
  tempPillTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  tempPillSub: {
    fontSize: 11,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
