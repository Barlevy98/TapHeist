import React, { useEffect, useState } from 'react';
import { Dimensions, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import Animated from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { CORE_TUTORIAL_STEPS, formatNumber } from '../gameHelpers';
import { SKINS } from '../gamedata';
import { BOSS_PHASES, getBossPhase } from '../bossFight';
import { COLORS, FONT } from '../theme';
import { Button } from './Button';
import { HomePanel, HomeTitle } from './HomeScreen';
import { useCountUp } from './VaultOpen';

export default function GameUI({
  gameState,
  setGameState,
  activeWorld,
  mainNextUnlock,
  missionBadge,
  score,
  multiplier,
  consolationPrize,
  runMaxCombo,
  runDiamondsEarned,
  showRiskTutorial,
  dismissRiskTutorial,
  handleCashOut,
  handleRiskIt,
  processGameOver,
  startGame,
  handleShareResult,
  onRevive,
  successPulseStyle,
  introStep,
  advanceIntro,
  dailyModal,
  setDailyModal,
  handleClaimDaily,
  hackerRank,
  isFirewallActive,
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

  const trophy = activeBoss && SKINS.find((s) => s.bossId === activeBoss.id);

  const isDiamondWorld = activeWorld.id === 'diamond_world';
  const goHome = () => setGameState('START');

  return (
    <>
      {gameState === 'START' && <HomeTitle background={activeWorld.bg ?? '#050505'} hackerRank={hackerRank} />}
      {gameState === 'CASHED_OUT' && <Text style={styles.vaultOpenTitle}>VAULT OPEN</Text>}

      <View style={styles.uiContainer} pointerEvents="box-none">
        {gameState === 'START' && (
          <HomePanel background={activeWorld.bg ?? '#050505'} nextUnlock={mainNextUnlock} missionBadge={missionBadge} onStart={startGame} />
        )}

        {gameState === 'FIREWALL_TUTORIAL' && (
          <View style={styles.tutorialContainer}>
            <Text style={[styles.tutorialTitle, { color: '#FFCC00' }]}>🔥 FIREWALL ENCOUNTERED 🔥</Text>
            <Text style={styles.tutorialText}>The system has detected your intrusion! The zone is shrinking and rotating faster. Every hit guarantees 3 Diamonds.</Text>
            <Text style={[styles.tutorialTap, { color: '#FF3B30' }]}>TAP TO START BREACH</Text>
          </View>
        )}

        {gameState === 'TUTORIAL' && (
          <View style={styles.tutorialContainer}>
            <Text style={styles.tutorialTitle}>💎 PREMIUM TARGET DETECTED 💎</Text>
            <Text style={styles.tutorialText}>Cyan zones with 💎 award Diamonds to your vault, even if you fail later.</Text>
            <Text style={styles.tutorialTap}>TAP TO CONTINUE</Text>
          </View>
        )}

        {gameState === 'MINE_TUTORIAL' && (
          <View style={[styles.tutorialContainer, { borderColor: '#FF5500', backgroundColor: 'rgba(40, 14, 0, 0.95)' }]}>
            <Text style={[styles.tutorialTitle, { color: '#FF5500' }]}>💣 MINES AHEAD 💣</Text>
            <Text style={styles.tutorialText}>Orange zones are mines. Hitting one costs 15% of your run cash, 10 combo and half your multiplier.</Text>
            <Text style={styles.tutorialTap}>TAP TO CONTINUE</Text>
          </View>
        )}

        {gameState === 'RISK' && (
          <View style={styles.panel}>
            <Text style={[styles.riskTitle, { color: activeWorld.textPrimary }]}>Take it or risk it?</Text>
            {showRiskTutorial && (
              <Text style={[styles.riskTutorialText, { color: activeWorld.textPrimary }]}>Cash out keeps your loot. Risk it doubles the multiplier, but a miss costs 75% of the loot.</Text>
            )}
            <Button label={`CASH OUT $${formatNumber(score)}`} color={COLORS.target} onPress={handleCashOut} />
            <Button label={`RISK IT x${formatNumber(multiplier * 2)}`} color={COLORS.danger} onPress={handleRiskIt} />
          </View>
        )}

        {gameState === 'REVIVE_OFFER' && (
          <View style={styles.panel}>
            <Text style={[styles.gameOverText, { color: activeWorld.textPrimary }]}>Caught!</Text>
            <Button label="WATCH AD TO CONTINUE" color={COLORS.gold} onPress={onRevive} />
            <Button label={`Give up, keep $${formatNumber(Math.floor(score * 0.25))}`} color={activeWorld.textPrimary} outline small onPress={processGameOver} />
          </View>
        )}

        {gameState === 'BOSS_DEFEATED' && activeBoss && (
          <Animated.View style={[styles.gameOverContainer, successPulseStyle]}>
            <Text style={[styles.successText, { color: activeBoss.themeColor }]}>SYSTEM COMPROMISED</Text>
            <Text style={[styles.scrappedText, { color: '#FFF' }]}>{activeBoss.name} HAS FALLEN</Text>
            <Text style={[styles.finalScoreText, { color: activeBoss.themeColor }]} numberOfLines={1}>Secured 💎 {formatNumber(runDiamondsEarned)} to Vault</Text>
            <Text style={[styles.finalScoreText, { color: activeBoss.themeColor }]} numberOfLines={1}>Transferred ${formatNumber(score)} to Bank</Text>
            {trophy && <Text style={styles.scrappedText}>Trophy pointer {trophy.name} is in the shop</Text>}
<View style={{ width: '100%', paddingHorizontal: 28, marginTop: 10 }}><Button label="RETURN TO MENU" color={activeBoss.themeColor} disabled={!bossWinReady} onPress={goHome} /></View>
          </Animated.View>
        )}

        {gameState === 'CASHED_OUT' && (
          <View style={styles.panel}>
            <Loot amount={isDiamondWorld ? runDiamondsEarned : score} isDiamonds={isDiamondWorld} isSkipped={isWinSkipped} />
            <Text style={styles.lootStats} numberOfLines={1}>
              Combo {runMaxCombo}, multiplier x{formatNumber(multiplier)}{!isDiamondWorld && runDiamondsEarned > 0 ? `, ${formatNumber(runDiamondsEarned)} ${runDiamondsEarned === 1 ? 'diamond' : 'diamonds'}` : ''}
            </Text>
            {isCapturing ? (
              <Text style={styles.shareLine}>TAP HEIST</Text>
            ) : (
              <>
                <Button label="NEXT HEIST" color={COLORS.gold} onPress={startGame} />
                <Button label="Share this heist" color="#FFFFFF" outline small onPress={handleShareResult} />
                <LinkRow color="#FFFFFF" onShop={() => router.push('/shop')} onMenu={goHome} />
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
                  : `You keep $${formatNumber(consolationPrize)} of your loot`}
            </Text>
            <Text style={[styles.endText, { color: activeWorld.textPrimary, opacity: 0.75, marginTop: -8 }]}>Best combo {runMaxCombo}</Text>
            <Button label="RETRY" color={COLORS.target} onPress={startGame} />
            <LinkRow color={activeWorld.textPrimary} onShop={() => router.push('/shop')} onMenu={goHome} />
          </View>
        )}
      </View>

      {introStep !== null && introStep < 3 && gameState === 'START' && (
        <View style={styles.introOverlay}>
          <View style={styles.introCard}>
            <Text style={styles.introTitle}>{CORE_TUTORIAL_STEPS[introStep].title}</Text>
            <Text style={styles.introText}>{CORE_TUTORIAL_STEPS[introStep].text}</Text>
            <Text style={styles.introProgress}>{introStep + 1} / 3</Text>
            <TouchableOpacity onPress={advanceIntro} style={styles.introButton}><Text style={styles.introButtonText}>{introStep < 2 ? 'NEXT' : 'START HEIST'}</Text></TouchableOpacity>
          </View>
        </View>
      )}

      {dailyModal.visible && gameState === 'START' && introStep !== null && introStep >= 3 && (
        <View style={styles.introOverlay}>
          <View style={[styles.introCard, { borderColor: '#FFCC00' }]}>
            <Text style={[styles.introTitle, { color: '#FFCC00' }]}>DAILY BONUS</Text>
            <Text style={styles.introText}>Day {dailyModal.streak} streak! Claim +${formatNumber(dailyModal.cash)}{dailyModal.diamonds > 0 ? ` and 💎 ${dailyModal.diamonds}` : ''}.</Text>
            <TouchableOpacity onPress={handleClaimDaily} style={[styles.introButton, { backgroundColor: '#FFCC00' }]}><Text style={[styles.introButtonText, { color: '#000' }]}>CLAIM</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setDailyModal((m: any) => ({ ...m, visible: false }))} style={styles.introSkip}><Text style={styles.introSkipText}>Later</Text></TouchableOpacity>
          </View>
        </View>
      )}

      {rankUpModal && ['START', 'CASHED_OUT', 'GAMEOVER', 'BOSS_DEFEATED'].includes(gameState) && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { borderColor: '#00FF66', padding: 25 }]}>
            <Text style={[styles.modalTitle, { color: '#00FF66' }]}>RANK UP!</Text>
            <Text style={styles.modalText}>Your new hacker title is:</Text>
            <Text style={{ fontSize: 24, fontFamily: FONT.bold, color: '#00FFFF', marginVertical: 10, textAlign: 'center' }}>{rankUpModal.rank}</Text>
            
            {(rankUpModal.cashReward > 0 || rankUpModal.diamondReward > 0) && (
              <View style={{ backgroundColor: 'rgba(0,255,102,0.1)', padding: 12, borderRadius: 10, marginBottom: 20, width: '100%', alignItems: 'center', borderWidth: 1, borderColor: '#00FF66' }}>
                <Text style={{ color: '#FFF', fontSize: 12, fontFamily: FONT.semibold, marginBottom: 5 }}>PROMOTION BONUS</Text>
                {rankUpModal.cashReward > 0 && (
                  <Text style={{ color: '#00FF66', fontSize: 20, fontFamily: FONT.bold }}>
                    +${formatNumber(rankUpModal.cashReward)}
                  </Text>
                )}
                {rankUpModal.diamondReward > 0 && (
                  <Text style={{ color: '#00FFFF', fontSize: 20, fontFamily: FONT.bold }}>
                    +💎 {formatNumber(rankUpModal.diamondReward)}
                  </Text>
                )}
              </View>
            )}

            <TouchableOpacity onPress={() => setRankUpModal(null)} style={[styles.dangerButton, { backgroundColor: '#00FF66' }]}>
              <Text style={[styles.dangerButtonText, { color: '#000' }]}>CLAIM & CONTINUE</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {firewallWarning && (gameState === 'PLAYING' || gameState === 'BOSS_BATTLE') && (
        <View style={styles.scrambleOverlay} pointerEvents="none">
          <View style={styles.scrambleBox}>
            <Text style={styles.scrambleText}>{firewallWarning}</Text>
          </View>
        </View>
      )}
    </>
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

function LinkRow({ color, onShop, onMenu }: { color: string; onShop: () => void; onMenu: () => void }) {
  return (
    <View style={styles.linkRow}>
      <TouchableOpacity accessibilityRole="button" onPress={onShop} style={styles.link}><Text style={[styles.linkText, { color }]}>Shop</Text></TouchableOpacity>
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
  
  
  gameOverContainer: { alignItems: 'center', width: '100%' },
  gameOverText: { fontSize: 32, fontFamily: FONT.bold, textAlign: 'center' },
  successText: { fontSize: 26, color: '#00FF66', fontFamily: FONT.bold, letterSpacing: 2, textAlign: 'center' },
  scrappedText: { fontSize: 13, color: '#FFCC00', marginTop: 5, marginBottom: 8, fontFamily: FONT.semibold, textAlign: 'center' },
  finalScoreText: { fontSize: 14, marginTop: 5, marginBottom: 8 },
  
  tutorialContainer: { alignItems: 'center', backgroundColor: 'rgba(0, 255, 255, 0.1)', padding: 20, borderRadius: 20, borderWidth: 2, borderColor: '#00FFFF', width: '85%' },
  tutorialTitle: { fontSize: 16, color: '#00FFFF', fontFamily: FONT.bold, marginBottom: 10, textAlign: 'center' },
  tutorialText: { color: '#FFF', fontSize: 13, textAlign: 'center', marginBottom: 20 },
  tutorialTap: { color: '#FFCC00', fontSize: 14, fontFamily: FONT.semibold, letterSpacing: 1 },
  
  introOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.88)', justifyContent: 'center', alignItems: 'center', zIndex: 200, padding: 24 },
  introCard: { width: '100%', maxWidth: 340, backgroundColor: '#111', borderWidth: 2, borderColor: '#00FF66', borderRadius: 20, padding: 24, alignItems: 'center' },
  introTitle: { fontSize: 18, color: '#00FF66', fontFamily: FONT.bold, marginBottom: 12, textAlign: 'center', letterSpacing: 1 },
  introText: { color: '#FFF', fontSize: 14, textAlign: 'center', lineHeight: 22, marginBottom: 16 },
  introProgress: { color: '#666', fontSize: 12, fontFamily: FONT.semibold, marginBottom: 16 },
  introButton: { backgroundColor: '#00FF66', paddingVertical: 14, paddingHorizontal: 32, borderRadius: 28, width: '100%', alignItems: 'center' },
  introButtonText: { color: '#0A0A0A', fontFamily: FONT.bold, fontSize: 15 },
  introSkip: { marginTop: 14 },
  introSkipText: { color: '#666', fontSize: 13, fontFamily: FONT.semibold },
  
  modalOverlay: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', zIndex: 100 },
  modalContent: { width: '80%', backgroundColor: '#111', borderWidth: 2, borderColor: '#FF3B30', padding: 25, borderRadius: 20, alignItems: 'center' },
  modalTitle: { fontSize: 24, color: '#FF3B30', fontFamily: FONT.bold, letterSpacing: 2, marginBottom: 10 },
  modalText: { color: '#FFF', fontSize: 16, textAlign: 'center', marginBottom: 5 },
  dangerButton: { backgroundColor: '#FF3B30', paddingVertical: 15, borderRadius: 30, width: '100%', alignItems: 'center' },
  dangerButtonText: { color: '#FFF', fontFamily: FONT.bold, fontSize: 15 },

  scrambleOverlay: { position: 'absolute', top: '25%', width: '100%', alignItems: 'center', zIndex: 150 },
  scrambleBox: { backgroundColor: 'rgba(255, 0, 0, 0.15)', borderWidth: 2, borderColor: '#FF3B30', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12 },
  scrambleText: { color: '#FF3B30', fontSize: 20, fontFamily: FONT.bold, letterSpacing: 2, textAlign: 'center', textShadowColor: '#FF3B30', textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 10 }
});