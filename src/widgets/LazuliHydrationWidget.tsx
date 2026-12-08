import { HStack, Image, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import { font, foregroundStyle, padding } from '@expo/ui/swift-ui/modifiers';
import { requireOptionalNativeModule } from 'expo-modules-core';
import type { Widget, WidgetEnvironment } from 'expo-widgets';
import { Platform } from 'react-native';

export interface LazuliWidgetProps {
  bottleName: string;
  currentIntake: number;
  dailyGoal: number;
  bottleRemaining: number;
  bottleCapacity: number;
}

const DEFAULT_PROPS: LazuliWidgetProps = {
  bottleName: 'My Lazuli',
  currentIntake: 1200,
  dailyGoal: 2400,
  bottleRemaining: 350,
  bottleCapacity: 500,
};

function LazuliWidgetLayout(props: LazuliWidgetProps, _env: WidgetEnvironment) {
  'widget';

  const goal = Math.max(1, props.dailyGoal || 2400);
  const intake = props.currentIntake || 0;
  const pct = Math.min(100, Math.round((intake / goal) * 100));
  const progress = Math.min(1, intake / goal);
  const remaining = Math.max(0, goal - intake);

  return (
    <VStack alignment="leading" spacing={8} modifiers={[padding({ all: 12 })]}>
      <HStack spacing={6}>
        <Image systemName="drop.fill" color="#1E6FE0" size={16} />
        <Text modifiers={[font({ size: 13, weight: 'bold' }), foregroundStyle('#0B2A5B')]}>
          {props.bottleName || 'My Lazuli'}
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 12, weight: 'bold' }), foregroundStyle('#1E6FE0')]}>
          {`${pct}%`}
        </Text>
      </HStack>

      <Text modifiers={[font({ size: 22, weight: 'bold' }), foregroundStyle('#0B2A5B')]}>
        {`${intake} ml`}
      </Text>

      <ProgressView value={progress} />

      <HStack>
        <Text modifiers={[font({ size: 11 }), foregroundStyle('#2F4F80')]}>
          {remaining > 0 ? `${remaining} ml to go` : 'Goal reached!'}
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 11 }), foregroundStyle('#2F4F80')]}>
          {`${props.bottleRemaining}/${props.bottleCapacity} ml`}
        </Text>
      </HStack>
    </VStack>
  );
}

let widgetInstance: Widget<LazuliWidgetProps> | null = null;

function getWidget(): Widget<LazuliWidgetProps> | null {
  if (Platform.OS !== 'ios') return null;
  if (!requireOptionalNativeModule('ExpoWidgets')) return null;
  if (widgetInstance) return widgetInstance;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createWidget } = require('expo-widgets') as typeof import('expo-widgets');
    widgetInstance = createWidget('LazuliHydrationWidget', LazuliWidgetLayout, DEFAULT_PROPS);
    return widgetInstance;
  } catch {
    return null;
  }
}

// Initialize immediately in native builds so WidgetKit receives the layout on launch
getWidget();

export function updateLazuliHomeWidget(props: LazuliWidgetProps): void {
  try {
    const widget = getWidget();
    widget?.updateSnapshot(props);
    widget?.reload();
  } catch {
    // Ignore when native widget module is not present (e.g. Expo Go)
  }
}
