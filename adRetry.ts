import { AdEventType, InterstitialAd, RewardedAd } from 'react-native-google-mobile-ads';

const BASE_DELAY_MS = 5000;
const MAX_DELAY_MS = 5 * 60 * 1000;

// Loads the ad again after a failed load, doubling the wait each time. Returns a cleanup function.
export function retryAdLoads(ad: RewardedAd | InterstitialAd): () => void {
  let failures = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const unsubscribe = (ad as InterstitialAd).addAdEventsListener(({ type }) => {
    if (type === AdEventType.ERROR) {
      const delay = Math.min(MAX_DELAY_MS, BASE_DELAY_MS * 2 ** failures);
      failures += 1;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => ad.load(), delay);
    } else if (ad.loaded) {
      failures = 0;
    }
  });

  return () => {
    unsubscribe();
    if (timer) clearTimeout(timer);
  };
}
