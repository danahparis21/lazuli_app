import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
    Easing as REasing,
    SharedValue,
    useAnimatedStyle,
    useDerivedValue,
    useSharedValue,
    withRepeat,
    withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

import { TUMBLER_PARTS, aspectOf } from '@/constants/lazuliAssets';

/* ------------------------------------------------------------------ */
/* Layout helpers                                                      */
/* ------------------------------------------------------------------ */
export function layoutParts(width: number) {
    const items = TUMBLER_PARTS.map((def) => {
        const w = width * def.relW;
        const h = w * aspectOf(def.source, def.key);
        return { def, w, h, top: 0 };
    });

    let y = 0;
    const geo: Record<string, { top: number; h: number }> = {};
    items.forEach((it) => {
        if (it.def.anchor) return;
        const top = y - it.def.overlap * it.h;
        it.top = top;
        geo[it.def.key] = { top, h: it.h };
        y = top + it.h;
    });
    items.forEach((it) => {
        if (!it.def.anchor) return;
        const a = geo[it.def.anchor];
        it.top = a ? a.top + (a.h - it.h) / 2 : 0;
    });
    return { items, H: y };
}

/** Largest tumbler width that fits inside maxW x maxH (including the exploded gap). */
export function fitTumblerWidth(maxW: number, maxH: number, gap: number) {
    const { items, H } = layoutParts(1);
    const total = H + (items.length - 1) * gap;
    return Math.max(60, Math.min(maxW, maxH / total));
}

/* ------------------------------------------------------------------ */
/* One part                                                            */
/* ------------------------------------------------------------------ */
type PartProps = {
    index: number;
    count: number;
    gapPx: number;
    boxW: number;
    item: ReturnType<typeof layoutParts>['items'][number];
    progress: SharedValue<number>;
    time: SharedValue<number>;
    labels: boolean;
};

function PartView({ index, count, gapPx, boxW, item, progress, time, labels }: PartProps) {
    const { def, w, h, top } = item;
    const hidden = !!def.anchor;

    const q = useDerivedValue(() => {
        const start = ((count - 1 - index) / (count - 1)) * 0.4; // assemble bottom -> top
        const x = Math.min(1, Math.max(0, (progress.value - start) / 0.6));
        return x * x * (3 - 2 * x);
    });

    const imgStyle = useAnimatedStyle(() => {
        const ty = (1 - q.value) * index * gapPx + q.value * ((count - 1) * gapPx) / 2;
        const sway = Math.sin(time.value + index * 0.9) * (1 - q.value) * 5;
        const rot = Math.sin(time.value + index) * (1 - q.value) * 1.2;
        return {
            opacity: hidden ? 1 - q.value : 1,
            transform: [{ translateY: ty }, { translateX: sway }, { rotate: `${rot}deg` }],
        };
    });

    const labelStyle = useAnimatedStyle(() => {
        const ty = (1 - q.value) * index * gapPx + q.value * ((count - 1) * gapPx) / 2;
        return { opacity: Math.max(0, 1 - q.value * 1.6), transform: [{ translateY: ty }] };
    });

    return (
        <>
            <Animated.Image
                source={def.source}
                resizeMode="contain"
                style={[{ position: 'absolute', left: (boxW - w) / 2, top, width: w, height: h }, imgStyle]}
            />
            {labels && def.label ? (
                <Animated.View
                    pointerEvents="none"
                    style={[
                        styles.label,
                        { left: boxW / 2 + w / 2 + 6, top: top + h / 2 - 9 },
                        labelStyle,
                    ]}>
                    <View style={styles.labelLine} />
                    <Text style={styles.labelText}>{def.label}</Text>
                </Animated.View>
            ) : null}
        </>
    );
}

/* ------------------------------------------------------------------ */
/* Whole tumbler                                                       */
/* ------------------------------------------------------------------ */
type Props = {
    width: number;
    /** exploded gap between parts, as a fraction of the tumbler width */
    gap?: number;
    /** 0 = exploded, 1 = assembled */
    progress: SharedValue<number>;
    labels?: boolean;
};

export function TumblerParts({ width, gap = 0.1, progress, labels = false }: Props) {
    const { items, H } = useMemo(() => layoutParts(width), [width]);
    const n = items.length;
    const gapPx = width * gap;
    const height = H + (n - 1) * gapPx;

    const time = useSharedValue(0);
    useEffect(() => {
        time.value = withRepeat(
            withTiming(Math.PI * 2, { duration: 7000, easing: REasing.linear }),
            -1,
            false,
        );
    }, [time]);

    // hidden internals first so they sit behind the visible shell
    const ordered = useMemo(
        () =>
            items
                .map((item, index) => ({ item, index }))
                .sort((a, b) => Number(!!b.item.def.anchor) - Number(!!a.item.def.anchor)),
        [items],
    );

    return (
        <View style={{ width, height }}>
            {/* soft ground glow */}
            <Svg
                pointerEvents="none"
                width={width * 1.5}
                height={34}
                style={{ position: 'absolute', left: -width * 0.25, bottom: -14 }}>
                <Defs>
                    <RadialGradient id="ground" cx="50%" cy="50%" r="50%">
                        <Stop offset="0%" stopColor="#3F6FE0" stopOpacity={0.3} />
                        <Stop offset="100%" stopColor="#3F6FE0" stopOpacity={0} />
                    </RadialGradient>
                </Defs>
                <Ellipse cx={width * 0.75} cy={17} rx={width * 0.7} ry={13} fill="url(#ground)" />
            </Svg>

            {ordered.map(({ item, index }) => (
                <PartView
                    key={item.def.key}
                    index={index}
                    count={n}
                    gapPx={gapPx}
                    boxW={width}
                    item={item}
                    progress={progress}
                    time={time}
                    labels={labels}
                />
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    label: {
        position: 'absolute',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        height: 18,
    },
    labelLine: {
        width: 16,
        height: 1,
        backgroundColor: 'rgba(31,79,208,0.45)',
    },
    labelText: {
        fontSize: 11,
        fontWeight: '600',
        color: '#1F4FD0',
        letterSpacing: 0.3,
    },
});