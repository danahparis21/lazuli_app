export type ActivityLevel = 'light' | 'moderate' | 'active';
export type HealthCondition = 'none' | 'kidney' | 'heart' | 'diabetes' | 'pregnant';
export type BiologicalSex = 'female' | 'male' | 'other';
export type ClimateType = 'temperate' | 'warm' | 'hot';

export interface HydrationProfileInput {
  weightKg: string;
  age: string;
  sex: BiologicalSex;
  activityLevel: ActivityLevel;
  climate: ClimateType;
  healthCondition: HealthCondition;
  providerLimitMl: string;
}

export type HydrationRiskState =
  | 'below_goal'
  | 'goal_reached'
  | 'goal_exceeded'
  | 'rapid_intake'
  | 'very_high_intake';

export type AdvisorTone = 'info' | 'success' | 'caution' | 'warning';

export interface HydrationEvaluation {
  state: HydrationRiskState;
  tone: AdvisorTone;
  title: string;
  message: string;
  shouldRemind: boolean;
  recommendedIntervalMinutes: number;
  nextReminderLabel: string;
  intakeLast60Min: number;
  intakeLast30Min: number;
}

/**
 * Suggests an initial daily drinking-water target (not a medical prescription).
 * Considers weight, age, sex, activity, climate, health conditions, and optional
 * healthcare-provider fluid limit.
 */
export function calculateRecommendedGoal(input: HydrationProfileInput): {
  recommendedMl: number;
  recommendedGlasses: number;
  note: string;
} {
  const weight = Math.min(180, Math.max(35, Number(input.weightKg) || 58));
  const age = Math.min(100, Math.max(10, Number(input.age) || 22));
  const providerLimit = Number(input.providerLimitMl);

  // Base drinking-water estimate (~32 ml/kg, adjusted modestly by sex & age)
  let baseMl = weight * 32;
  if (input.sex === 'male') baseMl += 250;
  else if (input.sex === 'female') baseMl -= 50;

  if (age >= 65) baseMl -= 150;

  if (input.activityLevel === 'moderate') baseMl += 250;
  else if (input.activityLevel === 'active') baseMl += 550;

  if (input.climate === 'warm') baseMl += 150;
  else if (input.climate === 'hot') baseMl += 350;

  if (input.healthCondition === 'pregnant') baseMl += 300;

  // Round to nearest 50 ml (between 1,400 and 3,800 ml)
  let recommendedMl = Math.round(baseMl / 50) * 50;
  recommendedMl = Math.min(3800, Math.max(1400, recommendedMl));

  let note = 'Estimated from your body metrics, activity, and local climate.';

  if (input.healthCondition === 'kidney' || input.healthCondition === 'heart') {
    note =
      'With kidney or heart conditions, follow your doctor’s prescribed fluid limit rather than a generic target.';
  }

  if (!Number.isNaN(providerLimit) && providerLimit > 0) {
    recommendedMl = Math.min(recommendedMl, providerLimit);
    note = `Capped at your healthcare-provider limit (${providerLimit.toLocaleString()} ml).`;
  }

  const recommendedGlasses = Math.max(1, Math.round(recommendedMl / 500));

  return {
    recommendedMl,
    recommendedGlasses,
    note,
  };
}

/**
 * Evaluates both daily hydration progress and short-window overconsumption risk.
 * Kidneys generally eliminate ~700–1,000 ml/hr under normal conditions; this
 * provides a non-diagnostic pacing alert without labeling medical conditions.
 */
export function evaluateHydrationStatus(params: {
  currentIntake: number;
  dailyGoal: number;
  records: { amountMl: number; timestamp?: number }[];
  climate: ClimateType;
  providerLimitMl?: string;
  now?: number;
}): HydrationEvaluation {
  const { currentIntake, dailyGoal, records, climate, providerLimitMl, now = Date.now() } = params;

  const oneHourAgo = now - 60 * 60 * 1000;
  const halfHourAgo = now - 30 * 60 * 1000;

  let intakeLast60Min = 0;
  let intakeLast30Min = 0;

  for (const r of records) {
    if (!r.timestamp) continue;
    if (r.timestamp >= oneHourAgo) intakeLast60Min += r.amountMl;
    if (r.timestamp >= halfHourAgo) intakeLast30Min += r.amountMl;
  }

  const limit = Number(providerLimitMl);
  const hasProviderLimit = !Number.isNaN(limit) && limit > 0;

  // 1. Unusually high intake or exceeded provider fluid limit
  if (
    (hasProviderLimit && currentIntake > limit) ||
    currentIntake >= dailyGoal * 1.6 ||
    intakeLast60Min >= 1100
  ) {
    return {
      state: 'very_high_intake',
      tone: 'warning',
      title: 'Pause & check your intake',
      message:
        hasProviderLimit && currentIntake > limit
          ? `You've exceeded your set fluid limit (${limit.toLocaleString()} ml). Pause drinking and follow your provider's guidance.`
          : "You've logged an unusually high amount of water. Please pause drinking and seek medical guidance if you feel unwell.",
      shouldRemind: false,
      recommendedIntervalMinutes: 0,
      nextReminderLabel: 'Paused',
      intakeLast60Min,
      intakeLast30Min,
    };
  }

  // 2. Rapid intake within a short window (pacing caution)
  if (intakeLast60Min >= 750 || intakeLast30Min >= 500) {
    return {
      state: 'rapid_intake',
      tone: 'caution',
      title: 'Overconsumption caution',
      message: `You've logged ${intakeLast60Min.toLocaleString()} ml in the last hour. Consider taking a break instead of drinking more water unnecessarily.`,
      shouldRemind: false,
      recommendedIntervalMinutes: 0,
      nextReminderLabel: 'Take a break',
      intakeLast60Min,
      intakeLast30Min,
    };
  }

  // 3. Daily goal exceeded
  if (currentIntake >= dailyGoal * 1.2) {
    return {
      state: 'goal_exceeded',
      tone: 'caution',
      title: 'Daily goal exceeded',
      message:
        "You've already passed today's target. There's no need to force extra water — just sip if you feel thirsty.",
      shouldRemind: false,
      recommendedIntervalMinutes: 0,
      nextReminderLabel: 'Paused today',
      intakeLast60Min,
      intakeLast30Min,
    };
  }

  // 4. Daily goal reached
  if (currentIntake >= dailyGoal) {
    return {
      state: 'goal_reached',
      tone: 'success',
      title: 'Daily goal reached',
      message:
        "You've reached your hydration goal! Listen to your body's thirst signals — reminders are paused for today.",
      shouldRemind: false,
      recommendedIntervalMinutes: 0,
      nextReminderLabel: 'Goal met',
      intakeLast60Min,
      intakeLast30Min,
    };
  }

  // 5. Below daily goal -> adaptive reminder interval
  // If user drank >= 300 ml in the last hour, space out the next reminder longer
  let intervalMinutes = climate === 'hot' ? 75 : 90;
  if (intakeLast60Min >= 300) {
    intervalMinutes = 120;
  } else if (currentIntake / Math.max(1, dailyGoal) >= 0.75) {
    intervalMinutes = 105;
  }

  const nextTime = new Date(now + intervalMinutes * 60 * 1000);
  const nextReminderLabel = nextTime.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

  return {
    state: 'below_goal',
    tone: 'info',
    title: 'On track',
    message:
      intakeLast60Min >= 300
        ? `Nice sip! Next reminder spaced out to ${intervalMinutes} min so you stay comfortable.`
        : `Smart reminder every ${intervalMinutes} min based on your pace and weather.`,
    shouldRemind: true,
    recommendedIntervalMinutes: intervalMinutes,
    nextReminderLabel,
    intakeLast60Min,
    intakeLast30Min,
  };
}
