import {
    Blur,
    Canvas,
    Circle,
    Group,
    LinearGradient as SkLinearGradient,
    Oval,
    Path,
    Shadow,
    Skia,
    Text as SkText,
    matchFont,
    rect,
    useClock,
    vec,
} from '@shopify/react-native-skia';
import React, { useMemo } from 'react';
import { Platform } from 'react-native';
import { SharedValue, useDerivedValue } from 'react-native-reanimated';

// Water colours: softer + see-through. Pale near the surface, deeper below.
const WATER_FRONT = [
    'rgba(168,216,236,0.80)',
    'rgba(79,154,208,0.82)',
    'rgba(38,92,160,0.88)',
];
const WATER_BACK = [
    'rgba(190,226,242,0.55)',
    'rgba(110,172,218,0.55)',
    'rgba(60,112,175,0.6)',
];

/* ------------------------------------------------------------------ */
/* Water-drop geometry (drawn in a 200 x 240 box, scaled to fit)       */
/* ------------------------------------------------------------------ */
const DROP = Skia.Path.MakeFromSVGString(
    'M100 8 C100 8 22 98 22 150 A78 78 0 0 0 178 150 C178 98 100 8 100 8 Z',
)!;
const STREAK = Skia.Path.MakeFromSVGString('M56 128 C50 104 62 76 80 52')!;
const STREAK_R = Skia.Path.MakeFromSVGString('M160 162 C160 180 152 198 136 208')!;

const BOTTOM_Y = 232;
const LEVEL_RANGE = 224;
export const PAD = 26;

function fmt(n: number) {
    'worklet';
    const s = String(Math.round(n));
    let out = '';
    for (let i = 0; i < s.length; i++) {
        if (i > 0 && (s.length - i) % 3 === 0) out += ',';
        out += s[i];
    }
    return out;
}

/* ------------------------------------------------------------------ */
/* Water drop (Skia)                                                   */
/* ------------------------------------------------------------------ */
type DropProps = {
    k: number;
    goal: number;
    level: SharedValue<number>;
    tilt: SharedValue<number>;
    kick: SharedValue<number>;
    surge: SharedValue<number>;
    drink: SharedValue<number>;
    count: SharedValue<number>;
};

export function WaterDrop({ k, goal, level, tilt, kick, surge, drink, count }: DropProps) {
    const clock = useClock();

    const bigFont = useMemo(
        () =>
            matchFont({
                fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
                fontSize: 46,
                fontWeight: '700',
            }),
        [],
    );
    const midFont = useMemo(
        () =>
            matchFont({
                fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
                fontSize: 17,
                fontWeight: '600',
            }),
        [],
    );
    const smallFont = useMemo(
        () =>
            matchFont({
                fontFamily: Platform.select({ ios: 'Helvetica Neue', default: 'sans-serif' }) as string,
                fontSize: 11.5,
                fontWeight: '500',
            }),
        [],
    );

    const goalText = `of ${goal.toLocaleString()} ml`;
    const mlX = 100 - midFont.measureText('ml').width / 2;
    const goalX = 100 - smallFont.measureText(goalText).width / 2;

    // Surface height + moving text
    const surfaceY = useDerivedValue(() => BOTTOM_Y - level.value * LEVEL_RANGE);
    const countText = useDerivedValue(() => fmt(count.value));
    const numX = useDerivedValue(() => {
        const s = fmt(count.value);
        let w = 0;
        for (let i = 0; i < s.length; i++) w += s[i] === ',' ? 0.28 * 46 : 0.56 * 46;
        return 100 - w / 2;
    });

    // Animated water surfaces (follow phone tilt + a gentle idle sway)
    const frontPath = useDerivedValue(() => {
        const p = Skia.PathBuilder.Make();
        const t = clock.value / 1000;
        const slope = tilt.value + kick.value + Math.sin(t * 0.8) * 0.035;
        const amp = 2.4 + surge.value;
        const base = BOTTOM_Y - level.value * LEVEL_RANGE;
        for (let x = -4; x <= 204; x += 4) {
            const y =
                base -
                (x - 100) * slope +
                amp * Math.sin(x * 0.06 + t * 1.9) +
                amp * 0.45 * Math.sin(x * 0.13 - t * 1.3);
            if (x === -4) p.moveTo(x, y);
            else p.lineTo(x, y);
        }
        p.lineTo(204, 280);
        p.lineTo(-4, 280);
        p.close();
        return p.build();
    });

    const backPath = useDerivedValue(() => {
        const p = Skia.PathBuilder.Make();
        const t = clock.value / 1000;
        const slope = tilt.value * 0.9 + kick.value * 1.2 + Math.sin(t * 0.8 + 0.6) * 0.035;
        const amp = 3 + surge.value * 1.3;
        const base = BOTTOM_Y - level.value * LEVEL_RANGE - 4;
        for (let x = -4; x <= 204; x += 4) {
            const y =
                base -
                (x - 100) * slope +
                amp * Math.sin(x * 0.045 - t * 1.4 + 2) +
                amp * 0.5 * Math.sin(x * 0.1 + t * 1.1);
            if (x === -4) p.moveTo(x, y);
            else p.lineTo(x, y);
        }
        p.lineTo(204, 280);
        p.lineTo(-4, 280);
        p.close();
        return p.build();
    });

    const gStart = useDerivedValue(() => vec(100, surfaceY.value - 4));
    const gEnd = useDerivedValue(() => vec(100, surfaceY.value + 150));

    // Drifting light + shade blobs (the soft, blurry movement from the references)
    const lens = useDerivedValue(() => {
        const t = clock.value / 1000;
        const cx = 100 + 34 * Math.sin(t * 0.45);
        const cy = surfaceY.value + 28 + 5 * Math.sin(t * 0.9);
        const w = 66 + 12 * Math.sin(t * 0.7);
        const h = 12 + 3 * Math.sin(t * 1.1);
        return rect(cx - w / 2, cy - h / 2, w, h);
    });
    const shade = useDerivedValue(() => {
        const t = clock.value / 1000;
        const cx = 100 + 40 * Math.sin(t * 0.3 + 2);
        const cy = surfaceY.value + 95 + 8 * Math.sin(t * 0.6);
        return rect(cx - 60, cy - 32, 120, 64);
    });
    const glow = useDerivedValue(() => {
        const t = clock.value / 1000;
        const cx = 100 - 38 * Math.sin(t * 0.35 + 1);
        const cy = surfaceY.value + 60 + 6 * Math.sin(t * 0.5);
        return rect(cx - 45, cy - 22, 90, 44);
    });

    // Drinking effect: a droplet falls in, then a ripple spreads on the surface
    const dropletY = useDerivedValue(() =>
        drink.value < 0.3 ? 14 + (drink.value / 0.3) * (surfaceY.value - 14) : -80,
    );
    const rippleRect = useDerivedValue(() => {
        const r = Math.min(1, Math.max(0, (drink.value - 0.28) / 0.72));
        const w = 14 + r * 140;
        const h = 3 + r * 24;
        return rect(100 - w / 2, surfaceY.value - h / 2, w, h);
    });
    const rippleOpacity = useDerivedValue(() => {
        const d = drink.value;
        if (d <= 0.28 || d >= 1) return 0;
        const r = (d - 0.28) / 0.72;
        return (1 - r) * 0.9;
    });

    const numberLayer = (main: string, sub: string, glass: boolean) => {
        const shadow = glass ? <Shadow dx={0} dy={2} blur={3} color="rgba(10,40,100,0.35)" /> : null;
        return (
            <>
                <SkText x={numX} y={146} text={countText} font={bigFont} color={main}>
                    {shadow}
                </SkText>
                <SkText x={mlX} y={168} text="ml" font={midFont} color={sub} />
                <SkText x={goalX} y={190} text={goalText} font={smallFont} color={sub} />
            </>
        );
    };

    return (
        <Canvas style={{ width: 200 * k + PAD * 2, height: 240 * k + PAD * 2 }}>
            <Group transform={[{ translateX: PAD }, { translateY: PAD }, { scale: k }]}>
                {/* Ground reflection */}
                <Oval rect={rect(46, 230, 108, 14)} color="rgba(50,90,150,0.28)">
                    <Blur blur={5} />
                </Oval>

                {/* Glass body */}
                <Path path={DROP}>
                    <SkLinearGradient
                        start={vec(40, 10)}
                        end={vec(170, 232)}
                        colors={['rgba(255,255,255,0.95)', 'rgba(222,231,240,0.88)']}
                    />
                    <Shadow dx={0} dy={12} blur={14} color="rgba(45,95,160,0.28)" />
                </Path>

                <Group clip={DROP}>
                    {/* Number above the water */}
                    {numberLayer('#1A2433', '#6A7280', false)}

                    {/* Back water layer */}
                    <Path path={backPath}>
                        <SkLinearGradient start={gStart} end={gEnd} colors={WATER_BACK} />
                    </Path>

                    {/* Front water layer */}
                    <Path path={frontPath}>
                        <SkLinearGradient start={gStart} end={gEnd} colors={WATER_FRONT} />
                        <Blur blur={0.7} />
                    </Path>

                    {/* Soft drifting light and shade inside the water */}
                    <Group clip={frontPath}>
                        <Oval rect={shade} color="rgba(20,50,120,0.30)">
                            <Blur blur={16} />
                        </Oval>
                        <Oval rect={glow} color="rgba(170,222,245,0.38)">
                            <Blur blur={14} />
                        </Oval>
                        <Oval rect={lens} color="rgba(238,250,255,0.7)">
                            <Blur blur={5} />
                        </Oval>

                        {/* Number inside the water: white, glassy */}
                        {numberLayer('#FFFFFF', 'rgba(255,255,255,0.85)', true)}

                        {/* Drinking ripple */}
                        <Oval rect={rippleRect} style="stroke" strokeWidth={1.6} color="#FFFFFF" opacity={rippleOpacity} />
                    </Group>

                    {/* Falling droplet */}
                    <Circle cx={100} cy={dropletY} r={4.2} color="rgba(225,244,255,0.95)" />

                    {/* Glass sheen + edge shading */}
                    <Path path={DROP}>
                        <SkLinearGradient
                            start={vec(30, 20)}
                            end={vec(150, 160)}
                            colors={['rgba(255,255,255,0.55)', 'rgba(255,255,255,0.08)', 'rgba(255,255,255,0)']}
                            positions={[0, 0.45, 0.7]}
                        />
                    </Path>
                    <Path path={DROP}>
                        <SkLinearGradient
                            start={vec(100, 120)}
                            end={vec(100, 236)}
                            colors={['rgba(20,50,110,0)', 'rgba(20,50,110,0.16)']}
                        />
                    </Path>
                </Group>

                {/* Rim + reflections */}
                <Path path={DROP} style="stroke" strokeWidth={2.4} color="rgba(255,255,255,0.95)" />
                <Path path={STREAK} style="stroke" strokeWidth={5} strokeCap="round" color="rgba(255,255,255,0.85)" />
                <Path path={STREAK_R} style="stroke" strokeWidth={3} strokeCap="round" color="rgba(255,255,255,0.4)" />
                <Circle cx={86} cy={41} r={3} color="rgba(255,255,255,0.8)" />
            </Group>
        </Canvas>
    );
}