export const API_BASE_URL = 'https://lazuli-backend.vercel.app';
export const DEFAULT_DEVICE_ID = 'default-lazuli';

export interface BackendProfile {
  device_id: string;
  bottle_name: string;
  bottle_capacity: number;
  bottle_remaining: number;
  daily_goal_ml: number;
  glasses: number;
  height_cm: string;
  weight_kg: string;
  activity_level: string;
  health_condition: string;
  hydration_reminders: boolean;
}

export interface BackendDrinkRecord {
  id: string;
  device_id: string;
  amount_ml: number;
  temp_c: number;
  temp_label: string;
  created_at: string;
}

export interface BackendStateResponse {
  profile: BackendProfile;
  currentIntake: number;
  records: BackendDrinkRecord[];
}

export async function fetchHydrationState(
  deviceId = DEFAULT_DEVICE_ID,
): Promise<BackendStateResponse> {
  const res = await fetch(
    `${API_BASE_URL}/api/state?deviceId=${encodeURIComponent(deviceId)}`,
  );
  if (!res.ok) {
    throw new Error(`API error (${res.status})`);
  }
  return res.json();
}

export async function syncProfile(
  payload: Partial<{
    deviceId: string;
    bottleName: string;
    bottleCapacity: number;
    bottleRemaining: number;
    dailyGoalMl: number;
    glasses: number;
    heightCm: string;
    weightKg: string;
    activityLevel: string;
    healthCondition: string;
    hydrationReminders: boolean;
  }>,
): Promise<void> {
  await fetch(`${API_BASE_URL}/api/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: DEFAULT_DEVICE_ID, ...payload }),
  });
}

export async function postSip(payload: {
  amountMl: number;
  tempC: number;
  tempLabel: string;
  bottleRemaining?: number;
}): Promise<void> {
  await fetch(`${API_BASE_URL}/api/sips`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId: DEFAULT_DEVICE_ID, ...payload }),
  });
}

export async function deleteTodaySips(deviceId = DEFAULT_DEVICE_ID): Promise<void> {
  await fetch(`${API_BASE_URL}/api/sips?deviceId=${encodeURIComponent(deviceId)}`, {
    method: 'DELETE',
  });
}
