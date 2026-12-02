import { app, testEnv } from './setup';

function extractCookie(response: Response): string {
  const setCookie = response.headers.get('set-cookie');
  if (!setCookie) {
    throw new Error('Login response without Set-Cookie.');
  }
  return setCookie.split(';')[0];
}

export async function getCookie(email: string, password: string): Promise<string> {
  return getCookieForHost(null, email, password);
}

/** Like `getCookie`, against an explicit host (to sign in to a second tenant). */
export async function getCookieForHost(
  host: string | null,
  email: string,
  password: string,
): Promise<string> {
  const url = host ? `http://${host}/api/auth/login` : '/api/auth/login';
  const response = await app.request(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    },
    testEnv,
  );
  return extractCookie(response);
}

export function authHeader(cookie: string): { cookie: string } {
  return { cookie };
}
