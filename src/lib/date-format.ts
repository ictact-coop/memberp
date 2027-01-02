const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

// 홈·공유글·달력에서 ISO 날짜("2027-01-02") 대신 "1월 2일"처럼 조합원
// 화면 와이어프레임과 같은 짧은 한국어 날짜 표기를 쓴다.
export function formatShortKoreanDate(date: Date, withYear = false): string {
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  return withYear ? `${date.getUTCFullYear()}년 ${month}월 ${day}일` : `${month}월 ${day}일`;
}

export function koreanWeekday(date: Date): string {
  return WEEKDAY_LABELS[date.getUTCDay()] ?? "";
}
