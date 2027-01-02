const ERROR_MESSAGES: Record<string, string> = {
  invalid_email: "올바른 이메일 주소를 입력하세요.",
  invalid_token: "링크가 만료되었거나 이미 사용되었습니다. 다시 요청하세요.",
  rate_limited: "너무 여러 번 요청했습니다. 잠시 후 다시 시도하세요.",
  password_too_short: "비밀번호는 10자 이상이어야 합니다.",
  password_mismatch: "입력한 두 비밀번호가 서로 다릅니다.",
};

// 토큰이 없으면 "이메일로 링크 받기" 폼을, 있으면 그 링크로 "새 비밀번호
// 설정" 폼을 보여준다 — 로그인 페이지(/login)가 토큰 유무로 화면을 가르는
// 것과 같은 방식.
export default async function PasswordSetupPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  const errorMessage = error ? ERROR_MESSAGES[error] : undefined;

  if (token) {
    return (
      <section>
        <h1 style={{ fontSize: 20 }}>새 비밀번호 설정</h1>
        <p style={{ color: "var(--color-text-muted)" }}>
          앞으로 로그인에 쓸 비밀번호를 입력하세요. 10자 이상이어야 합니다.
        </p>
        {errorMessage && <p style={{ color: "var(--color-danger)" }}>{errorMessage}</p>}
        <form method="POST" action="/api/auth/password-setup/confirm" className="card">
          <input type="hidden" name="token" value={token} />
          <label htmlFor="password" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            새 비밀번호
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />
          <label htmlFor="passwordConfirm" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
            새 비밀번호 확인
          </label>
          <input
            id="passwordConfirm"
            name="passwordConfirm"
            type="password"
            required
            minLength={10}
            autoComplete="new-password"
            style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
          />
          <button type="submit" style={{ padding: "10px 16px", fontSize: 16, width: "100%" }}>
            비밀번호 설정
          </button>
        </form>
      </section>
    );
  }

  return (
    <section>
      <h1 style={{ fontSize: 20 }}>비밀번호 설정·재설정</h1>
      <p style={{ color: "var(--color-text-muted)" }}>
        계정의 이메일 주소로 비밀번호 설정 링크를 보내드립니다. (시스템 관리자 계정은
        이 방법을 쓰지 않고 계속 로그인 링크로만 들어옵니다.)
      </p>
      {errorMessage && <p style={{ color: "var(--color-danger)" }}>{errorMessage}</p>}
      <form method="POST" action="/api/auth/password-setup/request" className="card">
        <label htmlFor="email" style={{ display: "block", fontSize: 14, marginBottom: 4 }}>
          이메일
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          style={{ width: "100%", padding: 10, fontSize: 16, marginBottom: 12 }}
        />
        <button type="submit" style={{ padding: "10px 16px", fontSize: 16, width: "100%" }}>
          설정 링크 받기
        </button>
      </form>
      <p style={{ fontSize: 12, color: "var(--color-text-faint)" }}>
        <a href="/login">로그인으로 돌아가기</a>
      </p>
    </section>
  );
}
