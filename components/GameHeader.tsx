import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path, Polygon } from 'react-native-svg';
import { formatNumber } from '../gameHelpers';
import { COLORS, FONT, isLightColor } from '../theme';

const DiamondSvg = ({ color, size = 18 }: { color: string, size?: number }) => (
  <Svg viewBox="0 0 24 24" width={size} height={size}>
    <Path d="M 5 5 L 19 5 L 24 11 L 12 23 L 0 11 Z" fill={color} />
  </Svg>
);

export default function GameHeader({
  activeWorld,
  activeSkin,
  bank,
  diamonds,
  gameState,
  score,
  lastRewardEarned,
  lastRewardIsDiamond,
  multiplier,
  floatingScoreStyle,
  isShieldActive,
  shieldAnimStyle,
  isFrozen,
  freezeAnimStyle,
  focusTapsLeft,
  focusAnimStyle,
  isDirectionWarning,
  nearMissText,
  runDiamondsEarned,
  currentRewardTier,
  activeBoss,
  bossHitsLeft
}: any) {

  const displayColor = currentRewardTier?.isBlack ? '#F1ECFF' : currentRewardTier?.color || COLORS.diamond;
  const isBossFight = gameState === 'BOSS_BATTLE';
  const isRunVisible = ['PLAYING', 'RISK', 'GAMEOVER', 'REVIVE_OFFER', 'BOSS_BATTLE', 'MINE_TUTORIAL'].includes(gameState);
  const isDiamondWorld = activeWorld.id === 'diamond_world';
  const isLight = isLightColor(activeWorld.bg);
  const textColor = isLight ? '#1C1C1E' : '#FFFFFF';
  
  // Calculate Boss Health Percentage
  const bossHealthPercent = activeBoss ? Math.max(0, (bossHitsLeft / activeBoss.targetHits) * 100) : 100;

  return (
    <>
      {isRunVisible ? (
        <View style={[styles.runHeader, isBossFight && { top: 8 }]} pointerEvents="none">
          <View style={styles.row}>
            {isDiamondWorld && <DiamondSvg color={activeWorld.textPrimary} size={30} />}
            <Text style={[styles.scoreText, { color: textColor }, isBossFight && { fontSize: 30 }]} numberOfLines={1}>
              {isDiamondWorld ? ` ${formatNumber(runDiamondsEarned)}` : `$${formatNumber(score)}`}
            </Text>
            <Animated.View style={[styles.floatingScoreContainer, floatingScoreStyle]}>
              <Text style={[styles.floatingScoreText, { color: lastRewardIsDiamond ? displayColor : COLORS.target }]}>
                +{!lastRewardIsDiamond && '$'}{formatNumber(lastRewardEarned)}
              </Text>
              {lastRewardIsDiamond && <DiamondSvg color={displayColor} size={16} />}
            </Animated.View>
          </View>
          {multiplier > 1 && (
            <View style={styles.multiplierPill}>
              <Text style={styles.multiplierText} numberOfLines={1}>x{formatNumber(multiplier)}</Text>
            </View>
          )}
        </View>
      ) : (
        <View style={styles.header} pointerEvents="none">
          <Text style={[styles.bankText, { color: textColor }]} numberOfLines={1}>${formatNumber(bank)}</Text>
          <View style={styles.row}>
            <DiamondSvg color={isLight ? '#007A99' : COLORS.diamond} size={16} />
            <Text style={[styles.bankText, { color: textColor }]} numberOfLines={1}> {formatNumber(diamonds)}</Text>
          </View>
        </View>
      )}

      {/* V2.0 Premium Boss Health Bar UI */}
      {gameState === 'BOSS_BATTLE' && activeBoss && (
        <View style={styles.bossHealthContainer} pointerEvents="none">
          <Text style={[styles.bossName, { color: activeBoss.themeColor, textShadowColor: activeBoss.themeColor }]}>{activeBoss.name}</Text>
          <Text style={styles.bossHitsText}>SYSTEM INTEGRITY: {bossHitsLeft} HITS LEFT</Text>
          <View style={[styles.healthBarBg, { borderColor: activeBoss.themeColor }]}>
            <View style={[styles.healthBarFill, { width: `${bossHealthPercent}%`, backgroundColor: activeBoss.themeColor, shadowColor: activeBoss.themeColor, shadowOpacity: 0.8, shadowRadius: 8 }]} />
          </View>
        </View>
      )}

      {(gameState === 'PLAYING' || gameState === 'BOSS_BATTLE') && (
        <View style={styles.activeBoostsHud}>
          {isShieldActive && (
            <Animated.View style={[styles.miniBoostIcon, { borderColor: '#00FF66', shadowColor: '#00FF66' }, shieldAnimStyle]}>
              <Svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00FF66" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <Path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </Svg>
            </Animated.View>
          )}
          {isFrozen && (
            <Animated.View style={[styles.miniBoostIcon, { borderColor: '#00FFFF', shadowColor: '#00FFFF' }, freezeAnimStyle]}>
              <Svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00FFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <Polygon points="12 2 22 8 22 16 12 22 2 16 2 8" />
                <Path d="M12 7v5l3 3" />
              </Svg>
            </Animated.View>
          )}
          {focusTapsLeft > 0 && (
            <Animated.View style={[styles.miniBoostIcon, { borderColor: '#FFCC00', shadowColor: '#FFCC00', flexDirection: 'row' }, focusAnimStyle]}>
              <Svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#FFCC00" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <Path d="M4 8V4h4M20 8V4h-4M4 16v4h4M20 16v4h-4M12 8v8M8 12h8" />
              </Svg>
              <Text style={{ color: '#FFCC00', fontSize: 10, fontFamily: FONT.semibold, marginLeft: 4 }}>{focusTapsLeft}</Text>
            </Animated.View>
          )}
        </View>
      )}

      {/* Warnings & Notifications (Combo moved to VaultRing) */}
      {(gameState === 'PLAYING' || gameState === 'BOSS_BATTLE') && (isDirectionWarning || nearMissText) && (
        <View style={[styles.notificationsContainer, gameState === 'BOSS_BATTLE' && { top: 180 }]}>
          {isDirectionWarning && <Text style={styles.warningText}>Reversing next</Text>}
          {nearMissText && <Text style={styles.nearMissText}>{nearMissText}</Text>}
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  header: { position: 'absolute', top: 20, width: '100%', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 28, zIndex: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  bankText: { fontFamily: FONT.bold, fontSize: 20 },

  runHeader: { position: 'absolute', top: 24, width: '100%', alignItems: 'center', zIndex: 10 },
  scoreText: { fontFamily: FONT.bold, fontSize: 48 },
  floatingScoreContainer: { position: 'absolute', left: '100%', top: 44, marginLeft: 8, flexDirection: 'row', alignItems: 'center', width: 140 },
  floatingScoreText: { fontFamily: FONT.bold, fontSize: 20 },
  multiplierPill: { backgroundColor: COLORS.gold, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 3 },
  multiplierText: { color: '#1C1400', fontFamily: FONT.bold, fontSize: 17 },

  // V2.0 Boss Styles
  bossHealthContainer: { position: 'absolute', top: 88, width: '100%', alignItems: 'center', zIndex: 5 },
  bossName: { fontSize: 24, fontFamily: FONT.bold, letterSpacing: 3, textShadowRadius: 15, textShadowOffset: { width: 0, height: 0 } },
  bossHitsText: { color: '#FFF', fontSize: 11, fontFamily: FONT.semibold, marginTop: 4, marginBottom: 8, letterSpacing: 2 },
  healthBarBg: { width: '65%', height: 14, backgroundColor: 'rgba(0,0,0,0.9)', borderWidth: 1.5, borderRadius: 8, overflow: 'hidden' },
  healthBarFill: { height: '100%' },

  activeBoostsHud: { position: 'absolute', top: 150, right: 30, alignItems: 'flex-end', gap: 10, zIndex: 15 },
  miniBoostIcon: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(10,10,15,0.85)', padding: 8, borderRadius: 12, borderWidth: 1.5, shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 8 },
  
  notificationsContainer: { position: 'absolute', top: 128, width: '100%', alignItems: 'center', zIndex: 10 },
  warningText: { color: '#FF6B61', fontSize: 16, fontFamily: FONT.semibold, letterSpacing: 1 },
  nearMissText: { color: '#FFCC00', fontSize: 18, fontFamily: FONT.bold, marginTop: 4, letterSpacing: 2 },
});