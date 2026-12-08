import React from 'react';
import Svg, { Circle, Rect } from 'react-native-svg';

export function WorriedOrb({ size = 22 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Circle cx={50} cy={50} r={44} fill="#171B22" />
      {/* Left worried eye */}
      <Rect
        x={41}
        y={28}
        width={11}
        height={22}
        rx={5.5}
        fill="#FFFFFF"
        transform="rotate(6 46 39)"
      />
      {/* Right worried eye */}
      <Rect
        x={60}
        y={31}
        width={10}
        height={21}
        rx={5}
        fill="#FFFFFF"
        transform="rotate(-18 65 41)"
      />
    </Svg>
  );
}
