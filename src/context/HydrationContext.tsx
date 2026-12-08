import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_ONBOARDING_KEY = '@lazuli_onboarding_done';
const STORAGE_BOTTLE_NAME_KEY = '@lazuli_bottle_name';
const STORAGE_SMART_PROFILE_KEY = '@lazuli_smart_profile';

import {
  deleteTodaySips,
  fetchHydrationState,
  postSip,
  syncProfile,
} from '@/utils/api';
import {
  ActivityLevel,
  BiologicalSex,
  calculateRecommendedGoal,
  ClimateType,
  evaluateHydrationStatus,
  HealthCondition,
  HydrationEvaluation,
} from '@/utils/hydrationAdvisor';
import {
  cancelHydrationReminders,
  scheduleHydrationReminders,
} from '@/utils/notifications';
import { fetchLocalWeather } from '@/utils/weather';
import { updateLazuliHomeWidget } from '@/widgets/LazuliHydrationWidget';

export type { ActivityLevel, BiologicalSex, ClimateType, HealthCondition };

export interface DrinkRecord {
  id: string;
  amountMl: number;
  timeLabel: string;
  timestamp?: number;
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
  age: string;
  sex: BiologicalSex;
  climate: ClimateType;
  providerLimitMl: string;
  activityLevel: ActivityLevel;
  healthCondition: HealthCondition;
  recommendedMl: number;
  recommendedGlasses: number;
  recommendationNote: string;
  evaluation: HydrationEvaluation;
  weatherTempC: number | null;
  isHotWeather: boolean;
  weatherAllowed: boolean;
  refreshWeather: () => Promise<void>;
  records: DrinkRecord[];
  settings: HydrationSettings;
  setHeightCm: (val: string) => void;
  setWeightKg: (val: string) => void;
  setAge: (val: string) => void;
  setSex: (val: BiologicalSex) => void;
  setClimate: (val: ClimateType) => void;
  setProviderLimitMl: (val: string) => void;
  setActivityLevel: (val: ActivityLevel) => void;
  setHealthCondition: (val: HealthCondition) => void;
  setDailyGoalMl: (ml: number) => void;
  applyRecommendedGoal: () => void;
  adjustGoalMl: (deltaMl: number) => void;
  logSip: (amountMl?: number, fromBottle?: boolean) => 'sipped' | 'refilled';
  refillBottle: () => void;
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
  const bottleCapacity = 500;

  const [bottleName, setBottleNameState] = useState('My Lazuli');
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState(false);
  const [isHydratingStorage, setIsHydratingStorage] = useState(true);
  const [customGoalMl, setCustomGoalMl] = useState<number | null>(null);
  const [currentIntake, setCurrentIntake] = useState(1200);
  const [bottleRemaining, setBottleRemaining] = useState(350);
  const [temperature, setTemperature] = useState(24);
  const [tempLabel, setTempLabel] = useState('Just Right');
  const [tempColor, setTempColor] = useState('#7A4A1E');
  const [tempBg, setTempBg] = useState('#F6E6D5');
  const [lastSipTime, setLastSipTime] = useState('2:10 PM');

  const [heightCm, setHeightCmState] = useState('165');
  const [weightKg, setWeightKgState] = useState('58');
  const [age, setAgeState] = useState('22');
  const [sex, setSexState] = useState<BiologicalSex>('female');
  const [climate, setClimateState] = useState<ClimateType>('hot');
  const [providerLimitMl, setProviderLimitMlState] = useState('');
  const [activityLevel, setActivityLevelState] = useState<ActivityLevel>('moderate');
  const [healthCondition, setHealthConditionState] = useState<HealthCondition>('none');
  const [weatherTempC, setWeatherTempC] = useState<number | null>(null);
  const [isHotWeather, setIsHotWeather] = useState(false);
  const [weatherAllowed, setWeatherAllowed] = useState(false);
  const [records, setRecords] = useState<DrinkRecord[]>(INITIAL_RECORDS);

  const [settings, setSettings] = useState<HydrationSettings>({
    hydrationReminders: true,
    goalReminders: true,
    lowBattery: true,
    bottleEmpty: true,
    soundEffects: false,
    hapticFeedback: true,
  });

  const recommendation = useMemo(
    () =>
      calculateRecommendedGoal({
        weightKg,
        age,
        sex,
        activityLevel,
        climate,
        healthCondition,
        providerLimitMl,
      }),
    [weightKg, age, sex, activityLevel, climate, healthCondition, providerLimitMl],
  );

  // Automatically follows recommendation unless user manually overrides My Daily Target
  const dailyGoal = customGoalMl ?? recommendation.recommendedMl;
  const glasses = Math.max(1, Math.round(dailyGoal / mlPerGlass));

  const evaluation = useMemo(
    () =>
      evaluateHydrationStatus({
        currentIntake,
        dailyGoal,
        records,
        climate,
        providerLimitMl,
      }),
    [currentIntake, dailyGoal, records, climate, providerLimitMl],
  );

  const nextReminder = evaluation.nextReminderLabel;

  const refreshWeather = async () => {
    const res = await fetchLocalWeather();
    setWeatherAllowed(res.granted);
    setWeatherTempC(res.tempC);
    setIsHotWeather(res.isHot);
    if (res.granted && res.tempC !== null) {
      const nextClimate: ClimateType =
        res.tempC >= 30 ? 'hot' : res.tempC >= 22 ? 'warm' : 'temperate';
      setClimateState(nextClimate);
    }
  };

  useEffect(() => {
    if (!hasCompletedOnboarding) return;
    refreshWeather().catch(() => {});
  }, [hasCompletedOnboarding]);

  const saveSmartProfile = (
    patch: Partial<{
      age: string;
      sex: BiologicalSex;
      climate: ClimateType;
      providerLimitMl: string;
      customGoalMl: number | null;
    }>,
  ) => {
    const next = {
      age,
      sex,
      climate,
      providerLimitMl,
      customGoalMl,
      ...patch,
    };
    AsyncStorage.setItem(STORAGE_SMART_PROFILE_KEY, JSON.stringify(next)).catch(() => {});
  };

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
        const [savedDone, savedName, savedSmart] = await Promise.all([
          AsyncStorage.getItem(STORAGE_ONBOARDING_KEY),
          AsyncStorage.getItem(STORAGE_BOTTLE_NAME_KEY),
          AsyncStorage.getItem(STORAGE_SMART_PROFILE_KEY),
        ]);
        if (!active) return;

        if (savedName) {
          setBottleNameState(savedName);
        }
        if (savedDone === 'true') {
          setHasCompletedOnboarding(true);
        }
        if (savedSmart) {
          const parsed = JSON.parse(savedSmart);
          if (parsed.age) setAgeState(parsed.age);
          if (parsed.sex) setSexState(parsed.sex);
          if (parsed.climate) setClimateState(parsed.climate);
          if (parsed.providerLimitMl !== undefined) setProviderLimitMlState(parsed.providerLimitMl);
          if (parsed.customGoalMl !== undefined) setCustomGoalMl(parsed.customGoalMl);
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

        setBottleRemaining(Math.min(bottleCapacity, p.bottle_remaining ?? 350));
        if (p.daily_goal_ml) {
          setCustomGoalMl(p.daily_goal_ml);
        }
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
              timestamp: new Date(r.created_at).getTime(),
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
    setCustomGoalMl(null);
    saveSmartProfile({ customGoalMl: null });
    syncProfile({ weightKg: val }).catch(() => {});
  };

  const setAge = (val: string) => {
    setAgeState(val);
    setCustomGoalMl(null);
    saveSmartProfile({ age: val, customGoalMl: null });
  };

  const setSex = (val: BiologicalSex) => {
    setSexState(val);
    setCustomGoalMl(null);
    saveSmartProfile({ sex: val, customGoalMl: null });
  };

  const setClimate = (val: ClimateType) => {
    setClimateState(val);
    setCustomGoalMl(null);
    saveSmartProfile({ climate: val, customGoalMl: null });
  };

  const setProviderLimitMl = (val: string) => {
    setProviderLimitMlState(val);
    setCustomGoalMl(null);
    saveSmartProfile({ providerLimitMl: val, customGoalMl: null });
  };

  const setDailyGoalMl = (ml: number) => {
    const clamped = Math.min(4500, Math.max(800, Math.round(ml)));
    setCustomGoalMl(clamped);
    saveSmartProfile({ customGoalMl: clamped });
    syncProfile({
      dailyGoalMl: clamped,
      glasses: Math.max(1, Math.round(clamped / mlPerGlass)),
    }).catch(() => {});
  };

  const applyRecommendedGoal = () => {
    setCustomGoalMl(null);
    saveSmartProfile({ customGoalMl: null });
    syncProfile({
      glasses: recommendation.recommendedGlasses,
      dailyGoalMl: recommendation.recommendedMl,
    }).catch(() => {});
  };

  const setActivityLevel = (val: ActivityLevel) => {
    setActivityLevelState(val);
    setCustomGoalMl(null);
    saveSmartProfile({ customGoalMl: null });
    syncProfile({ activityLevel: val }).catch(() => {});
  };

  const setHealthCondition = (val: HealthCondition) => {
    setHealthConditionState(val);
    setCustomGoalMl(null);
    saveSmartProfile({ customGoalMl: null });
    syncProfile({ healthCondition: val }).catch(() => {});
  };

  const adjustGoalMl = (deltaMl: number) => {
    const next = Math.min(4500, Math.max(800, dailyGoal + deltaMl));
    setDailyGoalMl(next);
  };

  const logSip = (amountMl = 150, fromBottle = false): 'sipped' | 'refilled' => {
    if (fromBottle && bottleRemaining < amountMl) {
      setBottleRemaining(bottleCapacity);
      syncProfile({ bottleRemaining: bottleCapacity }).catch(() => {});
      return 'refilled';
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const nextRemaining = Math.max(0, bottleRemaining - amountMl);

    setCurrentIntake((prev) => prev + amountMl);
    setBottleRemaining(nextRemaining);
    setLastSipTime(timeStr);
    setRecords((prev) => [
      {
        id: String(Date.now()),
        amountMl,
        timeLabel: `Today · ${timeStr}`,
        timestamp: Date.now(),
        tempC: temperature,
        tempLabel,
        tempColor,
        tempBg,
      },
      ...prev,
    ]);

    // Adaptively reschedule or pause device reminders after logging
    if (settings.hydrationReminders && hasCompletedOnboarding) {
      const nextEval = evaluateHydrationStatus({
        currentIntake: currentIntake + amountMl,
        dailyGoal,
        records: [{ amountMl, timestamp: Date.now() }, ...records],
        climate,
        providerLimitMl,
      });
      if (nextEval.shouldRemind && nextEval.recommendedIntervalMinutes > 0) {
        scheduleHydrationReminders(nextEval.recommendedIntervalMinutes).catch(() => {});
      } else {
        cancelHydrationReminders().catch(() => {});
      }
    }

    postSip({
      amountMl,
      tempC: temperature,
      tempLabel,
      bottleRemaining: nextRemaining,
    }).catch(() => {});

    return 'sipped';
  };

  const refillBottle = () => {
    setBottleRemaining(bottleCapacity);
    syncProfile({ bottleRemaining: bottleCapacity }).catch(() => {});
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
        age,
        sex,
        climate,
        providerLimitMl,
        activityLevel,
        healthCondition,
        recommendedMl: recommendation.recommendedMl,
        recommendedGlasses: recommendation.recommendedGlasses,
        recommendationNote: recommendation.note,
        evaluation,
        weatherTempC,
        isHotWeather,
        weatherAllowed,
        refreshWeather,
        records,
        settings,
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
        logSip,
        refillBottle,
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
