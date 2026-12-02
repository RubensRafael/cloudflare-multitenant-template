import { beforeEach, describe, expect, it, vi } from 'vitest';

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock('resend', () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { RESEND_DUMMY_API_KEY, sendEmailResetPassword } from '../../src/server/lib/email';

describe('sendEmailResetPassword', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    sendMock.mockReset();
  });

  it('treats the local no-op as a success', async () => {
    await expect(
      sendEmailResetPassword(
        RESEND_DUMMY_API_KEY,
        'Starter <onboarding@resend.dev>',
        'destination@starter.test',
        'http://localhost:5173/reset-password?token=token',
      ),
    ).resolves.toEqual({ success: true });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it('returns success when Resend accepts the send', async () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    sendMock.mockResolvedValueOnce({ data: { id: 'email-id' }, error: null });

    await expect(
      sendEmailResetPassword(
        're_123',
        'Starter <onboarding@resend.dev>',
        'destination@starter.test',
        'https://app.example.com/reset-password?token=token',
        'set-password-hash',
      ),
    ).resolves.toEqual({ success: true });

    expect(sendMock).toHaveBeenCalledWith(expect.any(Object), {
      idempotencyKey: 'set-password-hash',
    });
    expect(logSpy).toHaveBeenCalledWith('Email send result:', JSON.stringify({ id: 'email-id' }));
    expect(logSpy).toHaveBeenCalledWith('Email send error:', JSON.stringify(null));
  });

  it('converts an error returned by Resend into a failure result', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    sendMock.mockResolvedValueOnce({ data: null, error: { message: 'rejected' } });

    await expect(
      sendEmailResetPassword(
        're_123',
        'Starter <onboarding@resend.dev>',
        'destination@starter.test',
        'https://app.example.com/reset-password?token=token',
      ),
    ).resolves.toEqual({ success: false });
  });

  it('converts SDK exceptions into a failure result', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const sdkError = new Error('transport failure');
    sendMock.mockRejectedValueOnce(sdkError);

    await expect(
      sendEmailResetPassword(
        're_123',
        'Starter <onboarding@resend.dev>',
        'destination@starter.test',
        'https://app.example.com/reset-password?token=token',
      ),
    ).resolves.toEqual({ success: false });
    expect(errorSpy).toHaveBeenCalledWith('Email send error:', sdkError);
  });
});
