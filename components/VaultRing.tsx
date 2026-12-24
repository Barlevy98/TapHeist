import React, { useEffect } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSequence, withRepeat, cancelAnimation, Easing } from 'react-native-reanimated';
import Svg, { Circle, Polygon, Path, Defs, LinearGradient, Stop, Rect, G } from 'react-native-svg';
import { GradientPointer } from './GradientPointer';
import { arcPath, polar, VaultBase, VaultHub, VaultWheel } from './VaultBody';
import { BossArmor, BossHub, BossStatus } from './BossStage';
import { COLORS, FONT, getVaultTheme, luminance } from '../theme';

const HUB_PART = 0.35;
const BOSS_HUB_PART = 0.57;
const TRAIL_STEPS = 10;
const TRAIL_STEP_DEGREES = 4;

export default function VaultRing({
  CIRCLE_SIZE,
  STROKE_WIDTH,
  radius,
  activeWorld,
  targetOpacityStyle,
  targetOffsetStyle,
  isDiamondTarget,
  targetAngle = 0,
  zoneSize = 45,
  gameState,
  hitFlashStyle,
  pointerAnimatedStyle,
  direction = 1,
  activeSkin,
  currentRewardTier,
  activeBoss,
  bossHitsLeft = 0,
  isTargetArmored = false,
  fakeAngles = [],
  combo,
  riskInterval = 10,
  modeColor,
  isOverdrive,
  isLocked = false,
  isDecoyActive = false,
  decoyAngle = 180,
  decoyZoneSize = 18
}: any) {

  const theme = React.useMemo(() => getVaultTheme(activeWorld.id, modeColor), [activeWorld.id, modeColor]);
  const isRunning = gameState === 'PLAYING' || gameState === 'BOSS_BATTLE';

  const isBlack = currentRewardTier?.isBlack;
  const diamondColor = isBlack ? '#F1ECFF' : currentRewardTier?.color || COLORS.diamond;

  let targetColor = COLORS.target;
  if (activeBoss) targetColor = isTargetArmored ? '#8E97A3' : '#FFFFFF';
  else if (isDiamondTarget) targetColor = diamondColor;

  const comboScale = useSharedValue(1);
  const wheelTurn = useSharedValue(combo * 15);
  const idleTurn = useSharedValue(0);
  const isHome = gameState === 'START';

  useEffect(() => {
    wheelTurn.value = withTiming(combo * 15, { duration: 220, easing: Easing.out(Easing.back(2)) });
    if (combo > 0) {
      comboScale.value = withSequence(
        withTiming(1.25, { duration: 80, easing: Easing.out(Easing.ease) }),
        withTiming(1, { duration: 250, easing: Easing.bounce })
      );
    }
  }, [combo]);

  useEffect(() => {
    if (!isHome) return;
    idleTurn.value = withRepeat(withTiming(idleTurn.value + 360, { duration: 40000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(idleTurn);
  }, [isHome]);

  const comboAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: comboScale.value }] }));
  const wheelStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${wheelTurn.value + idleTurn.value}deg` }] }));

  const isDynamicPlaying = gameState === 'PLAYING' && combo >= 60;
  const ringTargetAnimatedStyle = [targetOpacityStyle, isDynamicPlaying && targetOffsetStyle ? targetOffsetStyle : null];

  // The canvas is larger than the ring, so the rim, bolts and glow are not cut off.
  const canvas = CIRCLE_SIZE * 1.62;
  const c = canvas / 2;
  const layer = { position: 'absolute' as const, width: canvas, height: canvas, left: (CIRCLE_SIZE - canvas) / 2, top: (CIRCLE_SIZE - canvas) / 2 };
  const targetEnd = targetAngle + zoneSize;
  const [markerX, markerY] = polar(c, radius, targetAngle + zoneSize / 2);

  // Bolts close as the next risk choice gets near.
  const boltsLocked = isLocked ? 8 : combo > 0 && !activeBoss ? Math.ceil(((((combo - 1) % riskInterval) + 1) / riskInterval) * 8) : 0;

  const wheelSize = (radius - STROKE_WIDTH / 2) * 1.52;
  const outline = luminance(activeSkin.color) < 0.05 ? '#E9EDF2' : 'none';

  return (
    <View style={[styles.vaultContainer, { width: CIRCLE_SIZE, height: CIRCLE_SIZE }]}>
      <View style={layer} pointerEvents="none">
        <VaultBase canvas={canvas} circleSize={CIRCLE_SIZE} trackRadius={radius} trackWidth={STROKE_WIDTH} theme={theme} boltsLocked={boltsLocked} />
      </View>

      {activeBoss && (
        <View style={layer} pointerEvents="none">
          <BossArmor boss={activeBoss} hitsLeft={bossHitsLeft} canvas={canvas} r={CIRCLE_SIZE / 2 + 32} />
        </View>
      )}

      {gameState === 'BOSS_BATTLE' && fakeAngles.length > 0 && (
        <Svg width={canvas} height={canvas} style={layer} pointerEvents="none">
          {fakeAngles.map((from: number) => (
            <G key={from}>
              <Path d={arcPath(c, radius, from, from + zoneSize)} stroke="#FFFFFF" strokeWidth={STROKE_WIDTH - 3} fill="none" />
              <Path d={arcPath(c, radius, from + 1.6, from + zoneSize - 1.6)} stroke={theme.track} strokeWidth={STROKE_WIDTH - 10} fill="none" />
            </G>
          ))}
        </Svg>
      )}

      {isDecoyActive && (
        <Svg width={canvas} height={canvas} style={layer} pointerEvents="none">
          <Path d={arcPath(c, radius, decoyAngle, decoyAngle + decoyZoneSize)} stroke={COLORS.mine} strokeWidth={STROKE_WIDTH - 3} fill="none" />
          {[0.2, 0.5, 0.8].map((at) => (
            <Path key={at} d={arcPath(c, radius, decoyAngle + decoyZoneSize * at - 1.2, decoyAngle + decoyZoneSize * at + 1.2)} stroke="#1A0800" strokeWidth={STROKE_WIDTH - 3} fill="none" />
          ))}
        </Svg>
      )}

      <Animated.View style={[layer, ringTargetAnimatedStyle]} pointerEvents="none">
        <Svg width={canvas} height={canvas}>
          <Path d={arcPath(c, radius, targetAngle, targetEnd)} stroke={targetColor} strokeOpacity={0.16} strokeWidth={STROKE_WIDTH + 24} fill="none" />
          <Path d={arcPath(c, radius, targetAngle, targetEnd)} stroke={targetColor} strokeOpacity={0.28} strokeWidth={STROKE_WIDTH + 10} fill="none" />
          <Path d={arcPath(c, radius, targetAngle, targetEnd)} stroke={targetColor} strokeWidth={STROKE_WIDTH - 3} fill="none" />
          <Path d={arcPath(c, radius + 6, targetAngle + 1, targetEnd - 1)} stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={2} fill="none" />

          {isTargetArmored && (
            <>
              <Path d={arcPath(c, radius - 7, targetAngle + 1, targetEnd - 1)} stroke="#3C434D" strokeWidth={4} fill="none" />
              {[0.14, 0.86].map((at) => {
                const [x, y] = polar(c, radius, targetAngle + zoneSize * at);
                return <Circle key={at} cx={x} cy={y} r={3.5} fill="#2A3038" stroke="#E9EDF2" strokeWidth={1} />;
              })}
            </>
          )}

          {isDiamondTarget && isRunning && (
            <G x={markerX} y={markerY} rotation={targetAngle + zoneSize / 2}>
              <Path d="M -7 -7 L 7 -7 L 11 -1 L 0 11 L -11 -1 Z" fill={isBlack ? '#0A0A0A' : '#06222B'} stroke="#FFFFFF" strokeWidth={1.5} />
            </G>
          )}
        </Svg>
      </Animated.View>

      <Animated.View pointerEvents="none" style={[styles.hitFlashRing, { width: CIRCLE_SIZE, height: CIRCLE_SIZE, borderRadius: CIRCLE_SIZE / 2, borderWidth: STROKE_WIDTH, borderColor: targetColor }, hitFlashStyle]} />

      {!activeBoss && (
        <Animated.View style={[styles.layer, wheelStyle]} pointerEvents="none">
          <VaultWheel size={wheelSize} theme={theme} />
        </Animated.View>
      )}

      {!isHome && <Animated.View style={[styles.pointerContainer, pointerAnimatedStyle, { width: CIRCLE_SIZE, height: CIRCLE_SIZE }]}>
        {isRunning && (
          <Svg width={CIRCLE_SIZE} height={CIRCLE_SIZE} style={styles.layer}>
            {Array.from({ length: TRAIL_STEPS }, (_, i) => {
              const near = -direction * i * TRAIL_STEP_DEGREES;
              const far = near - direction * TRAIL_STEP_DEGREES;
              return (
                <Path
                  key={i}
                  d={arcPath(CIRCLE_SIZE / 2, radius, Math.min(near, far), Math.max(near, far))}
                  stroke={outline === 'none' ? activeSkin.color : outline}
                  strokeOpacity={0.36 * (1 - i / TRAIL_STEPS)}
                  strokeWidth={STROKE_WIDTH - 9}
                  fill="none"
                />
              );
            })}
          </Svg>
        )}
        {activeSkin.shape === 'gradient' && (
          <GradientPointer size={CIRCLE_SIZE} primaryColor={activeSkin.primaryColor} secondaryColor={activeSkin.secondaryColor} rotation={0} />
        )}
        {activeSkin.shape === 'standard' && (
          <View style={[styles.pointer, { backgroundColor: activeSkin.color, shadowColor: activeSkin.color, shadowRadius: activeSkin.glow, width: activeSkin.width, height: CIRCLE_SIZE / 2 }, outline !== 'none' && { borderWidth: 1.5, borderBottomWidth: 0, borderColor: outline }]} />
        )}
        {activeSkin.shape === 'spiked' && (
          <Svg width={activeSkin.width * 4} height={CIRCLE_SIZE / 2} style={{ shadowColor: activeSkin.color, shadowRadius: activeSkin.glow, shadowOpacity: 1 }}>
            <Polygon points={`${activeSkin.width * 2},0 0,${CIRCLE_SIZE / 2} ${activeSkin.width * 4},${CIRCLE_SIZE / 2}`} fill={activeSkin.color} stroke={outline} strokeWidth={2} />
          </Svg>
        )}
        {activeSkin.shape === 'lightning' && (
          <Svg width={activeSkin.width * 6} height={CIRCLE_SIZE / 2} style={{ shadowColor: activeSkin.color, shadowRadius: activeSkin.glow, shadowOpacity: 1 }}>
            <Path d={`M${activeSkin.width * 3},0 L0,${CIRCLE_SIZE / 3} L${activeSkin.width * 4},${CIRCLE_SIZE / 2.5} L${activeSkin.width},${CIRCLE_SIZE / 2} L${activeSkin.width * 6},${CIRCLE_SIZE / 1.5} L${activeSkin.width * 3},${CIRCLE_SIZE / 2}`} stroke={activeSkin.color} strokeWidth={activeSkin.width / 2} fill="none" />
          </Svg>
        )}
        {activeSkin.shape === 'binary' && (
          <Svg width={40} height={CIRCLE_SIZE / 2} style={{ shadowColor: activeSkin.color, shadowRadius: activeSkin.glow, shadowOpacity: 1 }}>
            <Defs>
              <LinearGradient id="binaryGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={activeSkin.color} stopOpacity="0.0" />
                <Stop offset="0.5" stopColor={activeSkin.color} stopOpacity="0.5" />
                <Stop offset="1" stopColor={activeSkin.color} stopOpacity="1" />
              </LinearGradient>
            </Defs>
            <Path d={`M18,0 L22,0 L22,${CIRCLE_SIZE/2 - 20} L18,${CIRCLE_SIZE/2 - 20} Z`} fill="url(#binaryGrad)" />
            <Rect x="14" y="20" width="12" height="4" fill={activeSkin.color} opacity="0.4" />
            <Rect x="16" y="45" width="8" height="4" fill={activeSkin.color} opacity="0.7" />
            <Rect x="12" y="70" width="16" height="4" fill={activeSkin.color} opacity="0.9" />
            <Polygon points={`10,${CIRCLE_SIZE/2 - 20} 30,${CIRCLE_SIZE/2 - 20} 20,${CIRCLE_SIZE/2}`} fill={activeSkin.color} />
          </Svg>
        )}
        {activeSkin.shape === 'chain' && (
          <Svg width={40} height={CIRCLE_SIZE / 2} style={{ shadowColor: activeSkin.color, shadowRadius: activeSkin.glow, shadowOpacity: 1 }}>
            <Polygon points="20,10 28,15 28,25 20,30 12,25 12,15" fill="none" stroke={activeSkin.color} strokeWidth="3" />
            <Circle cx="20" cy="20" r="2" fill={activeSkin.color} />
            <Path d="M20,30 L20,45" stroke={activeSkin.color} strokeWidth="3" strokeDasharray="3 3" />
            <Polygon points="20,45 28,50 28,60 20,65 12,60 12,50" fill="none" stroke={activeSkin.color} strokeWidth="3" />
            <Circle cx="20" cy="55" r="2" fill={activeSkin.color} />
            <Path d="M20,65 L20,80" stroke={activeSkin.color} strokeWidth="3" strokeDasharray="3 3" />
            <Polygon points="20,80 32,86 32,100 20,115 8,100 8,86" fill={activeSkin.color} />
            <Polygon points="20,86 26,90 26,98 20,105 14,98 14,90" fill="#000" opacity="0.5" />
          </Svg>
        )}
      </Animated.View>}

      <View style={[styles.layer, styles.hub]} pointerEvents="none">
        {activeBoss ? (
          <BossHub key={activeBoss.id} boss={activeBoss} hitsLeft={bossHitsLeft} defeated={gameState === 'BOSS_DEFEATED'} size={CIRCLE_SIZE * BOSS_HUB_PART} theme={theme} watchStyle={pointerAnimatedStyle} />
        ) : (
          <VaultHub size={CIRCLE_SIZE * HUB_PART} theme={theme} capped={!(isRunning && combo > 0)} />
        )}
        {!activeBoss && isRunning && combo > 0 && (
          <Animated.View style={[styles.layer, comboAnimatedStyle]}>
            <Text style={[styles.comboNumber, combo > 99 && { fontSize: 32 }]}>{combo}</Text>
          </Animated.View>
        )}
      </View>

      {gameState === 'BOSS_BATTLE' && activeBoss && <BossStatus boss={activeBoss} hitsLeft={bossHitsLeft} />}

      {isRunning && isOverdrive && (
        <View style={styles.overdriveContainer} pointerEvents="none">
          <Text style={styles.overdriveText}>Overdrive: every hit pays x6</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  vaultContainer: { alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute' },
  hub: { alignItems: 'center', justifyContent: 'center' },
  hitFlashRing: { position: 'absolute' },
  pointerContainer: { position: 'absolute', alignItems: 'center' },
  pointer: { borderTopLeftRadius: 5, borderTopRightRadius: 5, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 1 },
  overdriveContainer: { position: 'absolute', bottom: -78, alignItems: 'center', width: '100%' },
  overdriveText: { color: COLORS.gold, fontFamily: FONT.bold, fontSize: 17 },
  comboNumber: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 42 },
});
