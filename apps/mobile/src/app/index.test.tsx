import { render, waitFor } from '@testing-library/react-native';
import { Redirect } from 'expo-router';
import { hasCurrentRecordingConsent } from '@/services/recording-consent';
import IndexRoute from './index';

jest.mock('expo-router', () => ({ Redirect: jest.fn(() => null) }));
jest.mock('@/services/recording-consent', () => ({ hasCurrentRecordingConsent: jest.fn() }));
jest.mock('@/theme/use-app-theme', () => ({
  useAppTheme: () => ({ colors: { accent: '#245A48', background: '#FFFFFF', muted: '#66766E' } }),
}));

describe('IndexRoute', () => {
  beforeEach(() => jest.clearAllMocks());

  it('routes a first-time user to the consent disclosure', async () => {
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(false);
    render(<IndexRoute />);
    await waitFor(() => expect((Redirect as jest.Mock).mock.calls[0]?.[0]).toEqual(expect.objectContaining({ href: '/consent' })));
  });

  it('routes a returning consented user to the session screen', async () => {
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(true);
    render(<IndexRoute />);
    await waitFor(() => expect((Redirect as jest.Mock).mock.calls[0]?.[0]).toEqual(expect.objectContaining({ href: '/session' })));
  });

  it('fails closed and shows consent when stored consent cannot be read', async () => {
    (hasCurrentRecordingConsent as jest.Mock).mockRejectedValue(new Error('Secure storage unavailable'));
    render(<IndexRoute />);
    await waitFor(() => expect(Redirect).toHaveBeenCalledWith(expect.objectContaining({ href: '/consent' }), undefined));
  });
});
