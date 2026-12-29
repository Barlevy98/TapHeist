import { Platform } from 'react-native';
import { TestIds } from 'react-native-google-mobile-ads';

// Android is in closed testing: its testers play every day and must never see or tap a real ad.
// Before the public launch, set this to false and give Android its own interstitial ID below.
const ANDROID_TEST_ADS = true;

const useTestAds = __DEV__ || (Platform.OS === 'android' && ANDROID_TEST_ADS);

export const REWARDED_AD_ID = useTestAds
  ? TestIds.REWARDED
  : (Platform.OS === 'ios' ? 'ca-app-pub-9244809721385064/8775411934' : 'ca-app-pub-9244809721385064/5943204821');

export const INTERSTITIAL_AD_ID = useTestAds
  ? TestIds.INTERSTITIAL
  : 'ca-app-pub-9244809721385064/1265725642'; // The iPhone one. Android still needs its own.
