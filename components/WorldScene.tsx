import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { mixColors } from '../theme';

// Every scene is drawn on this canvas and scaled to fill the screen.
const W = 390;
const H = 844;

// The same "random" numbers every time, so a scene never changes between renders.
const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const times = <T,>(n: number, make: (i: number) => T) => Array.from({ length: n }, (_, i) => make(i));

function Sky({ id, colors }: { id: string; colors: string[] }) {
  return (
    <>
      <Defs>
        <LinearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
          {colors.map((color, i) => <Stop key={i} offset={i / (colors.length - 1)} stopColor={color} />)}
        </LinearGradient>
      </Defs>
      <Rect width={W} height={H} fill={`url(#sky-${id})`} />
    </>
  );
}

function skyline(seed: number, minHeight: number, spread: number) {
  const next = seeded(seed);
  const buildings: { x: number; w: number; h: number; windows: number[][] }[] = [];
  for (let x = 0; x < W; ) {
    const w = 24 + next() * 34;
    const h = minHeight + next() * spread;
    const windows = times(9, () => [x + 5 + next() * (w - 13), H - h + 12 + next() * (h - 30)]);
    buildings.push({ x, w, h, windows });
    x += w;
  }
  return buildings;
}

// Wall of safe-deposit boxes. Also the stage for bosses, Overdrive and wins, in their color.
function DepositRoom({ color }: { color: string }) {
  const id = `room-${color.slice(1)}`;
  return (
    <>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="46%" r="75%">
          <Stop offset="0" stopColor={mixColors('#0B0D10', color, 0.42)} />
          <Stop offset="0.6" stopColor={mixColors('#0B0D10', color, 0.06)} />
          <Stop offset="1" stopColor="#050607" />
        </RadialGradient>
      </Defs>
      <Rect width={W} height={H} fill={`url(#${id})`} />
      {times(78, (i) => {
        const x = (i % 6) * 65 + 3;
        const y = Math.floor(i / 6) * 65 + 3;
        return (
          <G key={i}>
            <Rect x={x} y={y} width={59} height={59} rx={5} fill="#FFFFFF" fillOpacity={0.018} stroke="#FFFFFF" strokeOpacity={0.075} />
            <Circle cx={x + 47} cy={y + 30} r={4} fill="none" stroke="#FFFFFF" strokeOpacity={0.12} strokeWidth={1.5} />
            <Path d={`M${x + 9} ${y + 12}H${x + 25}`} stroke="#FFFFFF" strokeOpacity={0.09} strokeWidth={3} />
          </G>
        );
      })}
    </>
  );
}

function Retro() {
  return (
    <>
      <Sky id="retro" colors={['#14062E', '#3C0F63', '#7A1F8C']} />
      <Defs>
        <LinearGradient id="retro-sun" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFE14D" />
          <Stop offset="1" stopColor="#FF2E88" />
        </LinearGradient>
      </Defs>
      <Circle cx={195} cy={410} r={212} fill="url(#retro-sun)" />
      {times(8, (i) => <Rect key={i} y={438 + i * 24} width={W} height={4 + i * 2} fill="#5E1780" />)}
      <Rect y={622} width={W} height={222} fill="#1A0636" />
      {times(19, (i) => <Path key={i} d={`M${195 + (i - 9) * 22} 622L${195 + (i - 9) * 95} 844`} stroke="#FF4FA8" strokeWidth={1.6} strokeOpacity={0.75} />)}
      {times(9, (i) => <Path key={i} d={`M0 ${622 + i * i * 3.3}H${W}`} stroke="#FF4FA8" strokeWidth={1.6} strokeOpacity={0.75} />)}
    </>
  );
}

function Arctic() {
  return (
    <>
      <Sky id="arctic" colors={['#071B33', '#0F4468', '#2C7FA8']} />
      <Path d="M0 170Q110 70 210 150T390 90V170Q300 220 200 205T0 250Z" fill="#6CF5C8" opacity={0.3} />
      <Path d="M0 260Q130 170 240 235T390 190V235Q290 290 180 275T0 320Z" fill="#5BC8FF" opacity={0.22} />
      <Path d="M0 90Q90 40 200 85T390 40V70Q260 130 160 110T0 130Z" fill="#B28CFF" opacity={0.18} />
      <Path d="M0 640L70 520 130 610 205 470 285 600 335 545 390 630V844H0Z" fill="#103A5A" />
      <Path d="M205 470L172 528 192 520 206 536 224 522 241 529ZM70 520L45 563 63 557 74 566 94 556ZM335 545L313 572 330 568 340 577 354 569Z" fill="#E9F8FF" />
      <Path d="M0 712Q110 660 210 704T390 680V844H0Z" fill="#123F61" />
      {times(9, (i) => {
        const x = 14 + i * 45;
        const y = 712 + ((i * 37) % 34);
        return <Path key={i} d={`M${x} ${y - 44}L${x + 15} ${y}H${x - 15}ZM${x} ${y - 28}L${x + 19} ${y + 22}H${x - 19}Z`} fill="#0A2A44" />;
      })}
    </>
  );
}

function DiamondMine() {
  const crystal = (x: number, y: number, size: number, tilt: number, color: string, key: number) => (
    <G key={key} transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${size})`}>
      <Path d="M-14 0L-17 -62L0 -92L17 -62L14 0Z" fill={mixColors(color, '#04101E', 0.45)} />
      <Path d="M-17 -62L0 -92L3 -56L-2 0H-14Z" fill={color} opacity={0.85} />
      <Path d="M3 -56L17 -62L0 -92Z" fill="#FFFFFF" opacity={0.65} />
    </G>
  );
  return (
    <>
      <Sky id="mine" colors={['#050012', '#0B1236', '#0A2B4A']} />
      <Defs>
        <RadialGradient id="mine-glow" cx="50%" cy="48%" r="55%">
          <Stop offset="0" stopColor="#1FB6E8" stopOpacity={0.5} />
          <Stop offset="1" stopColor="#1FB6E8" stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={W} height={H} fill="url(#mine-glow)" />
      <Path d="M0 0H390V130L352 96 330 168 296 92 262 134 236 70 196 104 160 62 128 140 96 84 62 176 34 104 0 150Z" fill="#060417" />
      <Path d="M0 0V844H44L22 700 48 610 20 500 40 380 14 260 36 150Z" fill="#060417" />
      <Path d="M390 0V844H346L370 710 342 600 372 490 350 370 376 250 352 140Z" fill="#060417" />
      <Path d="M0 844V760L60 724 120 762 200 736 280 766 338 722 390 758V844Z" fill="#060417" />
      {crystal(34, 640, 1.2, 32, '#5FE3FF', 1)}
      {crystal(16, 676, 0.9, 62, '#B28CFF', 2)}
      {crystal(360, 660, 1.3, -30, '#5FE3FF', 3)}
      {crystal(384, 620, 0.8, -64, '#B28CFF', 4)}
      {crystal(30, 250, 0.8, 110, '#5FE3FF', 5)}
      {crystal(366, 230, 0.9, -118, '#B28CFF', 6)}
      {crystal(70, 748, 0.9, -8, '#5FE3FF', 7)}
      {crystal(112, 762, 0.6, 14, '#B28CFF', 8)}
      {crystal(322, 750, 0.9, 10, '#5FE3FF', 9)}
    </>
  );
}

function ZeroKnowledge() {
  return (
    <>
      <Sky id="zk" colors={['#050506', '#15151A', '#0A0A0C']} />
      {times(7, (i) => (
        <Ellipse key={i} cx={(i * 131) % W} cy={150 + i * 105} rx={210} ry={38} fill="#8A8A99" opacity={0.055} />
      ))}
      {times(5, (i) => <Path key={i} d={`M${20 + i * 82} 844V${560 + ((i * 61) % 90)}H${64 + i * 82}V844Z`} fill="#050506" opacity={0.85} />)}
    </>
  );
}

function Cyber() {
  return (
    <>
      <Sky id="cyber" colors={['#020A12', '#06303F', '#0F6070']} />
      {skyline(41, 330, 260).map(({ x, w, h }, i) => <Rect key={i} x={x} y={H - h} width={w + 1} height={h} fill="#052632" />)}
      {skyline(17, 190, 220).map(({ x, w, h, windows }, i) => (
        <G key={i}>
          <Rect x={x} y={H - h} width={w + 1} height={h} fill="#021019" />
          {windows.map(([wx, wy], k) => <Rect key={k} x={wx} y={wy} width={5} height={3} fill={k % 3 ? '#00E5FF' : '#FFE94D'} opacity={0.75} />)}
        </G>
      ))}
      {[[38, 232, '#FF2E88', 92], [324, 206, '#FFE94D', 120], [318, 540, '#00E5FF', 74], [42, 526, '#FFE94D', 66]].map(([x, y, color, h]) => (
        <G key={`${x}`}>
          <Rect x={Number(x) - 5} y={Number(y) - 5} width={38} height={Number(h) + 10} rx={6} fill={String(color)} opacity={0.18} />
          <Rect x={x} y={y} width={28} height={h} rx={3} fill="#020A12" stroke={String(color)} strokeWidth={2.5} />
          {times(Math.floor(Number(h) / 24), (i) => (
            <Path key={i} d={`M${Number(x) + 7} ${Number(y) + 9 + i * 23}h14v5h-9v6h9`} stroke={String(color)} strokeWidth={2.5} fill="none" />
          ))}
        </G>
      ))}
    </>
  );
}

function ProofOfHistory() {
  return (
    <>
      <Sky id="poh" colors={['#000A05', '#04301C', '#000F08']} />
      {times(11, (row) => times(5, (col) => {
        const x = col * 92 - 30 + (row % 2) * 46;
        const y = row * 82 - 20;
        const isLit = (row * 7 + col * 3) % 4 === 0;
        return (
          <G key={`${row}-${col}`}>
            <Path d={`M${x + 58} ${y + 24}H${x + 92}M${x + 29} ${y + 48}V${y + 65}H${x + 75}V${y + 82}`} stroke="#14F195" strokeOpacity={0.28} strokeWidth={2} fill="none" />
            <Rect x={x} y={y} width={58} height={48} rx={7} fill={isLit ? '#0C5A38' : '#042617'} stroke="#14F195" strokeOpacity={isLit ? 0.9 : 0.32} strokeWidth={1.6} />
            <Path d={`M${x + 10} ${y + 16}h38M${x + 10} ${y + 25}h26M${x + 10} ${y + 34}h32`} stroke="#14F195" strokeOpacity={isLit ? 0.8 : 0.25} strokeWidth={3} />
          </G>
        );
      }))}
    </>
  );
}

function BloodMoon({ bloodLevel = 1 }: { bloodLevel?: number }) {
  return (
    <>
      <Sky id="blood" colors={['#120309', '#4A0917', '#A32A22']} />
      <Defs>
        <RadialGradient id="blood-moon" cx="40%" cy="35%" r="65%">
          <Stop offset="0" stopColor="#FFB08A" />
          <Stop offset="0.6" stopColor="#E5392F" />
          <Stop offset="1" stopColor="#7E0D1B" />
        </RadialGradient>
        <ClipPath id="blood-fill"><Rect x={0} y={608 - 436 * bloodLevel} width={W} height={436} /></ClipPath>
      </Defs>
      <Circle cx={195} cy={390} r={264} fill="#E5392F" opacity={0.13} />
      <Circle cx={195} cy={390} r={218} fill="#5B3038" />
      <Circle cx={195} cy={390} r={218} fill="url(#blood-moon)" opacity={0.85} clipPath="url(#blood-fill)" />
      {[[52, 330, 20], [330, 478, 28], [120, 215, 14], [300, 235, 18]].map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill="#7E0D1B" opacity={0.4} />)}
      {skyline(23, 110, 150).map(({ x, w, h, windows }, i) => (
        <G key={i}>
          <Rect x={x} y={H - h} width={w + 1} height={h} fill="#150409" />
          {windows.slice(0, 4).map(([wx, wy], k) => <Rect key={k} x={wx} y={wy} width={4} height={6} fill="#FFC83D" opacity={0.75} />)}
        </G>
      ))}
    </>
  );
}

function Nebula() {
  const next = seeded(77);
  return (
    <>
      <Sky id="nebula" colors={['#03030F', '#0C0B2C', '#050416']} />
      <Defs>
        {[['a', '#8A3FFC'], ['b', '#2E6BFF'], ['c', '#FF7A3D']].map(([id, color]) => (
          <RadialGradient key={id} id={`dust-${id}`} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={0.55} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        ))}
        <LinearGradient id="planet" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#F3D48A" />
          <Stop offset="1" stopColor="#4A2A12" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={110} cy={250} rx={250} ry={190} fill="url(#dust-a)" />
      <Ellipse cx={320} cy={470} rx={230} ry={230} fill="url(#dust-b)" />
      <Ellipse cx={80} cy={640} rx={210} ry={150} fill="url(#dust-c)" />
      {times(90, (i) => <Circle key={i} cx={next() * W} cy={next() * H} r={0.6 + next() * 1.5} fill="#FFFFFF" opacity={0.35 + next() * 0.6} />)}
      <G transform="translate(334, 180) rotate(-18)">
        <Path d="M-66 0A66 15 0 0 1 66 0" stroke="#F3D48A" strokeOpacity={0.7} strokeWidth={5} fill="none" />
        <Circle r={36} fill="url(#planet)" />
        <Path d="M-66 0A66 15 0 0 0 66 0" stroke="#F3D48A" strokeWidth={5} fill="none" />
      </G>
    </>
  );
}

const SCENES: Record<string, (props: { bloodLevel?: number }) => React.JSX.Element> = {
  darknet: () => <DepositRoom color="#22F08A" />,
  retro: Retro,
  arctic: Arctic,
  diamond_world: DiamondMine,
  zk_vault: ZeroKnowledge,
  cyber: Cyber,
  poh_vault: ProofOfHistory,
  blood: BloodMoon,
  nebula: Nebula,
};

// What moves in each world: a few bits that fall (down) or rise (up).
type Drift = { shape: 'dot' | 'rain'; color: string; count: number; size: number; seconds: number; isRising: boolean };
const DRIFTS: Record<string, Drift> = {
  arctic: { shape: 'dot', color: '#FFFFFF', count: 45, size: 2.6, seconds: 16, isRising: false },
  diamond_world: { shape: 'dot', color: '#9FF1FF', count: 24, size: 1.8, seconds: 30, isRising: true },
  cyber: { shape: 'rain', color: '#8DF6FF', count: 40, size: 1.2, seconds: 2.2, isRising: false },
  blood: { shape: 'dot', color: '#FFB35C', count: 26, size: 1.9, seconds: 20, isRising: true },
  nebula: { shape: 'dot', color: '#FFFFFF', count: 30, size: 1.4, seconds: 70, isRising: false },
};

const fill = { position: 'absolute' as const, width: '100%' as const, height: '100%' as const };

// Two copies of the same picture follow each other, so the loop has no visible jump.
const DriftLayer = React.memo(function DriftLayer({ drift }: { drift: Drift }) {
  const time = useSharedValue(0);
  useEffect(() => {
    time.value = withRepeat(withTiming(1, { duration: drift.seconds * 1000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(time);
  }, [drift]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: `${(drift.isRising ? -50 : 50) * time.value}%` }] }));
  return (
    <Animated.View style={[{ position: 'absolute', width: '100%', height: '200%', top: drift.isRising ? 0 : '-100%' }, style]}>
      {[0, 1].map((copy) => {
        const next = seeded(311);
        return (
          <Svg key={copy} style={[fill, { height: '50%', top: copy ? '50%' : 0 }]} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
            {times(drift.count, (i) => {
              const x = next() * W;
              const y = 24 + next() * (H - 48);
              const scale = 0.5 + next();
              const opacity = 0.25 + next() * 0.55;
              return drift.shape === 'rain'
                ? <Path key={i} d={`M${x} ${y}v${22 * scale}`} stroke={drift.color} strokeWidth={drift.size} opacity={opacity * 0.6} />
                : <Circle key={i} cx={x} cy={y} r={drift.size * scale} fill={drift.color} opacity={opacity} />;
            })}
          </Svg>
        );
      })}
    </Animated.View>
  );
});

const SearchLight = React.memo(function SearchLight() {
  const swing = useSharedValue(-24);
  useEffect(() => {
    swing.value = withRepeat(withTiming(24, { duration: 7000, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(swing);
  }, []);
  const style = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }));
  return (
    // The light turns around the top of the screen, which is the middle of this double-height layer.
    <Animated.View style={[{ position: 'absolute', width: '100%', height: '200%', top: '-100%' }, style]}>
      <Svg style={fill} viewBox={`0 0 ${W} ${H * 2}`} preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="beam" x1="0" y1={H} x2="0" y2={H * 2} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor="#E6E6F2" stopOpacity={0.36} />
            <Stop offset="1" stopColor="#E6E6F2" stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d={`M185 ${H}H205L330 ${H * 2}H60Z`} fill="url(#beam)" />
      </Svg>
    </Animated.View>
  );
});

export const WorldScene = React.memo(function WorldScene({ worldId, modeColor, isStill = false, bloodLevel }: { worldId: string; modeColor?: string; isStill?: boolean; bloodLevel?: number }) {
  const Scene = SCENES[worldId] ?? SCENES.darknet;
  const drift = modeColor || isStill ? undefined : DRIFTS[worldId];
  return (
    <View style={styles.scene} pointerEvents="none">
      <Svg style={fill} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        {modeColor ? <DepositRoom color={modeColor} /> : <Scene bloodLevel={bloodLevel} />}
      </Svg>
      {drift && <DriftLayer drift={drift} />}
      {!modeColor && !isStill && worldId === 'zk_vault' && <SearchLight />}
      {/* Keeps the score and the buttons readable on every scene. */}
      <Svg style={fill} viewBox="0 0 1 1" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#04050A" stopOpacity={0.6} />
            <Stop offset="0.24" stopColor="#04050A" stopOpacity={0} />
            <Stop offset="0.58" stopColor="#04050A" stopOpacity={0} />
            <Stop offset="0.8" stopColor="#04050A" stopOpacity={0.72} />
            <Stop offset="1" stopColor="#04050A" stopOpacity={0.88} />
          </LinearGradient>
        </Defs>
        <Rect width={1} height={1} fill="url(#shade)" />
      </Svg>
    </View>
  );
});

// A small square picture of a world, for the shop.
export const WorldThumb = React.memo(function WorldThumb({ worldId }: { worldId: string }) {
  const Scene = SCENES[worldId] ?? SCENES.darknet;
  return (
    <Svg width="100%" height="100%" viewBox="0 190 390 390"><Scene /></Svg>
  );
});

const styles = StyleSheet.create({
  // Larger than its parent, so it also covers the notch area and the edges during a shake.
  scene: { position: 'absolute', top: -70, bottom: -50, left: -16, right: -16, overflow: 'hidden' },
});
