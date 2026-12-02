import { getInitialRoute } from './index';

describe('initial consent route', () => {
  it('routes a first-time user to the consent disclosure', () => {
    expect(getInitialRoute(false)).toBe('/consent');
  });

  it('routes a returning consented user to the session screen', () => {
    expect(getInitialRoute(true)).toBe('/session');
  });
});
