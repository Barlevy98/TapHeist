import { retryAdLoads } from '../adRetry';
import appConfig from '../app.json';

jest.mock('react-native-google-mobile-ads', () => ({
  AdEventType: { LOADED: 'loaded', ERROR: 'error', CLOSED: 'closed' },
}));

const makeAd = () => {
  let listener: ((event: { type: string }) => void) | null = null;
  const ad = {
    loaded: false,
    load: jest.fn(),
    addAdEventsListener: (cb: any) => {
      listener = cb;
      return () => { listener = null; };
    },
    emit: (type: string) => {
      ad.loaded = type === 'loaded';
      listener?.({ type });
    },
  };
  return ad;
};

describe('retryAdLoads', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('retries with a growing delay and starts over after a successful load', () => {
    const ad = makeAd();
    retryAdLoads(ad as any);

    ad.emit('error');
    jest.advanceTimersByTime(4999);
    expect(ad.load).toHaveBeenCalledTimes(0);
    jest.advanceTimersByTime(1);
    expect(ad.load).toHaveBeenCalledTimes(1);

    ad.emit('error');
    jest.advanceTimersByTime(9999);
    expect(ad.load).toHaveBeenCalledTimes(1);
    jest.advanceTimersByTime(1);
    expect(ad.load).toHaveBeenCalledTimes(2);

    ad.emit('loaded');
    ad.emit('error');
    jest.advanceTimersByTime(5000);
    expect(ad.load).toHaveBeenCalledTimes(3);
  });

  it('stops retrying after cleanup', () => {
    const ad = makeAd();
    const stop = retryAdLoads(ad as any);
    ad.emit('error');
    stop();
    jest.advanceTimersByTime(600000);
    expect(ad.load).not.toHaveBeenCalled();
  });
});

it('does not ship a Google sample AdMob app ID', () => {
  expect(JSON.stringify(appConfig)).not.toContain('ca-app-pub-3940256099942544');
});
