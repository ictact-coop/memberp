import { NextResponse } from "next/server";
import { requestPasswordSetupLink } from "@/lib/auth/login";
import { checkRateLimit } from "@/lib/rate-limit";
import { PASSWORD_LOGIN_RATE_LIMIT } from "@/lib/auth/config";

export async function POST(request: Request) {
  const formData = await request.formData();
  const email = formData.get("email");

  if (typeof email !== "string" || !email.includes("@")) {
    return NextResponse.redirect(new URL("/login/password-setup?error=invalid_email", request.url));
  }
  const normalizedEmail = email.trim().toLowerCase();

  // 계정 존재 여부와 무관하게 같은 이메일 문자열 자체로 제한한다 — requestLoginLink와
  // 같은 이유.
  const allowed = await checkRateLimit("password_setup_request", normalizedEmail, PASSWORD_LOGIN_RATE_LIMIT);
  if (!allowed) {
    return NextResponse.redirect(new URL("/login/password-setup?error=rate_limited", request.url));
  }

  await requestPasswordSetupLink(normalizedEmail);

  const redirectUrl = new URL("/login/password-setup/check-email", request.url);
  redirectUrl.searchParams.set("email", normalizedEmail);
  return NextResponse.redirect(redirectUrl);
}
