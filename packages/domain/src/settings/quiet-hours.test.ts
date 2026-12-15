import { formatMinuteOfDay, parseClockTime } from './quiet-hours';

describe('quiet hours clock helpers', () => {
  it('round-trips every minute of the day', () => {
    for (let minute = 0; minute < 1440; minute += 1) {
      expect(parseClockTime(formatMinuteOfDay(minute))).toBe(minute);
    }
  });
  it('rejects invalid input instead of guessing', () => {
    for (const bad of ['', '24:00', '12:60', '7', '07:5', 'aa:bb', '12:30pm']) expect(parseClockTime(bad)).toBeNull();
  });
  it('accepts a single-digit hour', () => {
    expect(parseClockTime('7:30')).toBe(450);
  });
  it('refuses out-of-range minutes when formatting', () => {
    expect(() => formatMinuteOfDay(1440)).toThrow();
  });
});
