import { NextResponse } from "next/server";
import { confirmPasswordSetup } from "@/lib/auth/login";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/config";

export async function POST(request: Request) {
  const formData = await request.formData();
  const token = formData.get("token");
  const password = formData.get("password");
  const passwordConfirm = formData.get("passwordConfirm");

  if (typeof token !== "string" || !token) {
    return NextResponse.redirect(new URL("/login/password-setup?error=invalid_token", request.url));
  }
  const tokenUrl = new URL("/login/password-setup", request.url);
  tokenUrl.searchParams.set("token", token);

  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    tokenUrl.searchParams.set("error", "password_too_short");
    return NextResponse.redirect(tokenUrl);
  }
  if (password !== passwordConfirm) {
    tokenUrl.searchParams.set("error", "password_mismatch");
    return NextResponse.redirect(tokenUrl);
  }

  const result = await confirmPasswordSetup(token, password);
  switch (result.outcome) {
    case "invalid":
      return NextResponse.redirect(new URL("/login/password-setup?error=invalid_token", request.url));
    case "needs_totp_setup":
      return NextResponse.redirect(new URL("/login/totp/setup", request.url));
    case "needs_totp_code":
      return NextResponse.redirect(new URL("/login/totp", request.url));
    case "success":
      return NextResponse.redirect(new URL("/", request.url));
  }
}
