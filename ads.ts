import mobileAds, { InterstitialAd, MaxAdContentRating, RewardedAd } from 'react-native-google-mobile-ads';
import { pauseMusic, resumeMusic } from './sound';

export const GAMES_BETWEEN_ADS = 5;

let ready: Promise<boolean> | null = null;

// Child-safe settings must be in place before the first ad request. If they fail, no ad is loaded.
export function prepareAds(): Promise<boolean> {
  ready ??= mobileAds()
    .setRequestConfiguration({
      maxAdContentRating: MaxAdContentRating.G,
      // Google asks not to combine this with tagForUnderAgeOfConsent. This one is the stricter and wins.
      tagForChildDirectedTreatment: true,
    })
    .then(() => mobileAds().initialize())
    .then(() => true)
    .catch((e) => {
      console.log('Ads are off', e);
      ready = null;
      return false;
    });
  return ready;
}

export async function loadAd(ad: RewardedAd | InterstitialAd) {
  if ((await prepareAds()) && !ad.loaded) ad.load();
}

// The music stops for the ad. Whoever shows the ad calls resumeMusic when it closes.
export async function showAd(ad: RewardedAd | InterstitialAd) {
  pauseMusic();
  try {
    await ad.show();
  } catch (e) {
    resumeMusic();
    throw e;
  }
}
