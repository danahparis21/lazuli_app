import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_ONBOARDING_KEY = '@lazuli_onboarding_done';
const STORAGE_BOTTLE_NAME_KEY = '@lazuli_bottle_name';

import {
  deleteTodaySips,
  fetchHydrationState,
  postSip,
  syncProfile,
} from '@/utils/api';
import {
  cancelHydrationReminders,
  scheduleHydrationReminders,
} from '@/utils/notifications';
import { updateLazuliHomeWidget } from '@/widgets/LazuliHydrationWidget';

export type ActivityLevel = 'light' | 'moderate' | 'active';
export type HealthCondition = 'none' | 'kidney' | 'heart' | 'diabetes' | 'pregnant';

export interface DrinkRecord {
  id: string;
  amountMl: number;
  timeLabel: string;
  tempC: number;
  tempLabel: string;
  tempColor: string;
  tempBg: string;
}

export interface HydrationSettings {
  hydrationReminders: boolean;
  goalReminders: boolean;
  lowBattery: boolean;
  bottleEmpty: boolean;
  soundEffects: boolean;
  hapticFeedback: boolean;
}

interface HydrationContextValue {
  bottleName: string;
  hasCompletedOnboarding: boolean;
  isHydratingStorage: boolean;
  currentIntake: number;
  dailyGoal: number;
  glasses: number;
  mlPerGlass: number;
  bottleRemaining: number;
  bottleCapacity: number;
  temperature: number;
  tempLabel: string;
  tempColor: string;
  tempBg: string;
  lastSipTime: string;
  nextReminder: string;
  heightCm: string;
  weightKg: string;
  activityLevel: ActivityLevel;
  healthCondition: HealthCondition;
  records: DrinkRecord[];
  settings: HydrationSettings;
  setHeightCm: (val: string) => void;
  setWeightKg: (val: string) => void;
  setActivityLevel: (val: ActivityLevel) => void;
  setHealthCondition: (val: HealthCondition) => void;
  adjustGlasses: (delta: number) => void;
  logSip: (amountMl?: number, fromBottle?: boolean) => 'sipped' | 'refilled';
  setTemperaturePreset: (temp: number, label: string, color: string, bg: string) => void;
  toggleSetting: (key: keyof HydrationSettings) => void;
  setBottleName: (name: string) => void;
  completeOnboarding: (name?: string) => void;
  resetOnboarding: () => void;
  resetToday: () => void;
}

const INITIAL_RECORDS: DrinkRecord[] = [
  {
    id: '1',
    amountMl: 300,
    timeLabel: 'Today · 2:10 PM',
    tempC: 24,
    tempLabel: 'Just Right',
    tempColor: '#7A4A1E',
    tempBg: '#F6E6D5',
  },
  {
    id: '2',
    amountMl: 350,
    timeLabel: 'Today · 12:05 PM',
    tempC: 12,
    tempLabel: 'Cold',
    tempColor: '#32587F',
    tempBg: '#DCE8F3',
  },
  {
    id: '3',
    amountMl: 250,
    timeLabel: 'Today · 10:30 AM',
    tempC: 26,
    tempLabel: 'Just Right',
    tempColor: '#7A4A1E',
    tempBg: '#F6E6D5',
  },
  {
    id: '4',
    amountMl: 300,
    timeLabel: 'Today · 8:00 AM',
    tempC: 22,
    tempLabel: 'Just Right',
    tempColor: '#7A4A1E',
    tempBg: '#F6E6D5',
  },
];

const HydrationContext = createContext<HydrationContextValue | null>(null);

export function HydrationProvider({ children }: { children: React.ReactNode }) {
  const mlPerGlass = 240;
  const bottleCapacity = 750;

  const [bottleName, setBottleNameState] = useState('My Lazuli');
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [isHydratingStorage, setIsHydratingStorage] = useState(true);
  const [glasses, setGlasses] = useState(10);
  const [currentIntake, setCurrentIntake] = useState(1200);
  const [bottleRemaining, setBottleRemaining] = useState(450);
  const [temperature, setTemperature] = useState(24);
  const [tempLabel, setTempLabel] = useState('Just Right');
  const [tempColor, setTempColor] = useState('#7A4A1E');
  const [tempBg, setTempBg] = useState('#F6E6D5');
  const [lastSipTime, setLastSipTime] = useState('2:10 PM');
  const [nextReminder] = useState('3:30 PM');

  const [heightCm, setHeightCmState] = useState('165');
  const [weightKg, setWeightKgState] = useState('58');
  const [activityLevel, setActivityLevelState] = useState<ActivityLevel>('moderate');
  const [healthCondition, setHealthConditionState] = useState<HealthCondition>('none');
  const [records, setRecords] = useState<DrinkRecord[]>(INITIAL_RECORDS);

  const [settings, setSettings] = useState<HydrationSettings>({
    hydrationReminders: true,
    goalReminders: true,
    lowBattery: true,
    bottleEmpty: true,
    soundEffects: false,
    hapticFeedback: true,
  });

  const dailyGoal = glasses * mlPerGlass;

  // Keep iOS Home-Screen Widget synced whenever hydration state changes
  useEffect(() => {
    updateLazuliHomeWidget({
      bottleName,
      currentIntake,
      dailyGoal,
      bottleRemaining,
      bottleCapacity,
    });
  }, [bottleName, currentIntake, dailyGoal, bottleRemaining, bottleCapacity]);

  const mapTempStyle = (label: string) => {
    if (label === 'Cold') return { color: '#32587F', bg: '#DCE8F3' };
    if (label === 'Hot') return { color: '#8A3F36', bg: '#F3DEDB' };
    return { color: '#7A4A1E', bg: '#F6E6D5' };
  };

  // Load local device onboarding flag + synced state from Vercel + Supabase
  useEffect(() => {
    let active = true;

    async function bootstrap() {
      try {
        const [savedDone, savedName] = await Promise.all([
          AsyncStorage.getItem(STORAGE_ONBOARDING_KEY),
          AsyncStorage.getItem(STORAGE_BOTTLE_NAME_KEY),
        ]);
        if (!active) return;

        if (savedName) {
          setBottleNameState(savedName);
        }
        if (savedDone === 'true') {
          setHasCompletedOnboarding(true);
        }
      } catch {
        // Ignore local storage errors
      } finally {
        if (active) setIsHydratingStorage(false);
      }

      try {
        const data = await fetchHydrationState();
        if (!active || !data?.profile) return;
        const p = data.profile;
        const serverName = p.bottle_name || 'My Lazuli';
        setBottleNameState(serverName);
        AsyncStorage.setItem(STORAGE_BOTTLE_NAME_KEY, serverName).catch(() => {});

        setBottleRemaining(p.bottle_remaining ?? 450);
        setGlasses(p.glasses || Math.max(4, Math.round((p.daily_goal_ml || 2400) / mlPerGlass)));
        setHeightCmState(p.height_cm || '165');
        setWeightKgState(p.weight_kg || '58');
        setActivityLevelState((p.activity_level as ActivityLevel) || 'moderate');
        setHealthConditionState((p.health_condition as HealthCondition) || 'none');
        setSettings((prev) => ({
          ...prev,
          hydrationReminders: p.hydration_reminders ?? true,
        }));
        setCurrentIntake(data.currentIntake ?? 0);

        if (Array.isArray(data.records)) {
          const mapped: DrinkRecord[] = data.records.map((r) => {
            const st = mapTempStyle(r.temp_label);
            const t = new Date(r.created_at).toLocaleTimeString([], {
              hour: 'numeric',
              minute: '2-digit',
            });
            return {
              id: r.id,
              amountMl: r.amount_ml,
              timeLabel: `Today · ${t}`,
              tempC: r.temp_c,
              tempLabel: r.temp_label,
              tempColor: st.color,
              tempBg: st.bg,
            };
          });
          setRecords(mapped);
          if (mapped.length > 0) {
            setLastSipTime(mapped[0].timeLabel.replace('Today · ', ''));
          }
        }
      } catch {
        // Offline / fallback to local simulated defaults
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, []);

  const setBottleName = (name: string) => {
    setBottleNameState(name);
    AsyncStorage.setItem(STORAGE_BOTTLE_NAME_KEY, name).catch(() => {});
    syncProfile({ bottleName: name }).catch(() => {});
  };

  const setHeightCm = (val: string) => {
    setHeightCmState(val);
    syncProfile({ heightCm: val }).catch(() => {});
  };

  const setWeightKg = (val: string) => {
    setWeightKgState(val);
    syncProfile({ weightKg: val }).catch(() => {});
  };

  const setActivityLevel = (val: ActivityLevel) => {
    setActivityLevelState(val);
    syncProfile({ activityLevel: val }).catch(() => {});
  };

  const setHealthCondition = (val: HealthCondition) => {
    setHealthConditionState(val);
    syncProfile({ healthCondition: val }).catch(() => {});
  };

  const adjustGlasses = (delta: number) => {
    setGlasses((prev) => {
      const next = Math.min(20, Math.max(4, prev + delta));
      syncProfile({ glasses: next, dailyGoalMl: next * mlPerGlass }).catch(() => {});
      return next;
    });
  };

  const logSip = (amountMl = 150, fromBottle = false): 'sipped' | 'refilled' => {
    if (fromBottle && bottleRemaining < amountMl) {
      setBottleRemaining(bottleCapacity);
      syncProfile({ bottleRemaining: bottleCapacity }).catch(() => {});
      return 'refilled';
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const nextRemaining = fromBottle ? Math.max(0, bottleRemaining - amountMl) : bottleRemaining;

    setCurrentIntake((prev) => prev + amountMl);
    if (fromBottle) {
      setBottleRemaining(nextRemaining);
    }
    setLastSipTime(timeStr);
    setRecords((prev) => [
      {
        id: String(Date.now()),
        amountMl,
        timeLabel: `Today · ${timeStr}`,
        tempC: temperature,
        tempLabel,
        tempColor,
        tempBg,
      },
      ...prev,
    ]);

    postSip({
      amountMl,
      tempC: temperature,
      tempLabel,
      bottleRemaining: nextRemaining,
    }).catch(() => {});

    return 'sipped';
  };

  const setTemperaturePreset = (temp: number, label: string, color: string, bg: string) => {
    setTemperature(temp);
    setTempLabel(label);
    setTempColor(color);
    setTempBg(bg);
  };

  const toggleSetting = (key: keyof HydrationSettings) => {
    setSettings((prev) => {
      const nextVal = !prev[key];
      if (key === 'hydrationReminders') {
        syncProfile({ hydrationReminders: nextVal }).catch(() => {});
        if (nextVal) {
          scheduleHydrationReminders(90).catch(() => {});
        } else {
          cancelHydrationReminders().catch(() => {});
        }
      }
      return { ...prev, [key]: nextVal };
    });
  };

  const completeOnboarding = (name?: string) => {
    const trimmed = name?.trim();
    if (trimmed && trimmed.length > 0) {
      setBottleNameState(trimmed);
      AsyncStorage.setItem(STORAGE_BOTTLE_NAME_KEY, trimmed).catch(() => {});
      syncProfile({ bottleName: trimmed }).catch(() => {});
    }
    AsyncStorage.setItem(STORAGE_ONBOARDING_KEY, 'true').catch(() => {});
    setHasCompletedOnboarding(true);
    if (settings.hydrationReminders) {
      scheduleHydrationReminders(90).catch(() => {});
    }
  };

  const resetOnboarding = () => {
    AsyncStorage.removeItem(STORAGE_ONBOARDING_KEY).catch(() => {});
    setHasCompletedOnboarding(false);
  };

  const resetToday = () => {
    setCurrentIntake(0);
    setBottleRemaining(bottleCapacity);
    setRecords([]);
    deleteTodaySips().catch(() => {});
  };

  return (
    <HydrationContext.Provider
      value={{
        bottleName,
        hasCompletedOnboarding,
        isHydratingStorage,
        currentIntake,
        dailyGoal,
        glasses,
        mlPerGlass,
        bottleRemaining,
        bottleCapacity,
        temperature,
        tempLabel,
        tempColor,
        tempBg,
        lastSipTime,
        nextReminder,
        heightCm,
        weightKg,
        activityLevel,
        healthCondition,
        records,
        settings,
        setHeightCm,
        setWeightKg,
        setActivityLevel,
        setHealthCondition,
        adjustGlasses,
        logSip,
        setTemperaturePreset,
        toggleSetting,
        setBottleName,
        completeOnboarding,
        resetOnboarding,
        resetToday,
      }}>
      {children}
    </HydrationContext.Provider>
  );
}

export function useHydration() {
  const ctx = useContext(HydrationContext);
  if (!ctx) {
    throw new Error('useHydration must be used within a HydrationProvider');
  }
  return ctx;
}
