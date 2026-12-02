import { Resend } from 'resend';

/** Skeleton: with `RESEND_DUMMY_API_KEY` (dev) it never calls the API; the token still goes to `console.log` in `requestReset`. */

const RESEND_TEMPLATE_ID_RESET_PASSWORD = 'reset-password';

export const RESEND_DUMMY_API_KEY = 'dummy-dev-does-not-call-resend';

export interface ResultEnvioEmail {
  success: boolean;
}

export async function sendEmailResetPassword(
  apiKey: string,
  from: string,
  recipient: string,
  link: string,
  idempotencyKey?: string,
): Promise<ResultEnvioEmail> {
  if (apiKey === RESEND_DUMMY_API_KEY) {
    return { success: true };
  }

  try {
    const resend = new Resend(apiKey);

    const result = await resend.emails.send(
      {
        from,
        to: recipient,
        subject: 'Password reset',
        template: {
          id: RESEND_TEMPLATE_ID_RESET_PASSWORD,
          variables: { link },
        },
      },
      idempotencyKey ? { idempotencyKey } : undefined,
    );

    console.log('Email send result:', JSON.stringify(result.data));
    console.log('Email send error:', JSON.stringify(result.error));

    return { success: result.error === null };
  } catch (error) {
    console.error('Email send error:', error);
    return { success: false };
  }
}
