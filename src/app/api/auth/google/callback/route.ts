import { cookies } from 'next/headers.js';
import { NextResponse } from 'next/server.js';
import {
  getAppBaseUrl,
  GOOGLE_STATE_COOKIE_NAME,
  isGoogleOAuthConfigured,
  setSessionCookie,
  upsertGoogleUser,
} from '../../../../../features/auth/session.ts';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const baseUrl = getAppBaseUrl(request.url);
  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(`${baseUrl}/login?error=google_not_configured`);
  }

  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE_NAME)?.value;

  if (!code || !state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${baseUrl}/login?error=google_invalid_state`);
  }

  try {
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: `${baseUrl}/api/auth/google/callback`,
        grant_type: 'authorization_code',
      }),
    });
    if (!tokenRes.ok) {
      return NextResponse.redirect(`${baseUrl}/login?error=google_token_failed`);
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${baseUrl}/login?error=google_token_failed`);
    }

    const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!userInfoRes.ok) {
      return NextResponse.redirect(`${baseUrl}/login?error=google_profile_failed`);
    }
    const profile = (await userInfoRes.json()) as {
      id?: string;
      email?: string;
      name?: string;
      picture?: string;
      verified_email?: boolean;
    };
    // An unverified email must never be linked to an existing account with the same address.
    if (!profile.id || !profile.email || profile.verified_email !== true) {
      return NextResponse.redirect(`${baseUrl}/login?error=google_profile_failed`);
    }

    const { session } = await upsertGoogleUser({
      googleId: profile.id,
      email: profile.email,
      name: profile.name || profile.email.split('@')[0] || 'Usuario',
      avatarUrl: profile.picture ?? null,
    });

    const response = NextResponse.redirect(`${baseUrl}/`);
    setSessionCookie(response, session.token, session.expiresAt);
    response.cookies.set(GOOGLE_STATE_COOKIE_NAME, '', { path: '/', maxAge: 0 });
    return response;
  } catch {
    return NextResponse.redirect(`${baseUrl}/login?error=google_error`);
  }
}
