import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  isAdminAuthenticated,
} from '@/lib/adminAuth';

// In-memory rate limiting for brute-force protection
const failedAttempts = new Map<string, { count: number; lastAttempt: number }>();

function safePasswordMatch(input: string, expected: string): boolean {
  const inputHash = crypto.createHash('sha256').update(input).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(inputHash, expectedHash);
}

export async function GET(req: NextRequest) {
  const authenticated = isAdminAuthenticated(req);
  return NextResponse.json({ authenticated }, { status: authenticated ? 200 : 401 });
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const now = Date.now();

    // Check rate limit: max 5 failed attempts in 5 minutes
    const record = failedAttempts.get(ip);
    if (record && record.count >= 5 && now - record.lastAttempt < 5 * 60 * 1000) {
      const waitMinutes = Math.ceil((5 * 60 * 1000 - (now - record.lastAttempt)) / 60000);
      return NextResponse.json(
        { error: `Too many failed attempts. Please wait ${waitMinutes} minute(s) before trying again.` },
        { status: 429 }
      );
    }

    const { password } = await req.json();
    const correctPassword = process.env.ADMIN_PASSWORD;

    if (!correctPassword) {
      console.error('ADMIN_PASSWORD environment variable is not configured.');
      return NextResponse.json(
        { error: 'Admin authentication is not configured on the server.' },
        { status: 500 }
      );
    }

    if (!password || typeof password !== 'string') {
      return NextResponse.json({ error: 'Password is required' }, { status: 400 });
    }

    const isMatch = safePasswordMatch(password.trim(), correctPassword);

    if (!isMatch) {
      const currentCount = (record?.count || 0) + 1;
      failedAttempts.set(ip, { count: currentCount, lastAttempt: now });
      return NextResponse.json(
        { error: `Invalid password. Attempt ${currentCount} of 5.` },
        { status: 401 }
      );
    }

    // Clear failed attempts upon success
    failedAttempts.delete(ip);

    // Generate HMAC-signed session token
    const token = createAdminSessionToken();

    const res = NextResponse.json({
      success: true,
      message: 'Authenticated successfully',
    });

    // Set HttpOnly secure cookie
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return res;
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : String(error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ success: true, message: 'Logged out' });
  res.cookies.delete(ADMIN_COOKIE_NAME);
  return res;
}
