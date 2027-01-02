import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback);
const KEY_LENGTH = 64;

// bcrypt 등 별도 의존성 없이 node:crypto의 scrypt만으로 비밀번호를 저장한다 —
// 이 프로젝트의 다른 토큰·TOTP 비밀키 처리(crypto.ts)와 같은 원칙이다.
// "salt:key" 형태 16진수 문자열 하나로 저장한다.
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const derivedKey = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return `${salt.toString("hex")}:${derivedKey.toString("hex")}`;
}

// 길이가 다른 해시끼리도 timingSafeEqual에 그대로 넘기면 예외가 나므로, 길이가
// 다르면(저장 형식이 깨졌거나 손상된 경우) 그냥 실패로 본다 — 여기서 길이 불일치
// 자체로 타이밍 차이가 나더라도 salt가 랜덤이라 공격자가 악용할 수 없다.
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [saltHex, keyHex] = stored.split(":");
  if (!saltHex || !keyHex) return false;

  const salt = Buffer.from(saltHex, "hex");
  const storedKey = Buffer.from(keyHex, "hex");
  const derivedKey = (await scrypt(password, salt, storedKey.length)) as Buffer;
  if (derivedKey.length !== storedKey.length) return false;

  return timingSafeEqual(derivedKey, storedKey);
}
