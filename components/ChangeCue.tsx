import React from 'react';
import { Path } from 'react-native-svg';
import type { PointerChange } from '../targetPicker';
import { COLORS } from '../theme';
import { polar } from './VaultBody';

const SIZE = 6;
const GAP = 9; // degrees between two arrows

// Drawn inside the track next to the target, so it covers neither the target nor the mines.
// Arrows show where the pointer goes after this hit. Two bars mean it slows down.
export function ChangeCue({ change, direction, center, r, middle }: {
  change: NonNullable<PointerChange>; direction: number; center: number; r: number; middle: number;
}) {
  const heading = change === 'reverse' ? -direction : direction;
  const spots = change === 'slow' ? [-0.4, 0.4] : [-1, 0, 1];
  const shape = change === 'slow' ? `M0 ${-SIZE}V${SIZE}` : `M${-heading * 3} ${-SIZE}L${heading * 3} 0L${-heading * 3} ${SIZE}`;

  return (
    <>
      {[{ color: '#05060A', width: 7 }, { color: COLORS.gold, width: 3.5 }].map(({ color, width }) =>
        spots.map((spot) => {
          const angle = middle + spot * GAP;
          const [x, y] = polar(center, r, angle);
          return (
            <Path key={`${color}${spot}`} testID={`cue-${change}`} d={shape} transform={`translate(${x} ${y}) rotate(${angle})`}
              stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          );
        })
      )}
    </>
  );
}
