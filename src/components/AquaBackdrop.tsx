import { Blur, Canvas, Circle, LinearGradient, Rect, useClock, vec } from '@shopify/react-native-skia';
import React from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Circle as SvgCircle, Defs, Pattern, Rect as SvgRect } from 'react-native-svg';
import { useDerivedValue } from 'react-native-reanimated';

/**
 * Soft, slowly drifting blue light on an ice-white base
 * (the blurred-gradient look from your references + the Orbyte website).
 */
export function AquaBackdrop({ dots = true }: { dots?: boolean }) {
    const { width, height } = useWindowDimensions();
    const clock = useClock();

    const x1 = useDerivedValue(() => width * (0.86 + 0.08 * Math.sin(clock.value / 3200)));
    const y1 = useDerivedValue(() => height * (0.1 + 0.04 * Math.sin(clock.value / 2600)));
    const x2 = useDerivedValue(() => width * (0.1 + 0.1 * Math.sin(clock.value / 3800 + 1)));
    const y2 = useDerivedValue(() => height * (0.96 + 0.03 * Math.sin(clock.value / 3000)));
    const x3 = useDerivedValue(() => width * (0.3 + 0.18 * Math.sin(clock.value / 4500 + 2)));
    const y3 = useDerivedValue(() => height * (0.5 + 0.06 * Math.sin(clock.value / 3500)));

    return (
        <>
            <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
                <Rect x={0} y={0} width={width} height={height}>
                    <LinearGradient
                        start={vec(0, 0)}
                        end={vec(0, height)}
                        colors={['#F7FBFE', '#E6F2FB', '#D3E8F6']}
                    />
                </Rect>
                <Circle cx={x1} cy={y1} r={width * 0.55} color="rgba(120,180,228,0.55)">
                    <Blur blur={70} />
                </Circle>
                <Circle cx={x3} cy={y3} r={width * 0.42} color="rgba(196,232,248,0.85)">
                    <Blur blur={60} />
                </Circle>
                <Circle cx={x2} cy={y2} r={width * 0.55} color="rgba(63,111,224,0.32)">
                    <Blur blur={80} />
                </Circle>
            </Canvas>
            {dots && (
                <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
                    <Defs>
                        <Pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
                            <SvgCircle cx="2" cy="2" r="1.1" fill="rgba(31,79,208,0.16)" />
                        </Pattern>
                    </Defs>
                    <SvgRect width="100%" height="100%" fill="url(#dots)" opacity={0.55} />
                </Svg>
            )}
        </>
    );
}