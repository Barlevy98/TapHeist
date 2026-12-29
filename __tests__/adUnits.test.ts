const load = (os: 'ios' | 'android') => {
  let units: typeof import('../adUnits');
  jest.isolateModules(() => {
    jest.doMock('react-native', () => ({ Platform: { OS: os } }));
    jest.doMock('react-native-google-mobile-ads', () => ({ TestIds: { REWARDED: 'test-rewarded', INTERSTITIAL: 'test-interstitial' } }));
    (globalThis as any).__DEV__ = false;
    units = require('../adUnits');
    (globalThis as any).__DEV__ = true;
  });
  return units!;
};

it('shows real ads on iPhone', () => {
  expect(load('ios').REWARDED_AD_ID).toBe('ca-app-pub-9244809721385064/8775411934');
  expect(load('ios').INTERSTITIAL_AD_ID).toBe('ca-app-pub-9244809721385064/1265725642');
});

it('shows only test ads to the Android testers', () => {
  expect(load('android').REWARDED_AD_ID).toBe('test-rewarded');
  expect(load('android').INTERSTITIAL_AD_ID).toBe('test-interstitial');
});
