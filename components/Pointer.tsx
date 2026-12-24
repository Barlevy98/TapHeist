import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { Skin } from '../gamedata';
import { luminance, mixColors } from '../theme';
import { arcPath, polar } from './VaultBody';

// A pointer is drawn upright. The tip is at 0,0 and the middle of the vault at 0,140.
// The hub covers everything below y = 90 (y = 60 in a boss fight), so the details sit above that.
const LENGTH = 140;

type PointerSkin = Pick<Skin, 'id' | 'color' | 'accent' | 'trail'>;
type Paint = 'main' | 'accent' | 'dark';
interface Part { d: string; fill?: Paint; stroke?: Paint; width?: number }
interface Art { body: string; parts?: Part[] }

const line = (points: number[][]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
// Mirrors the right half of a shape, given from the tip down.
const mirror = (...half: number[][]) => `${line([...half, ...half.map(([x, y]) => [-x, y]).reverse()])}Z`;
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;
const oval = (y: number, rx: number, ry = rx, tilt = 0) => {
  const a = (tilt * Math.PI) / 180;
  const dx = +(rx * Math.cos(a)).toFixed(2);
  const dy = +(rx * Math.sin(a)).toFixed(2);
  return `M${-dx} ${y - dy}A${rx} ${ry} ${tilt} 1 1 ${dx} ${y + dy}A${rx} ${ry} ${tilt} 1 1 ${-dx} ${y - dy}Z`;
};
const needle = (w: number, from = 0) => mirror([0, from], [w, from + 10], [w, LENGTH]);
const chevron = (y: number) => `M0 ${y}L10 ${y + 11}V${y + 18}L0 ${y + 7}L-10 ${y + 18}V${y + 11}Z`;
const rays = (y: number, from: number, to: number, count: number) =>
  Array.from({ length: count }, (_, i) => {
    const [x1, y1] = polar(0, from, (i * 360) / count);
    const [x2, y2] = polar(0, to, (i * 360) / count);
    return `M${x1.toFixed(1)} ${(y1 + y).toFixed(1)}L${x2.toFixed(1)} ${(y2 + y).toFixed(1)}`;
  }).join('');

const ART: Record<string, Art> = {
  white: { body: mirror([2.5, 0], [2.5, LENGTH]) },
  pink: { body: mirror([2, 0], [4.5, 3], [4.5, LENGTH]), parts: [{ d: 'M0 6V140', stroke: 'accent', width: 3 }] },
  cyan: { body: mirror([0, 0], [10, 17], [2.5, 14], [2.5, LENGTH]), parts: [{ d: `${box(-7, 34, 14, 3)}${box(-7, 42, 14, 3)}`, fill: 'main' }] },
  gold: { body: mirror([0, 0], [9, 60], [4, 72], [4, LENGTH]), parts: [{ d: 'M0 0L9 60L0 66Z', fill: 'accent' }] },
  phantom: { body: 'M0 0L8 14V140H3.5V18L0 12L-3.5 18V140H-8V14Z' },
  plasma: { body: 'M1 0L-9 38L-2 36L-8 70L1 68L-4 140H4L11 58L3 60L9 28L2 30Z', parts: [{ d: 'M1 6L-4 34L3 33L-2 66L5 63', stroke: 'accent', width: 2 }] },
  emerald: {
    body: mirror([0, 0], [7, 16], [6, 52], [17, 50], [17, 58], [4, 62], [4, LENGTH]),
    parts: [{ d: 'M0 0L7 16L6 52H0Z', fill: 'accent' }, { d: oval(56, 4), fill: 'accent' }],
  },
  titan_white: { body: mirror([0, 0], [9, 12], [9, LENGTH]), parts: [{ d: `${box(-9, 28, 18, 4)}${box(-9, 40, 18, 4)}${box(-9, 52, 18, 4)}`, fill: 'accent' }] },
  void: { body: `${needle(2.5)}${oval(42, 14)}`, parts: [{ d: oval(42, 9), fill: 'dark' }, { d: oval(42, 20, 5, -18), stroke: 'accent', width: 2 }] },
  obsidian: { body: 'M0 0L10 26L6 54L12 80L5 140H-5L-9 66L-4 42L-8 20Z', parts: [{ d: 'M0 0L10 26L6 54L0 40ZM0 40L-9 66L2 96Z', fill: 'accent' }] },
  glitch: {
    body: `${box(-2.5, 0, 5, 18)}${box(1, 18, 9, 12)}${box(-10, 30, 11, 10)}${box(-2, 40, 6, 16)}${box(2, 56, 9, 9)}${box(-3, 65, 6, 75)}`,
    parts: [{ d: `${box(-9, 20, 7, 4)}${box(4, 33, 9, 4)}${box(-12, 47, 7, 4)}${box(-9, 60, 8, 3)}`, fill: 'accent' }],
  },
  hacker_king: {
    body: `${needle(2.5)}M-15 26L-7 38L0 22L7 38L15 26L12 54H-12Z`,
    parts: [{ d: box(-12, 48, 24, 6), fill: 'accent' }, { d: `${oval(22, 3)}`, fill: 'accent' }],
  },
  cyber_demon: {
    body: `${needle(3)}M3 54Q21 48 17 14Q12 34 3 38ZM-3 54Q-21 48 -17 14Q-12 34 -3 38Z`,
    parts: [{ d: 'M-9 60L-2 66M9 60L2 66', stroke: 'main', width: 3 }, { d: 'M0 14V140', stroke: 'accent', width: 2 }],
  },
  neon_voltage: {
    body: mirror([0, 0], [2.5, 8], [2.5, LENGTH]),
    parts: [{ d: 'M0 10L11 22L-11 38L11 54L-11 70L0 84', stroke: 'main', width: 3 }, { d: 'M0 10L-11 22L11 38L-11 54L11 70L0 84', stroke: 'accent', width: 3 }],
  },
  synthwave: {
    body: `${chevron(0)}${chevron(28)}${chevron(56)}${box(-1.5, 60, 3, 80)}`,
    parts: [{ d: `${chevron(14)}${chevron(42)}${chevron(70)}`, fill: 'accent' }],
  },
  toxic_spill: {
    body: `${needle(3)}${oval(26, 7)}${oval(44, 12)}${oval(66, 8)}`,
    parts: [{ d: `${oval(44, 6)}${oval(26, 3)}${oval(66, 4)}`, fill: 'accent' }],
  },
  blood_orange: {
    body: `${needle(2.5)}${oval(42, 17)}`,
    parts: [{ d: oval(42, 13), fill: 'accent' }, { d: rays(42, 0, 13, 8), stroke: 'main', width: 2 }],
  },
  ruby: {
    body: mirror([0, 0], [13, 22], [13, 42], [3, 60], [3, LENGTH]),
    parts: [{ d: 'M0 0L13 22L5 28ZM-13 22L-5 28L-4 44L-13 42Z', fill: 'accent' }, { d: 'M0 0L-5 28H5ZM-5 28L-4 44H4L5 28M-4 44L-3 60M4 44L3 60', stroke: 'dark', width: 1 }],
  },
  matrix: {
    body: `${box(-2, 0, 4, 12)}${box(-2, 15, 4, 8)}${box(-2, 26, 4, 14)}${box(-2, 43, 4, 6)}${box(-2, 52, 4, 88)}`,
    parts: [
      { d: `${box(-11, 18, 4, 6)}${box(-11, 27, 4, 12)}${box(-11, 42, 4, 8)}${box(-11, 53, 4, 14)}${box(7, 24, 4, 12)}${box(7, 39, 4, 5)}${box(7, 47, 4, 14)}`, fill: 'main' },
      { d: `${box(-2, 0, 4, 5)}${box(-11, 12, 4, 5)}${box(7, 18, 4, 5)}`, fill: 'accent' },
    ],
  },
  onyx: { body: mirror([0, 0], [4, 24], [15, 14], [5, 42], [17, 34], [5, 60], [17, 54], [4, 78], [4, LENGTH]) },
  binary_code: {
    body: `${mirror([0, 0], [8, 13])}${box(-2.5, 36, 5, 15)}${box(-2.5, 74, 5, 66)}`,
    parts: [{ d: `${oval(25, 6, 8)}${oval(62, 6, 8)}`, stroke: 'main', width: 4 }, { d: 'M-6 40L0 36M-7 51H7', stroke: 'main', width: 3 }],
  },
  quantum: {
    body: `${needle(2.5)}${oval(42, 6)}`,
    parts: [{ d: `${oval(42, 20, 7, 30)}${oval(42, 20, 7, -30)}`, stroke: 'accent', width: 2 }, { d: oval(42, 3), fill: 'accent' }],
  },
  hash_chain: {
    body: mirror([0, 0], [8, 14], [3, 14], [3, 20]),
    parts: [{ d: `${oval(29, 8, 11)}${oval(65, 8, 11)}`, stroke: 'main', width: 4 }, { d: `${box(-2, 36, 4, 22)}${box(-2, 72, 4, 68)}`, fill: 'accent' }],
  },
  reaper: { body: `${needle(2.5)}M-6 16Q18 6 25 46Q14 28 -6 30Z`, parts: [{ d: 'M-3 28Q15 26 25 46', stroke: 'accent', width: 2 }, { d: box(-5, 44, 10, 4), fill: 'accent' }] },
  dragon_spike: {
    body: mirror([0, 0], [7, 22], [15, 24], [11, 40], [20, 46], [13, 60], [18, 70], [6, 84], [5, LENGTH]),
    parts: [{ d: mirror([0, 10], [5, 40], [7, 62], [0, 78]), fill: 'accent' }, { d: 'M-4 32L0 38L4 32M-6 46L0 52L6 46M-6 60L0 66L6 60', stroke: 'main', width: 2 }],
  },
  divine: {
    body: `${needle(3)}M3 58Q20 56 27 12Q8 26 3 40ZM-3 58Q-20 56 -27 12Q-8 26 -3 40Z`,
    parts: [{ d: 'M4 54Q16 46 22 24M4 48Q12 40 17 28M-4 54Q-16 46 -22 24M-4 48Q-12 40 -17 28', stroke: 'accent', width: 1.5 }, { d: oval(68, 13, 4), stroke: 'accent', width: 3 }],
  },
  astral_forged: {
    body: `${mirror([0, 0], [5, 32], [24, 38], [5, 44], [3, 84], [3, LENGTH])}`,
    parts: [{ d: mirror([0, 26], [2.5, 35.5], [12, 38], [2.5, 40.5], [0, 54]), fill: 'accent' }, { d: 'M15 14v8M11 18h8M-15 54v8M-19 58h8', stroke: 'accent', width: 2 }],
  },
  omega_core: {
    body: `${needle(2.5)}`,
    parts: [{ d: 'M-20 64H-8V58Q-18 50 -17 38A17 17 0 0 1 17 38Q18 50 8 58V64H20', stroke: 'main', width: 5 }, { d: oval(40, 7), fill: 'accent' }],
  },
  god_mode: {
    body: `${needle(3)}${oval(42, 13)}`,
    parts: [{ d: rays(42, 17, 26, 12), stroke: 'accent', width: 3 }, { d: oval(42, 9), fill: 'accent' }, { d: 'M0 35L6 46H-6Z', fill: 'main' }],
  },
  trophy_mainframe: {
    body: `${needle(2.5)}M-22 42Q0 18 22 42Q0 66 -22 42Z`,
    parts: [{ d: oval(42, 9), fill: 'accent' }, { d: oval(42, 2.5, 8), fill: 'dark' }],
  },
  trophy_quantum: {
    body: needle(2.5),
    parts: [{ d: 'M-12 24Q0 12 12 24M-22 58Q0 34 22 58', stroke: 'main', width: 4 }, { d: 'M-17 41Q0 23 17 41', stroke: 'accent', width: 4 }],
  },
  trophy_overlord: {
    body: mirror([0, 0], [5, 26], [18, 16], [15, 40], [9, 66], [0, 74]),
    parts: [{ d: 'M-12 34L-3 40L-9 43ZM12 34L3 40L9 43Z', fill: 'accent' }, { d: 'M-6 53L-3 61L0 54L3 61L6 53', stroke: 'accent', width: 2 }, { d: 'M0 74V140', stroke: 'main', width: 4 }],
  },
};

// The shapes only, for use inside another drawing.
export function PointerArt({ skin }: { skin: PointerSkin }) {
  const { body, parts = [] } = ART[skin.id] ?? ART.white;
  const paint: Record<Paint, string> = { main: skin.color, accent: skin.accent, dark: '#05060A' };
  const isDark = luminance(skin.color) < 0.05;
  const light = isDark ? skin.accent : skin.color;
  return (
    <G strokeLinejoin="round" strokeLinecap="round">
      <Path d={body} fill={light} fillOpacity={0.12} stroke={light} strokeOpacity={0.2} strokeWidth={11} />
      {/* A dark edge keeps bright pointers clear on a bright target. Dark pointers get a light one. */}
      <Path d={body} fill={skin.color} stroke={isDark ? '#E9EDF2' : '#05060A'} strokeWidth={isDark ? 2 : 1.6} />
      {parts.map(({ d, fill, stroke, width }, i) => (
        <Path key={i} d={d} fill={fill ? paint[fill] : 'none'} stroke={stroke ? paint[stroke] : 'none'} strokeWidth={width} />
      ))}
    </G>
  );
}

const STEPS = 10;
const STEP_DEGREES = 4;

function Trail({ skin, center, radius, width, direction }: { skin: PointerSkin; center: number; radius: number; width: number; direction: number }) {
  const color = luminance(skin.color) < 0.05 ? skin.accent : skin.color;
  return (
    <>
      {Array.from({ length: STEPS }, (_, i) => {
        const near = -direction * i * STEP_DEGREES;
        const far = near - direction * STEP_DEGREES;
        const from = Math.min(near, far);
        const to = Math.max(near, far);
        const left = 1 - i / STEPS;
        if (skin.trail === 'dashes' && i % 2) return null;
        if (skin.trail === 'dots') {
          const [x, y] = polar(center, radius + (i % 2 ? 4 : -4), far);
          return <Circle key={i} cx={x} cy={y} r={1 + 4 * left} fill={i % 2 ? skin.accent : color} fillOpacity={0.75 * left} />;
        }
        if (skin.trail === 'twin') {
          return [-1, 1].map((side) => (
            <Path key={`${i}${side}`} d={arcPath(center, radius + side * width * 0.3, from, to)} stroke={color} strokeOpacity={0.7 * left} strokeWidth={width * 0.2} fill="none" />
          ));
        }
        const isFade = skin.trail === 'fade';
        return (
          <Path
            key={i}
            d={arcPath(center, radius, from, to)}
            stroke={isFade ? mixColors(color, skin.accent, i / STEPS) : color}
            strokeOpacity={(isFade ? 0.6 : 0.36) * left}
            strokeWidth={isFade ? width * (0.35 + 0.65 * left) : width}
            fill="none"
          />
        );
      })}
    </>
  );
}

// The pointer on a vault of this size, pointing up. The game and the shop both use it.
export const Pointer = React.memo(function Pointer({ skin, size, trackRadius, trackWidth, direction = 1, hasTrail = true }: {
  skin: PointerSkin; size: number; trackRadius: number; trackWidth: number; direction?: number; hasTrail?: boolean;
}) {
  const scale = size / 2 / LENGTH;
  return (
    <View style={[styles.layer, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        {hasTrail && <Trail skin={skin} center={size / 2} radius={trackRadius} width={trackWidth - 9} direction={direction} />}
        <G transform={`translate(${size / 2}, 0) scale(${scale})`}><PointerArt skin={skin} /></G>
      </Svg>
    </View>
  );
});

// A close-up of the pointer on a piece of the dial, for the shop.
export const PointerThumb = React.memo(function PointerThumb({ skin }: { skin: PointerSkin }) {
  return (
    <Svg width="100%" height="100%" viewBox="-46 -10 92 92">
      <Path d={arcPath(0, 126, -50, 50)} transform={`translate(0, ${LENGTH})`} stroke="#050608" strokeWidth={25} fill="none" />
      <Path d={arcPath(0, 140, -50, 50)} transform={`translate(0, ${LENGTH})`} stroke="#59616C" strokeWidth={3} fill="none" />
      <Path d={arcPath(0, 112, -50, 50)} transform={`translate(0, ${LENGTH})`} stroke="#59616C" strokeWidth={1} fill="none" />
      <PointerArt skin={skin} />
    </Svg>
  );
});

const styles = StyleSheet.create({ layer: { position: 'absolute' } });
