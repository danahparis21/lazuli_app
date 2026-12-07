import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenShell } from '@/components/ScreenShell';
import { HydrationSettings, useHydration } from '@/context/HydrationContext';
import { sendTestHydrationNotification } from '@/utils/notifications';

function SettingInfoRow({
  label,
  value,
  onPress,
  isLast,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  isLast?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isLast && styles.rowLast,
        pressed && { opacity: 0.7 },
      ]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value ? `${value} ›` : '›'}</Text>
    </Pressable>
  );
}

function SettingToggleRow({
  label,
  value,
  onToggle,
  isLast,
}: {
  label: string;
  value: boolean;
  onToggle: () => void;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.row, isLast && styles.rowLast]}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: '#C9DDF5', true: '#1E6FE0' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

export default function SettingsScreen() {
  const router = useRouter();
  const {
    bottleName,
    dailyGoal,
    bottleCapacity,
    settings,
    setBottleName,
    toggleSetting,
    resetOnboarding,
    resetToday,
  } = useHydration();

  const [nameModalVisible, setNameModalVisible] = useState(false);
  const [draftName, setDraftName] = useState(bottleName);

  const openNameEditor = () => {
    setDraftName(bottleName);
    setNameModalVisible(true);
  };

  const saveBottleName = () => {
    const trimmed = draftName.trim();
    if (trimmed.length > 0) {
      setBottleName(trimmed);
    }
    setNameModalVisible(false);
  };

  const handleTestNotification = async () => {
    const ok = await sendTestHydrationNotification();
    if (ok) {
      Alert.alert(
        'Reminder Scheduled',
        'A hydration notification will appear on your device in 5 seconds.',
      );
    } else {
      Alert.alert(
        'Notifications Unavailable',
        'Please allow notification permissions in your phone settings (not supported on web).',
      );
    }
  };

  const handleConfirmReset = () => {
    Alert.alert(
      'Reset hydration data?',
      'This will clear today’s logged ml and drinking records. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            resetToday();
            Alert.alert('Reset Complete', 'Today’s hydration data has been cleared.');
          },
        },
      ],
    );
  };

  const toggleItem = (key: keyof HydrationSettings, label: string) => ({
    label,
    value: settings[key],
    onToggle: () => toggleSetting(key),
  });

  return (
    <ScreenShell>
      {/* Header */}
      <View>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Lazuli tumbler and app</Text>
      </View>

      {/* BOTTLE */}
      <Text style={styles.groupHeading}>BOTTLE</Text>
      <View style={styles.card}>
        <SettingInfoRow
          label="Bottle name"
          value={bottleName}
          onPress={openNameEditor}
        />
        <SettingInfoRow
          label="Bottle capacity"
          value={`${bottleCapacity} ml`}
          onPress={() => Alert.alert('Bottle Capacity', `${bottleCapacity} ml`)}
        />
        <SettingInfoRow
          label="Unit"
          value="mL"
          onPress={() => Alert.alert('Unit', 'Milliliters (mL)')}
        />
        <SettingInfoRow
          label="Battery"
          value="82%"
          onPress={() => Alert.alert('Battery', '82% (approx 6 days left, simulated)')}
        />
        <SettingInfoRow
          label="Recalibrate water sensor"
          onPress={() => Alert.alert('Sensor', 'Simulated water sensor recalibrated!')}
        />
        <SettingInfoRow
          label="Disconnect / reconnect"
          value="Simulated"
          isLast
          onPress={() => Alert.alert('Connection', 'Running in simulated tumbler mode.')}
        />
      </View>

      {/* HYDRATION */}
      <Text style={styles.groupHeading}>HYDRATION</Text>
      <View style={styles.card}>
        <SettingInfoRow
          label="Daily water goal"
          value={`${dailyGoal.toLocaleString()} ml`}
          onPress={() => router.push('/goal')}
        />
        <SettingInfoRow
          label="Default drink amount"
          value="150 ml"
          onPress={() => Alert.alert('Default Sip', '150 ml per simulated sip')}
        />
        <SettingInfoRow
          label="Default drink type"
          value="Water"
          onPress={() => Alert.alert('Drink Type', 'Fresh Water')}
        />
        <SettingInfoRow
          label="Goal calculation"
          value="Personalized"
          isLast
          onPress={() =>
            Alert.alert('Goal Calculation', 'Auto-personalized by size and weather.')
          }
        />
      </View>

      {/* NOTIFICATIONS */}
      <Text style={styles.groupHeading}>NOTIFICATIONS</Text>
      <View style={styles.card}>
        <SettingToggleRow {...toggleItem('hydrationReminders', 'Hydration reminders')} />
        <SettingToggleRow {...toggleItem('goalReminders', 'Goal reminders')} />
        <SettingToggleRow {...toggleItem('lowBattery', 'Low battery')} />
        <SettingToggleRow {...toggleItem('bottleEmpty', 'Bottle empty')} />
        <SettingInfoRow
          label="Send test notification (5s)"
          value="Test"
          isLast
          onPress={handleTestNotification}
        />
      </View>

      {/* DATA */}
      <Text style={styles.groupHeading}>DATA</Text>
      <View style={styles.card}>
        <SettingInfoRow label="Drinking history" onPress={() => router.push('/history')} />
        <SettingInfoRow
          label="Reset hydration data"
          isLast
          onPress={handleConfirmReset}
        />
      </View>

      {/* APP */}
      <Text style={styles.groupHeading}>APP</Text>
      <View style={styles.card}>
        <SettingToggleRow {...toggleItem('soundEffects', 'Sound effects')} />
        <SettingToggleRow {...toggleItem('hapticFeedback', 'Haptic feedback')} />
        <SettingInfoRow
          label="Run setup & pairing again"
          onPress={resetOnboarding}
        />
        <SettingInfoRow
          label="About Lazuli"
          isLast
          onPress={() => Alert.alert('Lazuli App', 'Lazuli Smart Tumbler Companion v1.0.0')}
        />
      </View>

      {/* Edit Bottle Name Modal */}
      <Modal
        visible={nameModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNameModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Tumbler Name</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              placeholder="Enter tumbler name"
              placeholderTextColor="#7A95BA"
              maxLength={24}
              autoFocus
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setNameModalVisible(false)}
                style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable onPress={saveBottleName} style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  groupHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E6FE0',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 2,
    ...cardShadow,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: '#E4F0FF',
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowLabel: {
    fontSize: 14,
    color: '#0B2A5B',
  },
  rowValue: {
    fontSize: 13,
    color: '#2F4F80',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(11, 42, 91, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0B2A5B',
  },
  modalInput: {
    height: 48,
    borderRadius: 14,
    backgroundColor: '#F2F8FF',
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#0B2A5B',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#F2F8FF',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2F4F80',
  },
  modalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 16,
    backgroundColor: '#1E6FE0',
  },
  modalSaveText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
