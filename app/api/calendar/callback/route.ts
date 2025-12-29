import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForToken } from "@/lib/google-calendar";
import { cookies } from "next/headers";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get("code");

    if (!code) {
      return NextResponse.redirect(new URL("/calendar?error=no_code", request.url));
    }

    const redirectUri = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/calendar/callback`;
    const tokens = await exchangeCodeForToken(code, redirectUri);

    // Store tokens in cookies (in production, use encrypted database)
    const cookieStore = await cookies();
    cookieStore.set("google_access_token", tokens.access_token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: tokens.expires_in,
    });

    if (tokens.refresh_token) {
      cookieStore.set("google_refresh_token", tokens.refresh_token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        maxAge: 60 * 60 * 24 * 365, // 1 year
      });
    }

    return NextResponse.redirect(new URL("/calendar", request.url));
  } catch (error) {
    console.error("Error in calendar callback:", error);
    return NextResponse.redirect(new URL("/calendar?error=auth_failed", request.url));
  }
}
