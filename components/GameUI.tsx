import React, { useEffect, useState } from 'react';
import { Dimensions, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import Animated from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { formatNumber, NextUnlock, titleCase } from '../gameHelpers';
import { SKINS } from '../gamedata';
import { BOSS_PHASES, getBossPhase } from '../bossFight';
import { COLORS, FONT } from '../theme';
import { Button } from './Button';
import { Price } from './Price';
import { Card, Popup, TEXT } from './Screen';
import type { SpecialHeist } from '../targetPicker';
import { HomePanel, HomeTitle } from './HomeScreen';
import { useCountUp } from './VaultOpen';

const SPECIALS: Record<SpecialHeist, { title: string; text: string; color: string }> = {
  firewall: { title: 'Firewall heist', color: COLORS.mine, text: 'Smaller targets, a faster pointer and sudden changes. Cash hits pay 4 times more, and diamond targets pay 2 more diamonds.' },
  rush: { title: 'Gold Rush', color: COLORS.gold, text: 'Hit as many targets as you can in 30 seconds. A miss costs 3 seconds, not the loot. Every 10 hits in a row pay more.' },
};

export default function GameUI({
  gameState,
  setGameState,
  activeWorld,
  mainNextUnlock,
  missionBadge,
  isDailyDone = false,
  score,
  multiplier,
  consolationPrize,
  runMaxCombo,
  runDiamondsEarned,
  showRiskTutorial,
  dismissRiskTutorial,
  handleCashOut,
  handleRiskIt,
  handleBankHalf = null,
  securedCash = 0,
  processGameOver,
  startGame,
  handleShareResult,
  onRevive,
  successPulseStyle,
  isNewPlayer = false,
  dailyModal,
  setDailyModal,
  handleClaimDaily,
  hackerRank,
  special,
  onSpecialAnswer,
  bank,
  rankUpModal,
  setRankUpModal,
  firewallWarning,
  activeBoss,
  bossHitsLeft,
  isWinSkipped = false,
  isCapturing = false
}: any) {
  const router = useRouter();

  // The win button appears where the player is tapping, so it stays off for a second.
  const [bossWinReady, setBossWinReady] = useState(false);
  useEffect(() => {
    if (gameState !== 'BOSS_DEFEATED') return;
    const timer = setTimeout(() => setBossWinReady(true), 1000);
    return () => { clearTimeout(timer); setBossWinReady(false); };
  }, [gameState]);

  const offer = SPECIALS[(special ?? 'firewall') as SpecialHeist];
  const trophy = activeBoss && SKINS.find((s) => s.bossId === activeBoss.id);

  const isDiamondWorld = activeWorld.id === 'diamond_world';
  const goHome = () => setGameState('START');

  return (
    <>
      {gameState === 'START' && <HomeTitle hackerRank={hackerRank} />}
      {gameState === 'CASHED_OUT' && <Text style={styles.vaultOpenTitle}>VAULT OPEN</Text>}

      <View style={styles.uiContainer} pointerEvents="box-none">
        {gameState === 'START' && (
          <HomePanel nextUnlock={mainNextUnlock} missionBadge={missionBadge} isDailyDone={isDailyDone} onStart={startGame} />
        )}

        {gameState === 'SPECIAL_OFFER' && (
          <View style={styles.panel}>
            <Card color={offer.color}>
              <Text style={[styles.tipTitle, { color: offer.color }]}>{offer.title}</Text>
              <Text style={styles.popupText}>{offer.text}</Text>
            </Card>
            <Button label="TAKE IT" color={offer.color} onPress={() => onSpecialAnswer(true)} />
            <Button label="Play a normal heist" color="#FFFFFF" outline small onPress={() => onSpecialAnswer(false)} />
          </View>
        )}
        {gameState === 'TUTORIAL' && (
          <Tip title="Diamond target" color={COLORS.diamond} text="Blue targets pay diamonds. You keep them even if you miss later." action="Tap to continue" />
        )}
        {gameState === 'MINE_TUTORIAL' && (
          <Tip title="Mines ahead" color={COLORS.mine} text="Orange zones are mines. Hitting one costs 15% of your run cash, 10 combo and half your multiplier." action="Tap to continue" />
        )}

        {gameState === 'RISK' && (
          <View style={styles.panel}>
            <Text style={[styles.riskTitle, { color: activeWorld.textPrimary }]}>Take it or risk it?</Text>
            {showRiskTutorial && (
              <Text style={[styles.riskTutorialText, { color: activeWorld.textPrimary }]}>Cash out keeps your loot. Risk it doubles the multiplier, but a miss costs 75% of the loot.</Text>
            )}
            <Button label={`CASH OUT $${formatNumber(score)}`} color={COLORS.target} onPress={handleCashOut} />
            {handleBankHalf && (
              <Button small outline label={`Bank $${formatNumber(Math.floor(score / 2))} and stay at x${formatNumber(multiplier)}`} color={COLORS.gold} onPress={handleBankHalf} />
            )}
            <Button label={`RISK IT x${formatNumber(multiplier * 2)}`} color={COLORS.danger} onPress={handleRiskIt} />
          </View>
        )}

        {gameState === 'REVIVE_OFFER' && (
          <View style={styles.panel}>
            <Text style={[styles.gameOverText, { color: activeWorld.textPrimary }]}>Caught!</Text>
            <Button label="WATCH AD TO CONTINUE" color={COLORS.gold} onPress={onRevive} />
            <Button label={isDiamondWorld ? `Give up, keep ${formatNumber(runDiamondsEarned)} diamonds` : `Give up, keep $${formatNumber(Math.floor(score * 0.25) + securedCash)}`} color={activeWorld.textPrimary} outline small onPress={processGameOver} />
          </View>
        )}

        {gameState === 'BOSS_DEFEATED' && activeBoss && (
          <Animated.View style={[styles.panel, successPulseStyle]}>
            <Text style={[styles.gameOverText, { color: '#FFFFFF', fontSize: 28 }]} numberOfLines={1} adjustsFontSizeToFit>{titleCase(activeBoss.name)} beaten</Text>
            <View style={styles.prizes}>
              <Price amount={score} currency="cash" size={26} />
              <Price amount={runDiamondsEarned} currency="diamond" size={26} />
            </View>
            {trophy && <Text style={[styles.endText, { color: COLORS.gold }]}>New pointer in the shop: {titleCase(trophy.name)}</Text>}
            <Button label="CONTINUE" color={activeBoss.themeColor} disabled={!bossWinReady} onPress={goHome} />
          </Animated.View>
        )}

        {gameState === 'CASHED_OUT' && (
          <View style={styles.panel}>
            <Loot amount={isDiamondWorld ? runDiamondsEarned : score + securedCash} isDiamonds={isDiamondWorld} isSkipped={isWinSkipped} />
            <Text style={styles.lootStats} numberOfLines={1}>
              Combo {runMaxCombo}, multiplier x{formatNumber(multiplier)}{!isDiamondWorld && runDiamondsEarned > 0 ? `, ${formatNumber(runDiamondsEarned)} ${runDiamondsEarned === 1 ? 'diamond' : 'diamonds'}` : ''}
            </Text>
            {isCapturing ? (
              <Text style={styles.shareLine}>TAP HEIST</Text>
            ) : (
              <>
                <Button label="NEXT HEIST" color={COLORS.gold} onPress={startGame} />
                <Button label="Share this heist" color="#FFFFFF" outline small onPress={handleShareResult} />
                <LinkRow goal={mainNextUnlock} color="#FFFFFF" onShop={() => router.push('/shop')} onMenu={goHome} />
              </>
            )}
          </View>
        )}

        {gameState === 'GAMEOVER' && (
          <View style={styles.panel}>
            <Text style={[styles.gameOverText, { color: activeWorld.textPrimary }]}>{activeBoss ? 'Boss wins' : 'Vault locked'}</Text>
            <Text style={[styles.endText, { color: activeWorld.textPrimary }]}>
              {activeBoss
                ? `${activeBoss.name}: phase ${getBossPhase(activeBoss.targetHits, bossHitsLeft) + 1} of ${BOSS_PHASES}, ${bossHitsLeft} hits left`
                : isDiamondWorld
                  ? `You keep all ${formatNumber(runDiamondsEarned)} diamonds`
                  : `You keep $${formatNumber(consolationPrize + securedCash)} of your loot`}
            </Text>
            <Text style={[styles.endText, { color: activeWorld.textPrimary, opacity: 0.75, marginTop: -8 }]}>Best combo {runMaxCombo}</Text>
            <Button label="RETRY" color={COLORS.target} onPress={startGame} />
            <LinkRow goal={mainNextUnlock} color={activeWorld.textPrimary} onShop={() => router.push('/shop')} onMenu={goHome} />
          </View>
        )}
      </View>

      {dailyModal.visible && gameState === 'START' && !isNewPlayer && (
        <Popup title="Daily bonus" color={COLORS.gold}>
          <Text style={styles.popupText}>Day {dailyModal.streak} in a row</Text>
          <View style={styles.prizes}>
            <Price amount={dailyModal.cash} currency="cash" size={26} />
            {dailyModal.diamonds > 0 && <Price amount={dailyModal.diamonds} currency="diamond" size={26} />}
          </View>
          <Button small label="Claim" color={COLORS.gold} onPress={handleClaimDaily} />
          <Button small outline label="Later" color="#FFFFFF" onPress={() => setDailyModal((m: any) => ({ ...m, visible: false }))} />
        </Popup>
      )}

      {rankUpModal && ['START', 'CASHED_OUT', 'GAMEOVER', 'BOSS_DEFEATED'].includes(gameState) && (
        <Popup title="New rank" color={COLORS.gold}>
          <Text style={[styles.gameOverText, { color: COLORS.gold }]} numberOfLines={2} adjustsFontSizeToFit>{titleCase(rankUpModal.rank)}</Text>
          <View style={styles.prizes}>
            {rankUpModal.cashReward > 0 && <Price amount={rankUpModal.cashReward} currency="cash" size={26} />}
            {rankUpModal.diamondReward > 0 && <Price amount={rankUpModal.diamondReward} currency="diamond" size={26} />}
          </View>
          <Button small label="Continue" color={COLORS.gold} onPress={() => setRankUpModal(null)} />
        </Popup>
      )}

      {firewallWarning && (gameState === 'PLAYING' || gameState === 'BOSS_BATTLE') && (
        <View style={styles.scrambleOverlay} pointerEvents="none">
          <Text style={styles.scrambleText}>{firewallWarning}</Text>
        </View>
      )}
    </>
  );
}

function Tip({ title, text, action, color }: { title: string; text: string; action: string; color: string }) {
  return (
    <View style={{ width: '100%', paddingHorizontal: 28 }} pointerEvents="none">
      <Card color={color}>
        <Text style={[styles.tipTitle, { color }]}>{title}</Text>
        <Text style={styles.popupText}>{text}</Text>
        <Text style={[TEXT.heading, { textAlign: 'center' }]}>{action}</Text>
      </Card>
    </View>
  );
}

function Loot({ amount, isDiamonds, isSkipped }: { amount: number; isDiamonds: boolean; isSkipped: boolean }) {
  const shown = useCountUp(amount, isSkipped);
  return (
    <Text style={[styles.lootText, isDiamonds && { color: COLORS.diamond }]} numberOfLines={1} adjustsFontSizeToFit>
      {isDiamonds ? `${formatNumber(shown)} diamonds` : `$${formatNumber(shown)}`}
    </Text>
  );
}

// The way to the shop shows what the player is saving for.
function getGoalText(goal?: NextUnlock | null): string {
  if (!goal) return 'Shop';
  if (goal.missing === 0) return `Buy ${titleCase(goal.name)}`;
  return `${titleCase(goal.name)}: ${goal.currency === 'cash' ? `$${formatNumber(goal.missing)}` : `${formatNumber(goal.missing)} diamonds`} to go`;
}

function LinkRow({ goal, color, onShop, onMenu }: { goal?: NextUnlock | null; color: string; onShop: () => void; onMenu: () => void }) {
  return (
    <View style={styles.linkRow}>
      <TouchableOpacity accessibilityRole="button" onPress={onShop} style={styles.link}><Text style={[styles.linkText, { color: goal?.missing === 0 ? COLORS.gold : color }]}>{getGoalText(goal)}</Text></TouchableOpacity>
      <TouchableOpacity accessibilityRole="button" onPress={onMenu} style={styles.link}><Text style={[styles.linkText, { color }]}>Menu</Text></TouchableOpacity>
    </View>
  );
}

const isShortScreen = Dimensions.get('window').height < 720;

const styles = StyleSheet.create({
  panel: { width: '100%', paddingHorizontal: 28, gap: isShortScreen ? 8 : 12 },
  vaultOpenTitle: { position: 'absolute', top: 58, width: '100%', textAlign: 'center', color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 38, letterSpacing: 1, zIndex: 5 },
  lootText: { color: COLORS.gold, fontFamily: FONT.bold, fontSize: isShortScreen ? 38 : 56, textAlign: 'center', marginBottom: isShortScreen ? -8 : -12 },
  lootStats: { color: '#F3F5F7', fontFamily: FONT.medium, fontSize: 16, textAlign: 'center', marginBottom: isShortScreen ? 0 : 6 },
  shareLine: { color: '#FFFFFF', fontFamily: FONT.bold, fontSize: 34, textAlign: 'center', letterSpacing: 1, paddingVertical: 34 },
  endText: { fontFamily: FONT.medium, fontSize: 16, textAlign: 'center' },
  linkRow: { flexDirection: 'row', justifyContent: 'center', gap: 24 },
  link: { minHeight: 44, minWidth: 80, alignItems: 'center', justifyContent: 'center' },
  linkText: { fontFamily: FONT.semibold, fontSize: 16 },
  uiContainer: { position: 'absolute', bottom: 24, alignItems: 'center', width: '100%', zIndex: 20 },

  riskTitle: { fontSize: 26, fontFamily: FONT.bold, textAlign: 'center' },
  riskTutorialText: { fontSize: 15, lineHeight: 21, fontFamily: FONT.medium, textAlign: 'center' },

  gameOverText: { fontSize: 32, fontFamily: FONT.bold, textAlign: 'center' },


  tipTitle: { fontFamily: FONT.bold, fontSize: 22, textAlign: 'center' },
  popupText: { ...TEXT.body, fontSize: 16, textAlign: 'center' },
  prizes: { flexDirection: 'row', justifyContent: 'center', gap: 20 },

  scrambleText: { color: '#FFFFFF', backgroundColor: 'rgba(120,10,14,0.9)', borderRadius: 14, overflow: 'hidden', paddingHorizontal: 18, paddingVertical: 8, fontSize: 20, fontFamily: FONT.bold },
  scrambleOverlay: { position: 'absolute', top: '25%', width: '100%', alignItems: 'center', zIndex: 150 },
});