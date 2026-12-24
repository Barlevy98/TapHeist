// Ads that never load.
const makeAd = () => ({ addAdEventListener: () => () => {}, addAdEventsListener: () => () => {}, load() {}, show() {}, loaded: false });
export const RewardedAd = { createForAdRequest: makeAd };
export const InterstitialAd = { createForAdRequest: makeAd };
export const RewardedAdEventType = { LOADED: 'loaded', EARNED_REWARD: 'earned' };
export const AdEventType = { LOADED: 'loaded', CLOSED: 'closed', ERROR: 'error' };
export const TestIds = {};
export const MaxAdContentRating = { G: 'G' };
export default () => ({ setRequestConfiguration: async () => {}, initialize: async () => {} });
