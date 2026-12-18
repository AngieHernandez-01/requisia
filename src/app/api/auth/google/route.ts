import { NextResponse } from 'next/server.js';
import { generateSessionToken } from '../../../../features/auth/crypto.ts';
import {
  getAppBaseUrl,
  GOOGLE_STATE_COOKIE_NAME,
  isGoogleOAuthConfigured,
} from '../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const baseUrl = getAppBaseUrl(request.url);
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${baseUrl}/login?error=google_not_configured`);
  }

  const state = generateSessionToken();
  const redirectUri = `${baseUrl}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
    redirect_uri: redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  });

  const response = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  response.cookies.set(GOOGLE_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 600,
  });
  return response;
}
