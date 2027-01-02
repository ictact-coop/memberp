import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requestLoginLink, attemptPasswordLogin } from "@/lib/auth/login";
import { hasAnyRole } from "@/lib/auth/roles";
import { checkRateLimit } from "@/lib/rate-limit";
import { LOGIN_REQUEST_RATE_LIMIT, PASSWORD_LOGIN_RATE_LIMIT } from "@/lib/auth/config";

// 시스템 관리자(SYSTEM_ADMIN)만 예전처럼 이메일 로그인 링크를 쓰고, 그 밖의
// 모든 역할은 이메일+비밀번호로 로그인한다(docs "비밀번호 로그인" 절 참고).
// 한 폼에서 이메일로 먼저 그 계정이 시스템 관리자인지 가늠해 갈라 보낸다 —
// 계정이 없는 이메일은 시스템 관리자가 아닌 쪽과 똑같이 취급한다.
export async function POST(request: Request) {
  const formData = await request.formData();
  const emailRaw = formData.get("email");
  const password = formData.get("password");

  if (typeof emailRaw !== "string" || !emailRaw.includes("@")) {
    return NextResponse.redirect(new URL("/login?error=invalid_email", request.url));
  }
  const email = emailRaw.trim().toLowerCase();

  const account = await prisma.account.findUnique({ where: { email }, select: { id: true } });
  const isSystemAdmin = account ? await hasAnyRole(account.id, ["SYSTEM_ADMIN"]) : false;

  if (isSystemAdmin) {
    // 계정 존재 여부와 무관하게 같은 이메일 문자열 자체로 제한한다 — 계정이 없는
    // 주소도 똑같이 걸려야 "이 이메일은 계정이 있다/없다"가 새어나가지 않는다.
    const allowed = await checkRateLimit("login_request", email, LOGIN_REQUEST_RATE_LIMIT);
    if (!allowed) {
      return NextResponse.redirect(new URL("/login?error=rate_limited", request.url));
    }
    await requestLoginLink(email);
    const redirectUrl = new URL("/login/check-email", request.url);
    redirectUrl.searchParams.set("email", email);
    return NextResponse.redirect(redirectUrl);
  }

  if (typeof password !== "string" || !password) {
    return NextResponse.redirect(new URL("/login?error=invalid_credentials", request.url));
  }

  const allowed = await checkRateLimit("password_login", email, PASSWORD_LOGIN_RATE_LIMIT);
  if (!allowed) {
    return NextResponse.redirect(new URL("/login?error=rate_limited", request.url));
  }

  const result = await attemptPasswordLogin(email, password);
  switch (result.outcome) {
    case "invalid":
      return NextResponse.redirect(new URL("/login?error=invalid_credentials", request.url));
    case "needs_totp_setup":
      return NextResponse.redirect(new URL("/login/totp/setup", request.url));
    case "needs_totp_code":
      return NextResponse.redirect(new URL("/login/totp", request.url));
    case "success":
      return NextResponse.redirect(new URL("/", request.url));
  }
}
