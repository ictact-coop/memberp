import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { sendLoginEmail, sendPasswordSetupEmail } from "@/lib/email/resend";
import { generateToken, hashToken } from "./crypto";
import { hashPassword, verifyPassword } from "./password";
import { createSession } from "./session";
import { hasAnyRole } from "./roles";
import { ELEVATED_ROLES, LOGIN_TOKEN_TTL_MINUTES, getBaseUrl } from "./config";

export async function requestLoginLink(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  const account = await prisma.account.findUnique({ where: { email } });

  // 계정이 없거나 활성 상태가 아니어도 겉으로는 성공한 것과 똑같이 동작한다 —
  // 이메일 등록 여부를 외부에 노출하지 않기 위함이다.
  if (!account || account.status !== "ACTIVE") {
    return;
  }

  const headerList = await headers();
  const rawToken = generateToken();
  await prisma.loginToken.create({
    data: {
      accountId: account.id,
      tokenHash: hashToken(rawToken),
      expiresAt: new Date(Date.now() + LOGIN_TOKEN_TTL_MINUTES * 60 * 1000),
      requestedIp: headerList.get("x-forwarded-for") ?? undefined,
      requestedUserAgent: headerList.get("user-agent") ?? undefined,
    },
  });

  const verifyUrl = new URL("/api/auth/verify", getBaseUrl());
  verifyUrl.searchParams.set("token", rawToken);
  await sendLoginEmail(email, verifyUrl.toString());
}

export type ConsumeLoginTokenResult =
  | { outcome: "invalid" }
  | { outcome: "needs_totp_setup" }
  | { outcome: "needs_totp_code" }
  | { outcome: "success" };

export async function consumeLoginToken(rawToken: string): Promise<ConsumeLoginTokenResult> {
  const loginToken = await prisma.loginToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { account: true },
  });

  if (!loginToken || loginToken.consumedAt || loginToken.expiresAt < new Date()) {
    return { outcome: "invalid" };
  }
  if (loginToken.account.status !== "ACTIVE") {
    return { outcome: "invalid" };
  }

  await prisma.loginToken.update({
    where: { id: loginToken.id },
    data: { consumedAt: new Date() },
  });

  const requiresTotp = await hasAnyRole(loginToken.accountId, ELEVATED_ROLES);
  const hasTotpEnrolled = loginToken.account.totpEnabledAt !== null;

  const headerList = await headers();
  await createSession({
    accountId: loginToken.accountId,
    pendingSecondFactor: requiresTotp,
    userAgent: headerList.get("user-agent"),
    ipAddress: headerList.get("x-forwarded-for"),
  });
  await prisma.account.update({
    where: { id: loginToken.accountId },
    data: { lastLoginAt: new Date() },
  });

  if (!requiresTotp) return { outcome: "success" };
  return hasTotpEnrolled ? { outcome: "needs_totp_code" } : { outcome: "needs_totp_setup" };
}

// 시스템 관리자(SYSTEM_ADMIN)는 비밀번호를 쓰지 않고 계속 로그인 링크만 쓴다 —
// 다른 모든 역할의 기본 로그인 방식을 이메일+비밀번호로 바꾸면서 정한 예외다.
// /api/auth/login에서도 이메일만으로 먼저 이 역할인지 갈라 보내지만, 여기서도
// 한 번 더 막아 둔다(이 함수가 다른 경로로 직접 호출되더라도 뚫리지 않도록).
export async function attemptPasswordLogin(rawEmail: string, password: string): Promise<ConsumeLoginTokenResult> {
  const email = rawEmail.trim().toLowerCase();
  const account = await prisma.account.findUnique({ where: { email } });

  if (!account || account.status !== "ACTIVE" || !account.passwordHash) {
    return { outcome: "invalid" };
  }
  if (await hasAnyRole(account.id, ["SYSTEM_ADMIN"])) {
    return { outcome: "invalid" };
  }
  if (!(await verifyPassword(password, account.passwordHash))) {
    return { outcome: "invalid" };
  }

  const requiresTotp = await hasAnyRole(account.id, ELEVATED_ROLES);
  const hasTotpEnrolled = account.totpEnabledAt !== null;

  const headerList = await headers();
  await createSession({
    accountId: account.id,
    pendingSecondFactor: requiresTotp,
    userAgent: headerList.get("user-agent"),
    ipAddress: headerList.get("x-forwarded-for"),
  });
  await prisma.account.update({ where: { id: account.id }, data: { lastLoginAt: new Date() } });

  if (!requiresTotp) return { outcome: "success" };
  return hasTotpEnrolled ? { outcome: "needs_totp_code" } : { outcome: "needs_totp_setup" };
}

// 비밀번호를 처음 설정하거나(아직 아무도 passwordHash가 없다) 잊었을 때 쓰는 이메일
// 링크 — LoginToken을 그대로 재사용하되 purpose로 구분한다(로그인 링크가 비밀번호
// 설정에, 혹은 그 반대로 쓰이지 못하게).
export async function requestPasswordSetupLink(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  const account = await prisma.account.findUnique({ where: { email } });

  // 계정이 없거나 비활성이거나 시스템 관리자여도 겉으로는 성공한 것과 똑같이
  // 동작한다 — requestLoginLink와 같은 이유(이메일 등록 여부·역할을 노출하지 않음).
  if (!account || account.status !== "ACTIVE") {
    return;
  }
  if (await hasAnyRole(account.id, ["SYSTEM_ADMIN"])) {
    return;
  }

  const headerList = await headers();
  const rawToken = generateToken();
  await prisma.loginToken.create({
    data: {
      accountId: account.id,
      tokenHash: hashToken(rawToken),
      purpose: "PASSWORD_SETUP",
      expiresAt: new Date(Date.now() + LOGIN_TOKEN_TTL_MINUTES * 60 * 1000),
      requestedIp: headerList.get("x-forwarded-for") ?? undefined,
      requestedUserAgent: headerList.get("user-agent") ?? undefined,
    },
  });

  const setupUrl = new URL("/login/password-setup", getBaseUrl());
  setupUrl.searchParams.set("token", rawToken);
  await sendPasswordSetupEmail(email, setupUrl.toString());
}

// 새 비밀번호를 확정하고(설정이든 재설정이든 동일) 그 자리에서 바로 로그인까지
// 끝낸다 — consumeLoginToken과 같은 후속 처리(TOTP 분기·세션 생성)를 따른다.
export async function confirmPasswordSetup(rawToken: string, newPassword: string): Promise<ConsumeLoginTokenResult> {
  const loginToken = await prisma.loginToken.findUnique({
    where: { tokenHash: hashToken(rawToken) },
    include: { account: true },
  });

  if (
    !loginToken ||
    loginToken.purpose !== "PASSWORD_SETUP" ||
    loginToken.consumedAt ||
    loginToken.expiresAt < new Date()
  ) {
    return { outcome: "invalid" };
  }
  if (loginToken.account.status !== "ACTIVE") {
    return { outcome: "invalid" };
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.$transaction([
    prisma.loginToken.update({ where: { id: loginToken.id }, data: { consumedAt: new Date() } }),
    prisma.account.update({ where: { id: loginToken.accountId }, data: { passwordHash } }),
  ]);

  const requiresTotp = await hasAnyRole(loginToken.accountId, ELEVATED_ROLES);
  const hasTotpEnrolled = loginToken.account.totpEnabledAt !== null;

  const headerList = await headers();
  await createSession({
    accountId: loginToken.accountId,
    pendingSecondFactor: requiresTotp,
    userAgent: headerList.get("user-agent"),
    ipAddress: headerList.get("x-forwarded-for"),
  });
  await prisma.account.update({
    where: { id: loginToken.accountId },
    data: { lastLoginAt: new Date() },
  });

  if (!requiresTotp) return { outcome: "success" };
  return hasTotpEnrolled ? { outcome: "needs_totp_code" } : { outcome: "needs_totp_setup" };
}
