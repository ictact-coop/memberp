# 프로젝트 구조 (Next.js)

ADR-0001에서 결정한 대로 Next.js(App Router) + TypeScript 단일 모놀리스로 구성한다.
인증(ADR-0002)·이메일 발송(ADR-0003)이 추가되며 `(protected)` 라우트 그룹이 생겼다.

## 디렉터리

```
src/
  app/
    layout.tsx            루트 레이아웃 — 모바일 뷰포트, Pretendard 폰트 링크, AppHeader
    globals.css           디자인 토큰(색상·반경·그림자)과 카드·배지·버튼 기본 스타일
    login/                비로그인 사용자용 — (protected) 밖에 있다
      page.tsx             이메일 입력 → 매직링크 요청
      check-email/page.tsx "메일을 확인하세요"
      totp/page.tsx         2단계 인증 코드(또는 복구코드) 입력
      totp/setup/page.tsx   TOTP 최초 등록(QR·비밀키·복구코드 발급)
    (protected)/          로그인(및 필요 시 TOTP)이 끝나야 들어오는 화면 — layout.tsx가 막는다
      layout.tsx            세션 확인 + 리다이렉트 + BottomNav
      page.tsx               내 홈 — 참여 중인 활동·보완 요청·최근 확인 결과 요약
      menu/page.tsx          전체 메뉴 — 구현된 모든 화면을 영역별로 모은 사이트 지도
      activities/
        page.tsx              활동 목록 (FR-04) — 활동 운영 역할이면 등록 링크 노출
        new/page.tsx          활동 등록 (FR-04) — 활동 운영 역할만 접근
        [activityId]/page.tsx 활동 상세 (FR-04/05) — 참여 신청 폼 + 책임자용 수락·거절·종료
        [activityId]/edit/page.tsx 활동 수정 (FR-04) — 책임자만, 종료·취소 활동은 잠김
        [activityId]/revise/page.tsx 활동 정정 이력 만들기 — 종료·취소 활동 전용, 원본 값으로 미리 채움
        [activityId]/lineage/page.tsx 정정 계보 전체 보기 — 원본부터 최신까지 모든 버전을 순서대로
      my/
        participation/page.tsx  내 참여 (FR-05) — 신청 목록, 철회, 기록하기 진입
        contributions/page.tsx  내 기여 (FR-07) — 실제 목록, 이어 작성·정정 요청 링크
        contributions/new/page.tsx  기여 작성 = "기록하기" (FR-06) — 새로 작성/이어 작성/정정 + 증빙 첨부(이어 작성 시)
        profile/page.tsx   내 정보 (FR-03) — 로그인 이메일·로그아웃, 연락처·관심 분야 수정
        audit-log/page.tsx 내 담당 이력 — 내가 책임자·담당자인 활동·상담의 AuditLog만
        notifications/page.tsx 알림 (FR-10) — 목록·읽음 처리
      needs/
        page.tsx              상담·수요 목록 (FR-08) — 로그인한 누구나 조회
        new/page.tsx          상담·수요 접수 (FR-08) — 활동 운영 역할만 접근
        [needId]/page.tsx     상담·수요 상세 — 상태 관리는 담당자만
        [needId]/edit/page.tsx 상담·수요 수정 (FR-08) — 담당자만, 사업화·종결 건은 잠김
      review/page.tsx      담당자 확인함 (FR-07) — 실제 확인·보완요청 동작
      admin/
        page.tsx              관리자 설정 허브 — 하위 도구로 이동하는 링크 모음
        invitations/page.tsx  초대 관리(SECRETARIAT/SYSTEM_ADMIN 전용) — 발급·재발송·취소, 주체 미리 연결
        subjects/page.tsx     사람 목록(SECRETARIAT/SYSTEM_ADMIN 전용) — 이름 검색, 동명이인 병합 진입점
        subjects/new/page.tsx 사람 미리 등록(SECRETARIAT/SYSTEM_ADMIN 전용) — 계정 없이 사람 정보만 등록
        subjects/merge/page.tsx  사람 병합 — 선택 → 미리보기(계정 상태·개수 조회) → 확정 2단계
        roles/page.tsx        역할 관리(SECRETARIAT/SYSTEM_ADMIN 전용) — 역할 부여·종료
        org-units/page.tsx    기구 관리(SECRETARIAT/SYSTEM_ADMIN 전용) — 기구 등록·목록·보관·복원
        org-units/[id]/edit/page.tsx  기구 정보 수정 — 등록과 같은 필드
        org-units/merge/page.tsx  기구 병합 — 선택 → 미리보기(개수 조회) → 확정 2단계
        classifications/page.tsx  분류 관리(SECRETARIAT/SYSTEM_ADMIN 전용) — 지역·전문영역 분류 등록·사용 중지·이름 수정
        classifications/merge/page.tsx  분류 병합 — 종류 선택 → 미리보기(건수 조회) → 확정 2단계
        audit-log/page.tsx    상태 이력 조회(SECRETARIAT/SYSTEM_ADMIN 전용) — AuditLog 조회·필터
      forbidden/page.tsx    로그인은 됐지만 역할·담당 범위가 안 맞을 때
    api/
      health/route.ts      헬스체크 (DB 연결 확인)
      profile/
        update/route.ts            POST: 내 정보(Subject) 수정 — 이름·지역·연락처 등
      notifications/
        [id]/read/route.ts         POST: 알림 하나 읽음 처리(본인 것만)
        read-all/route.ts          POST: 안 읽은 알림 모두 읽음 처리
      auth/
        login/route.ts             POST: 매직링크 요청
        verify/route.ts            GET: 매직링크 소비 → 세션 발급
        logout/route.ts            POST: 세션 폐기
        accept-invitation/route.ts GET: 초대 수락 → 계정(+필요 시 주체) 생성 → 세션 발급
        totp/setup/route.ts        POST: TOTP 등록 확인·활성화
        totp/verify/route.ts       POST: TOTP 코드 또는 복구코드 확인
      contributions/
        save/route.ts               POST: 임시저장/제출 (BR-01, BR-06 멱등성)
        [id]/confirm/route.ts       POST: 담당자 확인 (BR-04/05 버전 대체 처리)
        [id]/request-revision/route.ts  POST: 보완 요청
        [id]/attachments/route.ts   POST: 증빙 첨부(DRAFT/NEEDS_REVISION일 때만)
      attachments/
        [id]/download/route.ts      GET: 첨부파일 다운로드(업로더·담당자만, entityType 무관 공용)
        [id]/delete/route.ts        POST: 첨부파일 소프트 삭제(업로더 본인만, entityType 무관 공용)
      activities/
        create/route.ts             POST: 활동 등록(항상 PLANNING 상태로 시작)
        [activityId]/
          transition/route.ts       POST: 활동 상태 전이(승인·반려·보류·재개·종료·취소)
          update/route.ts           POST: 활동 정보 수정(등록과 같은 필드·검증)
          revise/route.ts           POST: 정정 이력 생성(종료·취소 활동, 참조 6종 이전)
          attachments/route.ts      POST: 활동 첨부(책임자만, 종료·취소 시 잠김)
      activity-assignments/
        apply/route.ts              POST: 참여 신청(PROPOSED 생성, 중복 신청 방지)
        [id]/accept/route.ts        POST: 책임자가 수락 → ACCEPTED
        [id]/reject/route.ts        POST: 책임자가 거절 → CANCELLED
        [id]/end/route.ts           POST: 책임자가 종료 처리 → ENDED
        [id]/withdraw/route.ts      POST: 본인이 철회(PROPOSED일 때만) → CANCELLED
        [id]/start/route.ts         POST: 본인이 진행 시작(ACCEPTED일 때만) → IN_PROGRESS
      needs/
        create/route.ts             POST: 상담·수요 접수(항상 RECEIVED 상태로 시작)
        [needId]/
          transition/route.ts       POST: 상담·수요 상태 전이(확인·제안·사업화·보류·재개·종결)
          update/route.ts           POST: 상담·수요 정보 수정(접수와 같은 필드·검증)
          attachments/route.ts      POST: 상담·수요 첨부(담당자만, 사업화·종결 시 잠김)
      admin/
        roles/
          grant/route.ts             POST: 역할 부여
          [id]/revoke/route.ts       POST: 역할 종료(endDate 채움, 삭제 아님)
        invitations/
          create/route.ts            POST: 초대 발급 + 이메일 발송(주체 미리 연결 검증 포함)
          [id]/resend/route.ts       POST: 새 토큰 발급 후 재발송(같은 레코드 재사용)
          [id]/revoke/route.ts       POST: 초대 취소
        subjects/
          create/route.ts            POST: 사람(Subject type=PERSON) 미리 등록(계정 없음)
          merge/route.ts             POST: 사람 병합(참조 6종 이전 후 source 보관, 계정 둘 다 있으면 거부)
        org-units/
          create/route.ts            POST: 기구(Subject type=ORG_UNIT) 등록
          [id]/update/route.ts       POST: 기구 정보 수정(등록과 같은 필드·검증)
          [id]/archive/route.ts      POST: 기구 보관(archivedAt 채움, 삭제 아님)
          [id]/restore/route.ts      POST: 기구 보관 복원(archivedAt을 null로)
          merge/route.ts             POST: 기구 병합(참조 6종 이전 후 source 보관)
        classifications/
          create/route.ts            POST: 지역·전문영역 분류 등록(코드 정규화, 중복 거부)
          [id]/deactivate/route.ts   POST: 분류 사용 중지(active=false, 삭제 아님)
          [id]/activate/route.ts     POST: 분류 다시 사용(active=true)
          [id]/update/route.ts       POST: 분류 이름 수정(라벨 문자열을 쓰던 Subject 필드까지 함께 이전)
          merge/route.ts             POST: 분류 병합(참조 이전 후 source 사용 중지)
  components/
    AppHeader.tsx        브랜드 로고(라임 배지 "IT" + 워드마크) — 좁은 화면 상단에 고정, 홈("/")으로 가는 링크(넓은 화면은 DesktopSidebar로 대체)
    BottomNav.tsx        모바일 기본 메뉴 (v0.2 §2.1 5개 + "메뉴"): 홈/참여할 일/기록하기/우리 조합/메뉴/내 정보(넓은 화면은 DesktopSidebar로 대체)
    DesktopSidebar.tsx     데스크톱 전용 왼쪽 사이드바(서버 컴포넌트) — buildMenuGroups로 역할별 메뉴 계산
    DesktopSidebarNav.tsx  사이드바의 활성 링크 강조만 담당하는 클라이언트 부분
    ScreenPlaceholder.tsx  아직 구현되지 않은 화면의 공통 자리표시자
    AuditLogEntries.tsx   AuditLog 목록 렌더링 — 관리자 상태 이력 조회·내 담당 이력이 공유
  lib/
    prisma.ts            PrismaClient 싱글턴
    site-menu.ts         전체 메뉴(/menu)·DesktopSidebar가 공유하는 역할별 메뉴 그룹 구성
    display-id.ts        ACT-0001 등 표시번호를 원자적으로 채번(DisplaySequence upsert)
    contribution-labels.ts  기여 유형·유무급·상태·증거수준 enum의 한글 라벨(화면 3곳 이상 공유)
    attachment-storage.ts   첨부파일 저장 추상화(ADR-0004) — 저장·읽기, 허용 타입·용량 제한
    subject-labels.ts     SubjectStatus(활성/휴면/종료/확인필요) 한글 라벨
    activity-labels.ts   ActivityManagementType·Mission·Visibility·ActivityStatus 한글 라벨
    activity-status.ts   활동 상태 전이표(ACTIVITY_TRANSITIONS), 전이 동작 한글 라벨
    activity-hierarchy.ts 상위 활동 순환 방지 — 자신+모든 하위 활동 id 계산
    subject-merge.ts     Subject 참조 6종 열거·개수 세기·이전 — 기구 병합·사람 병합 공유
    need-labels.ts       NeedChannel·NeedStatus·NeedCloseType 한글 라벨
    need-status.ts       상담·수요 상태 전이표(NEED_TRANSITIONS), 전이 동작 한글 라벨
    role-labels.ts       PermissionRole·ScopeType enum의 한글 라벨
    audit-labels.ts      AuditAction 한글 라벨, beforeData/afterData 변경분만 뽑는 diffAuditData
    assignment-labels.ts AssignmentStatus 한글 라벨, 역할 선택지, 재신청 가능 상태 목록
    classification-labels.ts 지역·전문영역 분류 도메인·한글 라벨, 코드 정규화,
                          레거시 자유 텍스트를 잃지 않는 선택형 검증(isAllowedControlledValue),
                          라벨 변경 시 Subject.region/expertiseTags 이전(relabelSubjectsForClassification)
    notification-labels.ts NotificationType 한글 라벨
    notifications.ts     알림 생성 헬퍼(notify) — FR-10, 큐 없이 트랜잭션 안에서 즉시 생성
    auth/
      crypto.ts            토큰 생성·해시, TOTP 비밀키 암호화(AES-256-GCM), 복구코드 생성
      config.ts            토큰 TTL·세션 기간·TOTP 강제 대상 역할·getBaseUrl() 등
      session.ts           세션 생성·조회·폐기 (DB 기반, 계정 상태 실시간 확인)
      roles.ts             역할 조회(getActiveRoles/hasAnyRole), 페이지 가드(requireRole),
                            담당자 확인함 접근 판정(canAccessReviewInbox)
      login.ts             매직링크 요청·소비
      totp.ts              TOTP 등록·검증, 복구코드 소비
    email/
      resend.ts            ADR-0003: Resend 발송 래퍼(로그인·초대 공용). API 키 없으면
                            콘솔에 링크 출력
prisma/
  schema.prisma          R1 데이터 모델 (별도 설계 문서: docs/design/r1-schema.md)
  bootstrap-admin.ts     최초 관리자 초대장을 만드는 1회성 스크립트 — 이제 정식 화면
                         (/admin/invitations)이 있지만, 첫 관리자는 그 화면에 들어갈
                         계정 자체가 없어 여전히 스크립트로 부트스트랩해야 한다.
```

## 화면 디자인 시스템 (1차 개선)

사용자가 제공한 "공동체IT 운영허브" 디자인 컨셉(짙은 숲색 + 라임 포인트 + 따뜻한
크림 배경, 둥근 흰 카드, 색깔 있는 상태 배지)을 참고해 화면 룩을 다듬었다. 그
컨셉 자체는 데스크톱 사이드바 기반의 더 넓은 운영허브(사업·정산·의사결정 등,
R1 범위 밖) 목업이었지만, 이번 작업은 **색상·타이포그래피·카드·배지 같은 시각
언어만 가져오고, 기존 모바일 우선 IA(바텀 내비게이션, v0.2 §2.1)는 그대로
유지**했다 — 사이드바로 갈아엎는 것은 이번 "1차 룩 개선" 범위를 넘어서는 별도
결정이라고 판단했다.

- **디자인 토큰은 CSS 변수 하나로 모은다(`globals.css`)**: `--color-primary`(짙은
  숲색), `--color-accent`(라임), `--color-bg`(크림), `--color-text-muted`,
  `--radius-card`/`--radius-pill` 등을 `:root`에 선언했다. 색을 바꾸고 싶으면
  이 파일 하나만 고치면 된다.
- **버튼·입력창은 페이지를 고치지 않아도 저절로 바뀐다**: 이 프로젝트의 거의
  모든 페이지는 `<button>`·`<input>`·`<select>`·`<textarea>`에 인라인
  `style={{}}`로 크기(padding·fontSize)만 지정하고 색·모양(배경·테두리·둥근 정도)은
  지정하지 않았다는 공통점을 이용해, `globals.css`에 태그 단위 기본 스타일(둥근
  버튼, 라운드 인풋, 포커스 시 초록 테두리 등)을 추가했다 — 그 결과 이번에
  손대지 않은 화면(예: `/admin/roles`, `/admin/invitations`)도 배경·폰트·버튼
  모양은 자동으로 새 디자인을 따른다(실제로 `/admin/roles`를 스크린샷으로
  확인해 검증함, §검증 이력).
- **카드·배지는 손댄 화면에만 있다**: `.card`(흰 배경, 둥근 모서리, 옅은 그림자)·
  `.card-list`(카드 간격)·`.badge`+색상별 modifier(`badge-green`/`blue`/`red`/
  `yellow`/`gray`)는 CSS 클래스라 각 페이지가 명시적으로 붙여야 적용된다. 이번에
  붙인 화면: 홈(자리표시자), 로그인 전체 흐름(로그인/메일 확인/TOTP 설정·인증),
  활동 목록·상세·등록·수정, 우리 조합(상담·수요) 목록·상세·접수, 내 기여
  목록·작성(증빙 첨부 포함), 내 참여, 담당자 확인함, 내 정보, 관리자 허브.
- **상태 배지 색은 라벨 파일에 같이 둔다**: `ACTIVITY_STATUS_BADGE_TONE`,
  `NEED_STATUS_BADGE_TONE`, `CONTRIBUTION_STATUS_BADGE_TONE`,
  `ASSIGNMENT_STATUS_BADGE_TONE`을 각각 `activity-labels.ts`/`need-labels.ts`/
  `contribution-labels.ts`/`assignment-labels.ts`에 추가했다 — `*_LABELS`
  상수 옆에 나란히 둬서, 새 상태가 생기면 라벨과 배지 색을 같은 곳에서 같이
  챙기게 했다.
- **버튼 안에 버튼을 넣지 않는다**: "새로 만들기" 같은 링크를 버튼처럼 보이게
  할 때 `<Link>` 안에 `<button>`을 넣지 않고(잘못된 HTML 중첩), `.btn-link`
  클래스를 `<Link>`에 직접 붙였다. 되돌리기·삭제 같은 덜 중요한 동작은
  `.btn-outline`(흰 배경, 테두리)으로 주 버튼과 구분했다.
- **폰트는 Pretendard**: 시스템 폰트 스택에 이름만 있고 실제로 로드되지 않았던
  것을, 루트 레이아웃에서 CDN(`jsdelivr`)으로 실제 로드하도록 바꿨다.
- **정직하게 남겨둔 것 — "1차"인 이유**: `/admin/roles`, `/admin/invitations`,
  `/admin/org-units`, `/admin/audit-log`, 활동/상담 접수 폼의 세부 필드,
  기여 이어 작성 폼의 나머지 부분은 전역 스타일(색·폰트·버튼 모양)만 자동으로
  받았을 뿐, 카드·배지로 다시 짜지는 않았다. 데스크톱 사이드바 레이아웃으로
  전환하는 것도 하지 않았다(위 참고). 상태 배지 색 매핑은 6~8개 상태를 초록/
  파랑/노랑/빨강/회색 다섯 톤에 임의로 배분한 것이라, 실제 사용해보고 조합의
  감각과 안 맞으면 톤 배정만 바꾸면 된다.

## 내비게이션 개선 — 전체 메뉴(`/menu`)·로고 홈 링크·데스크톱 사이드바

R1 때 짠 바텀 내비게이션(`BottomNav`, v0.2 §2.1: 홈/참여할 일/기록하기/우리
조합/내 정보 5개)은 당시 화면 수에 맞춘 것이었다. R2~R4를 거치며 회의·결정·
자원·계약·청구·입출금·지표·결과물·사회적 자산 현황까지 늘었는데, 이 화면들은
그 5개 자리 어디에도 없어 역할별 홈 카드에 우연히 걸리지 않으면(그나마도
"할 일이 있을 때"만 떴다) 찾아갈 방법이 없었다. "메뉴가 안 보인다", "로고를
눌러도 처음으로 못 간다", "방문자가 뭘 할 수 있는지 한눈에 안 보인다"는
지적을 받아 이번에 고쳤다.

- **로고가 홈으로 가는 링크가 됐다**(`AppHeader.tsx`): 지금까지 "기능은 없고
  브랜드 정체성만 준다"는 주석 그대로 눌러도 아무 일도 없었다 — 가장 흔한 웹
  관례(로고 = 홈 링크)조차 없었던 것을 `<Link href="/">`로 감싸 메웠다.
  로그인하지 않은 상태에서 "/"로 가도 `(protected)/layout.tsx`가 그대로
  `/login`으로 돌려보내므로 별도 분기가 필요 없다.
- **`/menu`(전체 메뉴)를 새로 만들었다**: 지금까지 구현한 모든 화면을
  참여하기·상담·필요·회의·업무·자원·재무·결과물·성과·사회적 자산·내 정보
  (그리고 권한이 있으면 운영 관리)로 묶어 한 화면에 보여준다. `/admin`
  페이지가 이미 "관리 도구 모음" 인덱스로 같은 역할을 하고 있었던 것에서
  착안해, 그 패턴을 전체 사이트로 넓힌 것이다.
- **조회 자체가 막힌 화면은 목록에서 통째로 뺀다**: 계약·청구·입출금
  (`FINANCE_ROLES`), 관리자 설정(`SECRETARIAT`/`SYSTEM_ADMIN`), 담당자
  확인함(`canAccessReviewInbox`)은 접근 자격이 없으면 링크 자체를 숨긴다 —
  활동 상세의 "목록은 담당자에게만 보인다"(첨부파일) 판단과 같은 원칙으로,
  눌러도 `/forbidden`으로 막히는 링크를 보여주는 것보다 안 보이는 편이
  맞다고 판단했다. 그 외(활동·상담·자원·결정·지표·결과물·사회적 자산
  현황)는 조회 자체가 로그인한 누구에게나 열려 있어(각 화면이 `requireRole`
  이 아니라 `requireActiveSession`만 쓴다는 것을 하나하나 확인했다) 역할
  확인 없이 모두에게 보여준다.
- **바텀 내비게이션에 "메뉴" 탭을 하나 더했다**: 기존 5개는 v0.2 §2.1 그대로
  두고 "우리 조합"과 "내 정보" 사이에 "메뉴"(`/menu`)를 끼워 넣었다. 6개가
  돼도 `flex: 1`로 균등 분배라 좁은 화면에서도 깨지지 않는다(실제로 360px·
  390px 너비로 스크린샷을 찍어 확인 — 아래 검증 이력 참고).
- **바텀 내비게이션 자체의 눈에 띄는 정도도 손봤다**: 위쪽에 라임색 테두리
  (`border-top: 3px solid var(--color-accent)`)를 추가하고 그림자를
  키웠으며, 비활성 탭 글자색 명암비를 올렸다(`rgba(255,255,255,0.65)` →
  `0.8`). 또한 내비게이션 안쪽 항목들을 `main`과 같은 `max-width: 720px`로
  가운데 정렬했다 — 넓은 화면(예: 1280px 데스크톱)에서 어두운 바가 화면
  끝까지 늘어나 중앙의 좁은 콘텐츠 열과 시각적으로 분리돼 있던 것을, 적어도
  항목들만큼은 콘텐츠 바로 아래 줄에 오도록 맞췄다(실제로 1280px 뷰포트로
  스크린샷을 찍어 "메뉴" 탭이 콘텐츠 열 바로 아래에 오는 것을 확인했다 —
  검증 이력 참고). 전체 배경 띠 자체를 콘텐츠 폭에 맞춰 좁히지는 않았다 —
  모바일에서 흔한 "화면 끝까지 닿는 바텀 바" 느낌을 유지하기 위해서다.
- **홈 화면에 "처음 방문한 사람" 안내 카드를 추가했다**: 참여 중인 활동·
  보완 요청·확인된 기여가 전부 0건이면(신규 초대 수락 직후가 전형적인
  경우) "공동체IT 운영허브에 오신 것을 환영합니다"로 시작하는 카드를 맨
  위에 보여주고 `/menu`로 안내한다. 방문 횟수를 따로 기록하지 않아 "진짜
  첫 방문"을 구분할 수는 없지만, 활동 이력이 완전히 비어 있다는 사실 자체가
  "둘러보기 안내가 필요한 사람"과 거의 같다고 봤다 — 이력이 하나라도
  생기면 카드는 조용히 사라지고, 모두에게 늘 보이는 "전체 메뉴 보기" 한
  줄 링크만 남는다(돌아오는 사람을 위한 것).
- **데스크톱(넓은 화면)에서는 전체 메뉴가 왼쪽 사이드바로 바뀐다**: "공동체IT
  운영허브" 디자인 컨셉이 원래 데스크톱 사이드바 기반 목업이었던 것을(위
  "화면 디자인 시스템" 절 — 1차 룩 개선 때는 "사이드바로 갈아엎는 것은
  범위를 넘어서는 별도 결정"이라며 미뤄 뒀던 부분이다), 넓은 화면에서
  메뉴를 왼쪽에 달라는 요청을 받아 이번에 실제로 들여왔다.
  - **메뉴 구성은 한 곳(`site-menu.ts`)에서 공유한다**: `/menu` 페이지가
    쓰던 그룹 구성 로직(`buildMenuGroups`, 역할별 필터링 포함)을
    `src/lib/site-menu.ts`로 뽑아내, `/menu`와 `DesktopSidebar` 둘 다
    같은 함수를 호출한다 — 접근 권한 판단을 두 곳에 따로 두면 한쪽만
    고치고 잊어버리는 사고가 나기 쉽다.
  - **서버 컴포넌트는 뷰포트를 모른다 — "둘 다 렌더링, CSS로 전환"**:
    `(protected)/layout.tsx`가 `AppHeader`+`BottomNav`(기존)와
    `DesktopSidebar`(신규)를 항상 같이 렌더링하고, `globals.css`의
    `@media (min-width: 900px)`가 좁은 화면용 둘을 숨기고 사이드바만
    보여준다(그 반대는 기본값이라 별도 규칙이 필요 없다). 흔히 쓰는
    반응형 패턴이고, 서버 쪽에서 분기하려면 User-Agent 추정 등 더 불안정한
    방법을 써야 해서 이 편이 간단하다.
  - **"이 main 안에 사이드바가 있는가"를 `:has()`로 가린다**: 로그인 흐름
    화면(`/login` 등)은 `DesktopSidebar`를 렌더링하지 않으므로 넓은 화면
    에서도 기존 `AppHeader`가 그대로 보여야 한다. `main:has(.desktop-sidebar)`
    (본문 들여쓰기)·`.app-header:has(~ .desktop-sidebar)`(헤더 숨김) 둘 다
    "사이드바가 형제/자손으로 실제 존재하는 화면에서만" 적용되게 해, 로그인
    화면에는 영향이 없다.
  - **인라인 스타일은 `!important` 없이는 못 이긴다 — 실제로 걸려 확인한
    문제**: `AppHeader`가 `style={{display:"flex"}}`를 인라인으로 쓰고
    있어서, 처음 `.app-header:has(~ .desktop-sidebar){display:none}`만
    썼을 때는 셀렉터가 정확히 매칭됐는데도(Playwright로 `.matches()`까지
    확인) 실제 렌더링은 바뀌지 않았다 — 인라인 스타일이 비-`!important`
    외부 CSS보다 항상 우선하기 때문이다. `!important`를 붙여서 고쳤다(이
    한 곳만 예외로 뒀다). `BottomNav`는 인라인에 `display`가 없어 그대로
    먹혔다.
  - **사이드바 내용물 자체는 서버에서, 활성 표시만 클라이언트에서**:
    `DesktopSidebar`(서버 컴포넌트)가 `buildMenuGroups`로 역할별 그룹을
    계산해 `DesktopSidebarNav`(`"use client"`)에 넘기고, 그 안에서만
    `usePathname`으로 현재 경로와 일치하는 링크를 강조한다 — `BottomNav`가
    이미 쓰던 것과 같은 서버/클라이언트 경계 분리다.
  - **실제로 1280px·860px·390px 세 폭으로 확인했다**(검증 이력 참고):
    1280px에서는 사이드바가 보이고 헤더·바텀바는 사라지며 본문이 사이드바
    폭만큼 들여써진다; 900px 미만(860px)에서는 기존 헤더+바텀 내비게이션
    으로 그대로 돌아간다; 390px(모바일)은 이번 변경으로 전혀 달라지지
    않았다.

## 인증 흐름 (ADR-0002 구현)

```
[초대 수락]                    [로그인]
accept-invitation?token=…      login (이메일 입력)
   ↓ 계정 생성 + 세션 발급          ↓ POST /api/auth/login
   ↓                              check-email
   ├─ TOTP 불필요 → 홈             ↓ 메일의 링크 클릭
   └─ TOTP 필요 → totp/setup      GET /api/auth/verify?token=…
                                    ├─ TOTP 불필요 → 홈
                                    ├─ 미등록인데 필요 → totp/setup
                                    └─ 등록됨 → totp (코드 또는 복구코드)
```

- 세션은 `Session` 테이블에 저장되고, 쿠키에는 원문 대신 해시 대조용 랜덤 토큰만 있다.
- `(protected)/layout.tsx`가 매 요청마다 `getActiveSession()`으로 계정 상태·세션 만료·
  2단계 인증 완료 여부를 확인한다. 계정을 정지하면 그 다음 요청부터 바로 막힌다(FR-01).
- 인가(authorization)는 `src/lib/auth/roles.ts`에 있다 — 아래 "역할 기반 접근 제어" 참고.
- CSRF 방어는 세션 쿠키의 `SameSite=Lax`에 더해 `src/middleware.ts`의 Origin
  검증이 한 겹 더 있다(아래 "CSRF 방어 — Origin/Referer 검증" 절 참고).
- **로그인 요청·2단계 인증 속도 제한(`src/lib/rate-limit.ts`)**: Redis 없이
  Postgres 표(`RateLimitAttempt`) 하나로 처리한다(ADR-0001 — 배경작업 인프라를
  먼저 들이지 않는다). `checkRateLimit(scope, key, { limit, windowMs })`가
  (scope, key) 조합의 최근 시도 수를 세고, 허용될 때만 새 행을 남기면서 같은
  조합의 창(window) 밖 오래된 행을 지운다 — 표가 무한정 커지지 않는다.
  - `login_request`: 이메일 문자열(소문자 정규화) 자체가 키다. 계정 존재 여부
    확인보다 먼저 걸려, 존재하지 않는 이메일도 똑같이 제한받는다(계정 유무가
    새어나가지 않게 하려는 기존 설계와 일관). 15분에 5회, 초과 시
    `/login?error=rate_limited`.
  - `totp_verify`: 계정 ID가 키다. 6자리 코드든 복구 코드든 같은
    `/api/auth/totp/verify` 창구를 거치므로 하나의 제한으로 둘 다 막는다.
    15분에 10회, 초과 시 코드가 맞아도 통과시키지 않고
    `/login/totp?error=rate_limited`로 되돌린다 — "허용 한도 안에서 계속
    틀리기"로 우회할 수 없도록, 검증 결과와 무관하게 매 시도가 카운트된다.
  - TOTP 등록 화면(`/login/totp/setup`)은 제한하지 않는다 — 비밀키를 화면에
    직접 보여준 상태에서 그 자리에서 검증하는 것이라, 추측이 아니라 이미
    가진 값을 맞히는 것이기 때문이다.

## CSRF 방어 — Origin/Referer 검증 (`src/middleware.ts`)

로그인 세션 쿠키가 이미 `SameSite=Lax`로 발급되어 크로스사이트 POST 대부분을
막아주지만(위 "인증 흐름" 참고), 폼 기반 앱 특성상 한 겹 더 두기로 했다.

- **동기화 토큰 대신 Origin 검증을 택했다**: 이 앱의 모든 폼은 자바스크립트
  없는 순수 HTML `<form>`이다. 전통적인 CSRF 토큰(각 폼에 숨은 필드로 심고
  각 API가 검증)을 쓰려면 POST API 라우트 48개와 그보다 많은 화면 파일을
  전부 고쳐야 하는데, 하나라도 빠뜨리면 그 기능이 조용히 막혀버리는 회귀
  위험이 크다. 대신 브라우저가 상태를 바꾸는 요청에는 항상 실어 보내는
  Origin(없으면 Referer) 헤더만으로 "이 요청이 우리 사이트 자신에게서
  왔는가"를 미들웨어 한 곳에서 확인한다 — OWASP CSRF 치트시트가 인정하는
  방어 기법("Verifying Origin with Standard Headers")이면서, 기존 화면·API
  코드는 한 줄도 건드리지 않는다. 새 POST 라우트가 추가돼도 이 파일 하나가
  자동으로 적용되므로 "깜빡하고 안 넣었다"가 구조적으로 불가능하다.
- **POST·PUT·PATCH·DELETE만 검사한다**: GET 요청은 그대로 통과시킨다(지금 이
  앱에는 PUT·PATCH·DELETE 라우트가 없지만 방어적으로 포함해 뒀다). Origin
  헤더가 있으면 그 값을, 없으면 Referer 헤더에서 origin만 뽑아 비교한다 —
  요청 자신의 `nextUrl.origin`(Host 헤더 기반)과 다르면, 또는 둘 다 없으면
  403으로 거부한다. `nextUrl.origin`은 모든 API 라우트가 리다이렉트 URL을
  만들 때 쓰는 `new URL(path, request.url)`과 같은 기준이라, 배포 환경(로컬·
  Docker·운영)마다 새로 설정할 값이 없다.
- **세션 쿠키가 유효해도 막는다**: 로그인된 계정의 세션 쿠키를 그대로 쓰더라도
  Origin/Referer가 틀리거나 없으면 미들웨어 단계에서 거부되어 라우트 핸들러
  자체가 실행되지 않는다 — "탈취된 세션 쿠키를 다른 출처에서 재생"하는 시나리오
  까지 막아 두려는 것이다(실제로 유효한 세션 쿠키 + Origin 헤더 없음 조합으로
  테스트해 403을 확인했다, 아래 검증 이력 참고).

## 내 정보 화면 (`/my/profile`, FR-03 구현)

v0.1 P01(주체) 필드 중, 조직이 관리해야 하는 항목(활동 상태·책임 담당자)을 뺀
나머지 — 이름·지역·전문영역/관심·연락처·수신 동의 — 를 본인이 직접 고치는
화면이다. 이전까지는 로그인 이메일 표시·로그아웃만 실제 동작이었고 나머지는
`ScreenPlaceholder`였다.

- **이름을 바꾸면 이전 이름이 자동으로 남는다**: v0.1 P01의 "별칭·이전 이름:
  검색용, 변경 이력 보존"을 그대로 구현했다 — `name`을 직접 덮어쓰지 않고, 바뀌기
  전 이름을 `previousNames` 배열에 추가한다(중복 방지). 별도의 "이전 이름 수정"
  UI는 없다 — 이 배열은 이름을 바꿀 때만 자동으로 쌓인다.
- **"확인일"은 저장하는 순간 자체**: v0.1 P01은 "확인일: 오래된 정보를 현재
  사실로 오인하지 않음"을 요구한다. 별도의 "확인" 버튼을 만드는 대신, 본인이 이
  화면에서 저장할 때마다 `confirmedAt`을 지금 시각으로 찍는다 — 그 자체가 본인이
  최신 정보임을 확인한 것이기 때문이다.
- **최초 확인 대기 상태는 이 화면에서 풀린다**: 초대를 수락할 때 사무국이 미리
  연결해둔 사람이 없으면 `Subject.status`가 `NEEDS_CONFIRMATION`으로 자동
  생성된다("인증 흐름" 참고). 본인이 이 화면에서 처음 저장하면 그 순간
  `ACTIVE`로 바뀐다 — 그 외 상태(휴면·종료)는 조직이 관리하는 값이라 이 화면은
  건드리지 않는다.
- **연락처·수신 동의는 구조화된 JSON으로 저장한다**: `contactInfo`는
  `{ value: "..." }`, `contactConsent`는 `{ promotionalOptIn: boolean, updatedAt }`
  형태로 저장한다 — v0.1이 "연락처: 외부 공개 금지"라고 명시하므로, 다른 조합원이
  볼 수 있는 화면 어디에도 이 값을 노출하지 않는다(지금은 노출할 화면 자체가 없다).
  체크박스를 해제하고 저장해도 `promotionalOptIn: false`로 명시적으로 남는다 —
  "동의한 적 없음"과 "거부함"을 구분하려는 것이다.
- **지역·전문영역/관심은 분류표(`Classification`) 기반 선택형이다**: 지역은
  `<select>` 하나, 전문영역·관심은 체크박스 목록으로 바뀌었다 — "분류 관리
  화면" 절 참고. 필드 자체(`Subject.region: String?`, `expertiseTags: String[]`)는
  그대로다: 선택한 항목의 `label` 문자열을 저장할 뿐 `Classification`을 외래키로
  참조하지 않는다 — 분류를 사용 중지해도 이미 저장된 문자열 값 자체는 안 바뀌게
  하려는 것과, 스키마 마이그레이션 없이 이번 기능을 넣으려는 것 둘 다를 노린
  선택이다.
- **수정 이력도 감사기록을 남긴다**: 활동 상태 전이·수정과 같은 `AuditLog`(action
  `UPDATE`)에 이름·지역·연락처·전문영역·수신동의의 변경 전·후 값을 남긴다.

## 본인 탈퇴 신청 (`/my/profile`, 개인정보 자기결정권)

계정 탈퇴는 그동안 관리자만 처리할 수 있었다(FR-01, `/admin/accounts`). 본인
데이터 내보내기와 짝을 이루는 자기결정권 쪽 요구를 한 단계 더 채운다 —
`Account`에 `withdrawalRequestedAt`·`withdrawalRequestReason` 두 필드를
추가했다.

- **신청만으로 상태가 바뀌지 않는다**: 조합 탈퇴는 정산 등 확인할 게 있을 수
  있어, 본인이 신청하면 "신청됨" 표시만 남고 실제 `WITHDRAWN` 전이는 여전히
  관리자가 `/admin/accounts`에서 기존 "탈퇴 처리" 버튼으로 확정해야 한다 —
  즉시 자동 처리가 아니라 사람이 한 번 보는 과정을 거치게 한 것이다.
- **관리자에게 바로 알린다**: 신청만 해두면 관리자가 전체 계정 목록을 눈으로
  훑어야만 발견하는 구조라, SECRETARIAT·SYSTEM_ADMIN 전체에게 GENERIC
  알림(`/my/notifications`)을 즉시 보낸다 — 공지사항 발송과 같은 통로를
  재사용했다.
- **처리 전까지 본인이 취소할 수 있다**: `/my/profile`에 신청 폼과 취소 버튼이
  상태에 따라 번갈아 나타난다. 이미 신청한 상태에서 다시 신청하면
  `error=already_requested`로 막는다(신청은 한 번에 하나뿐).
- **관리자 화면과 연동한다**: `/admin/accounts`에 "탈퇴 신청됨(날짜)" 배지와
  신청 사유가 나타나고, 기존 "탈퇴 처리" 액션의 사유 입력칸에 그 사유가 미리
  채워진다(관리자가 다시 타이핑할 필요가 없게). 관리자가 실제로 "탈퇴 처리"를
  확정하면 신청 기록은 같은 트랜잭션에서 함께 지워진다 — 탈퇴된 계정에
  "신청됨" 배지가 계속 남는 일이 없게 한다. 탈퇴로 이어가지 않기로 했으면
  "탈퇴 신청 처리 안 함" 버튼으로 상태를 바꾸지 않은 채 신청만 지울 수 있다.
- 모든 신청·취소·처리는 `AuditLog`(`entityType: "Account"`, `action:
  "UPDATE"`)에 남는다.

## 활동 등록 화면 (FR-04 구현)

`/activities/new`에서 활동을 만든다. 여태 `prisma/seed-sample-data.ts` 스크립트나 DB
직접 조작으로만 생기던 활동을, 이제 화면에서 만들 수 있다.

- **접근 권한**: `ACTIVITY_OPERATIONS_ROLES`(ACTIVITY_MANAGER/DOMAIN_OPERATOR/
  SECRETARIAT/BOARD/SYSTEM_ADMIN)를 가진 계정만 들어올 수 있다 — `/review` 접근 판정에
  쓰던 역할 목록을 그대로 재사용했다(같은 역할이 "활동을 운영·확인할 자격"이라는
  동일한 의미이기 때문에, 별도 상수를 새로 만들지 않고 `canAccessReviewInbox`가 쓰던
  비공개 상수를 `ACTIVITY_OPERATIONS_ROLES`라는 이름으로 내보내는 것으로 바꿨다).
  화면(`requireRole`)과 API(`/api/activities/create`, `hasAnyRole` 직접 확인) 양쪽에서
  같은 역할을 다시 확인한다 — 폼을 거치지 않고 바로 POST가 올 수 있어서다.
- **필수 입력은 활동명 하나뿐이다(활동 등록 간소화 라운드)**: v0.1 A01은
  원래 활동명·목적·유형(사업/조직활동)·미션(1개 이상)·책임자 계정을 전부
  필수로 뒀었지만, "제목만 필수로 해 달라"는 요청으로 나머지는 선택이
  됐다 — v1.1이 강조하는 "1~2분 빠른 기록"과 같은 방향이다. `Activity`
  테이블 칼럼 자체는 여전히 NOT NULL이라, 비워 보내면 API
  (`/api/activities/create`)가 저장할 값을 대신 채운다: 목적은 빈
  문자열, 유형은 없거나 잘못됐으면 `ORG_ACTIVITY`, 미션은 0개, 책임자는
  등록한 본인 계정. 활동명이 비어 있을 때만 `error=invalid`로 되돌아간다.
  책임자로 실존하지 않는 계정 id를 끼워 넣으면(레이스 등) 여전히
  `error=invalid_manager`. 종료 예정일이 시작 예정일보다 빠르면
  `error=invalid_dates` — 둘 다 선택 입력이라 하나만 채워도 저장은 되고,
  둘 다 있을 때만 순서를 검사한다. 수정 화면(`/activities/[id]/edit`,
  `/api/activities/[id]/update`)도 같은 완화를 쓴다 — 편집은 이미 현재
  책임자만 할 수 있어, 책임자를 비우면 "수정하는 본인"으로 채워도 결국
  같은 계정이다.
- **상태는 폼 입력이 아니다**: 새 활동은 항상 `PLANNING`(기획)으로 시작한다 — 승인
  절차를 건너뛰고 곧바로 진행·완료 상태로 등록하는 것을 막기 위한 의도적 제약이라,
  상태 선택 UI 자체를 만들지 않았다. 등록 이후 상태를 바꾸는 방법은 바로 다음 절
  "활동 상태 전이"에서 다룬다.
- 표시번호는 `ACT-0001`처럼 `nextDisplayId`로 채번한다(기여의 `CTB-`, 배정과 같은 방식).
- 공개 범위(visibility)는 기본값 `TEAM`(담당팀만)이며 화면에서 바꿀 수 있다.
- `/activities` 목록 화면은 `ACTIVITY_OPERATIONS_ROLES`를 가진 계정에게만 "+ 새 활동
  등록" 링크를 보여준다 — 일반 조합원 화면에는 링크 자체가 없다.
- **상위 활동·예산(선택)**: 둘 다 스키마에 처음부터 있었지만 화면 필드가 없어 등록 이후
  뒤늦게 채워 넣는다. 상위 활동은 등록 시점엔 존재하는 활동 중에서 고르면 되므로
  순환 걱정이 없지만(새 활동은 아직 누구의 부모도 아니다), 수정 화면에서는 순환이
  생길 수 있어 별도 방지 로직이 있다(바로 아래 "활동 수정 화면" 참고). 예산은
  0 이상의 숫자만 허용하고(`error=invalid_budget`), 화면에는 `Intl`이 아니라 단순
  `toLocaleString("ko-KR")`로 "1,500,000원"처럼 보여준다.

## 활동 상태 전이 (`src/lib/activity-status.ts`, FR-04 구현)

v0.1 §3.2의 활동 상태표를 그대로 코드화했다: 기획→승인대기→준비→진행→수행완료→종료가
정상 경로이고, 보류·취소는 "진행 중"인 상태에서 빠지는 곁가지다.

```
기획 ──승인 요청──▶ 승인대기 ──승인──▶ 준비 ──진행 시작──▶ 진행 ──수행완료 처리──▶ 수행완료 ──종료──▶ 종료
        ▲               │(반려)                                                              (종료는 상태전이의
        └───────────────┘                                                                      종점, 그 이후는
                                                                                                 정정 이력으로만 수정)
[기획·승인대기·준비·진행] ──보류──▶ 보류 ──재개──▶ (보류 진입 직전 상태로 복귀)
[기획·승인대기·준비·진행·보류] ──취소──▶ 취소 (종점)
```

- **전이표는 한 곳에 있다**: `activity-status.ts`의 `ACTIVITY_TRANSITIONS`가 각 동작마다
  "어느 상태에서 가능한지"·"사유 입력이 필수인지"를 선언한다. 화면(어떤 버튼을 보여줄지)과
  API(`/api/activities/[activityId]/transition`, 실제 검증)가 같은 표를 참조해서 둘이
  어긋날 일이 없다.
- **권한**: 참여 신청 수락·거절·종료와 같은 원칙 — 그 활동의 `managerAccountId`만 상태를
  바꿀 수 있다. `ACTIVITY_OPERATIONS_ROLES`를 가졌어도 자기 담당이 아닌 활동은 못
  건드린다(활동을 등록한 사람과 상태를 운영하는 사람이 다를 수 있다는 걸 인정한 것 —
  실제로 다른 계정이 만들고 제3의 계정을 책임자로 지정한 활동에서, 책임자 계정만
  전이에 성공하고 나머지는 `forbidden`으로 막히는 것을 확인했다).
- **승인 요청 전 필수 필드 확인**: v0.1 §3.2는 승인대기로 넘어가려면 "책임자·목적·미션·
  예정기간"이 있어야 한다고 명시한다. 책임자·목적·미션은 등록 시 이미 필수였으니,
  전이 시점에는 `plannedStartDate`/`plannedEndDate`(둘 다 등록 화면에서는 선택 입력이다)
  만 추가로 확인한다 — 비어 있으면 `error=missing_planned_dates`.
- **보류는 "이전 상태로 복귀"를 실제로 구현했다**: 보류로 들어갈 때 상태를 저장하는 별도
  컬럼을 추가하지 않고, 모든 전이를 `AuditLog`(entityType `"Activity"`, action
  `STATUS_CHANGE`)에 `beforeData`/`afterData`로 남긴 뒤, 재개할 때 그 활동의 가장 최근
  전이 기록에서 "보류 진입 직전 상태(`beforeData.status`)"를 읽어 그 상태로 되돌린다.
  진행 중이던 활동을 보류했다가 재개하면 정확히 `IN_PROGRESS`로 돌아오는 것을
  확인했다. `AuditLog`는 스키마에는 있었지만 이번이 첫 실제 사용이다 — 부수 효과로
  모든 상태 전이 이력이 공짜로 남는다(조회 화면은 아직 없음, "아직 없는 것" 참고).
- **사유가 필수인 전이**: 반려(승인대기→기획)·보류·취소·종료 네 가지는 사유 없이 제출하면
  `error=reason_required`로 막는다. 종료의 사유는 `AuditLog.reason`뿐 아니라
  `Activity.closeEvaluationNote`에도 그대로 저장된다 — v0.1이 요구하는 "종료 시 평가"를
  담는 필드가 스키마에 이미 있었는데 지금까지 채워진 적이 없었다. 종료할 때
  `closedAt`·`actualEndDate`(비어 있었다면)도 함께 채운다. 보류는 사유에 더해 선택 항목인
  재검토일을 받아 `AuditLog.afterData`에 같이 남긴다(전용 컬럼 대신 JSON에 둔 것은, 이
  값이 화면에 다시 노출되는 별도 조회 기능이 아직 없기 때문).
- **종료·취소는 종점이다**: 종료된 활동은 상태 관리 UI 자체가 사라지고 "수정은 정정
  이력으로 남겨야 합니다" 안내만 보인다(v0.1: "종료: 수정은 정정 이력, 새 일은 후속
  활동"). 취소도 마찬가지로 더 이상 전이할 수 없다 — 취소된 활동을 되살리는 기능은
  의도적으로 만들지 않았다.
- **정직하게 남겨둔 것**: v0.1이 요구하는 "종료 체크"(열린 청구·지급 처리, 후속 과업
  담당·날짜 확인 등)는 계약·지급(F01/F02) 테이블이 R1에 아직 없어 검증하지 않는다 —
  지금의 종료 평가는 자유 텍스트 한 줄로만 남는다.

## 활동 결재 위임 (`Activity.approverAccountId`, v0.1 §4.10 구현)

"준비 승인"의 결재 권한자를 책임자와 분리한다 — 지금까지 없던 위임 규정을
채운다("아직 없는 것"에 있던 틈).

- **한 줄짜리 필드로 충분했다**: 새 역할·권한 체계를 만들지 않고
  `Activity.approverAccountId`(선택, 다른 `...AccountId` 필드들과 같은 원칙으로
  Prisma 관계가 아니라 순수 문자열 참조) 하나로 해결했다. 비어 있으면 지금까지처럼
  책임자 본인이 승인·반려까지 처리한다 — 기존 활동은 전부 이 상태라 회귀가 없다.
- **위임은 오직 승인·반려에만 적용된다**: `approverAccountId`가 채워져 있고 지금
  `PENDING_APPROVAL` 상태일 때만, 승인·반려 두 전이의 처리 자격이 위임받은 계정으로
  넘어간다. 승인 요청·시작·수행완료·종료·보류·재개·취소 등 나머지 전이는 위임 여부와
  무관하게 여전히 책임자만 할 수 있다 — "결재만" 분리하고 활동 운영 전체를 넘기는
  것이 아니기 때문이다.
- **자기 결재를 막는다**: 위임이 걸려 있으면 책임자 본인은 그 활동을 승인·반려할
  수 없다(`error=forbidden`) — 위임을 "참고용 알림"이 아니라 실제 권한 분리로
  만들기 위함이다. 상세 화면에서도 책임자에게는 "이 활동은 OOO에게 결재를
  위임했습니다. 승인·반려 대기 중입니다"라는 안내만 보이고 승인·반려 버튼
  자체가 사라진다 — 위임받은 계정에게만 그 버튼이 보인다.
- **위임 대상은 활동 수정 화면(`/activities/[id]/edit`)에서 지정한다**: 새 화면을
  만들지 않고 이미 있는 수정 폼에 선택형 하나를 추가했다. 책임자 본인은 위임
  대상 후보에서 빠진다(자기 자신에게 위임하는 건 위임이 아니므로) — 그래도 관리자
  화면 조작 등으로 책임자와 같은 값이 넘어오면 API가 다시 확인해
  `error=approver_same_as_manager`로 거부한다.
- **정직하게 남겨둔 것**: 위임은 활동 하나하나에 개별 설정한다 — "이 사람의 모든
  활동은 항상 아무개가 결재한다" 같은 조합원 단위 상시 위임 규칙은 없다. 결재
  위임 이력 자체를 감사기록으로 조회하는 전용 화면도 없다(활동 수정
  `AuditLog`의 `approverAccountId` 변경분으로만 남는다 — `/admin/audit-log`·
  `/my/audit-log`에서 다른 필드 변경과 함께 보인다).

## 활동 수정 화면 (`/activities/[activityId]/edit`, FR-04 구현)

등록 후 오탈자를 고치거나 계획을 바꿀 방법이 없던 것을 채운다. 등록 화면과 같은
필드(활동명·유형·목적·미션·책임자·공개범위·예정기간·상위 활동·예산)를 그대로
다시 보여주고, 같은 완화된 검증 규칙(활동명만 필수, 나머지는 비우면 기본값 —
"활동 등록 화면" 절 참고. 종료일<시작일 거부, 예산 0 이상은 그대로)을 쓴다.

- **권한**: 상태 전이와 같은 원칙 — 그 활동의 `managerAccountId`만 수정할 수 있다.
  `ACTIVITY_OPERATIONS_ROLES`를 가졌어도 자기 담당이 아니면 `error=forbidden`으로
  막힌다. 화면(리다이렉트)과 API 양쪽에서 같은 검사를 반복한다.
- **종료·취소된 활동은 잠긴다**: v0.1 §3.2가 "종료 후 수정은 정정 이력으로"라고
  명시하므로, `CLOSED`·`CANCELLED` 상태에서는 수정 화면 진입 자체가
  `error=locked`로 막힌다. 활동 상세 화면의 "활동 정보 수정" 링크도 이 두 상태에서는
  아예 보이지 않는다 — 대신 "정정 이력 만들기" 링크가 나타난다(§"활동 정정 이력"
  참고).
- **책임자를 바꾸면 그 순간 권한도 넘어간다**: 별도의 "담당자 이관" 절차 없이 이
  화면에서 바로 책임자를 바꿀 수 있다. 바꾸고 나면 이전 책임자는 그 즉시 이
  화면·상태 전이·신청 수락 모두에 접근할 수 없고, 새 책임자만 할 수 있다 — 실제로
  책임자를 바꾼 뒤 이전 계정이 수정·전이 양쪽에서 `forbidden`으로 막히고 새 계정은
  둘 다 성공하는 것을 확인했다.
- **수정도 감사기록을 남긴다**: 상태 전이와 같은 `AuditLog`(action `UPDATE`)에
  바뀌기 전·후 값을 통째로 남긴다 — 나중에 "누가 언제 무엇을 바꿨는지" 조회 화면을
  붙일 때 데이터가 이미 쌓여 있게 하려는 것이다.
- **상위 활동 순환 방지**: 등록 화면과 달리 수정 화면에서는 이미 부모-자식 관계가
  있는 활동끼리 서로를 상위로 지정해 순환(A→B→A)을 만들 수 있다. `src/lib/
  activity-hierarchy.ts`의 `getSelfAndDescendantActivityIds`가 그 활동 자신과 모든
  하위 활동(자식의 자식까지, 트리 깊이에 관계없이)의 id를 모아, 상위 활동
  드롭다운에서 아예 후보로 보여주지 않는다. API도 같은 함수로 다시 확인해
  `error=invalid_parent_cycle`로 거부한다 — 화면에서 안 보이더라도 직접 API를
  호출하면 뚫릴 수 있어서다. 자기 자신을 상위로 지정하는 것도 같은 오류로 막힌다.
## 활동 정정 이력 (`/activities/[activityId]/revise`, v0.1 §3.2 구현)

종료·취소된 활동은 직접 고칠 수 없다는 잠금을 만들어 뒀지만("활동 수정 화면"),
그럼 오탈자나 잘못된 정보는 어떻게 고치는가에 대한 답이 이번에 생겼다 —
기여의 `revisionOfId`/`supersededByContributionId`와 같은 패턴을 활동에도
그대로 옮겼다(`Activity.revisionOfId`/`supersededByActivityId`, 새 마이그레이션
`add_activity_revision`).

```
[CLOSED/CANCELLED 활동 A]                    POST /api/activities/[A]/revise
  "정정 이력 만들기" (책임자만) ───────────────→  ├ 새 활동 B 생성(A의 상태·종료일 등 그대로 승계)
                                               ├ A를 가리키던 참조를 전부 B로 이전
                                               │  (하위 활동·참여 배정·기여·연결된 필요·
                                               │   분류·첨부파일·권한 범위)
                                               └ A.supersededByActivityId = B
```

- **기여와 다른 점 — 확인 절차가 없다**: 기여의 정정은 작성자가 아닌 담당자가
  다시 확인해야 새 버전이 유효해진다(BR-04/05). 활동의 등록 정보(제목·목적·
  미션 등)는 담당자 본인이 유일한 권위자이므로, 별도로 확인해줄 사람이 없다 —
  그래서 정정 이력은 **만드는 즉시** 현재 기록이 된다. 상태 값 자체는 새로
  승인받지 않고 원본의 것(`status`·`actualStartDate`·`actualEndDate`·
  `closeEvaluationNote`·`closedAt`)을 그대로 물려받는다 — 이미 끝난 일의
  기록을 고치는 것이지, 그 일을 다시 진행하는 것이 아니기 때문이다.
- **필드는 수정 화면과 같다**: 활동명·유형·목적·미션·상위 활동·예산·책임자·
  공개범위·예정기간을 원본 값으로 미리 채운 채 다시 보여주고, 같은 검증
  규칙(제목·목적·미션 1개 이상, 종료일<시작일 거부, 예산 0 이상, 상위 활동
  순환 방지)을 그대로 쓴다. 순환 방지는 원본 기준으로 계산한다 — 새 행이
  원본이 트리에서 있던 자리를 물려받으므로, 원본 자신이나 원본의 하위 활동을
  상위로 고르면 여전히 순환이 생긴다.
- **원본을 가리키던 참조 여섯 가지를 전부 옮긴다**: `Activity.parentActivityId`
  (하위 활동), `ActivityAssignment.activityId`(참여 배정), `Contribution.
  activityId`(기여), `NeedActivityLink.activityId`(연결된 상담·수요),
  `ActivityClassification.activityId`, 첨부파일(`entityType=ACTIVITY`)과
  `PermissionGrant`(scopeType `ACTIVITY`)의 범위까지 — 기구 병합 때 세운
  "원본을 가리키던 모든 참조를 옮긴다" 원칙을 그대로 적용했다. `AuditLog`만은
  옮기지 않는다 — 그 변경이 실제로 원본에서 일어난 시점의 기록이라는 역사적
  정확성을 유지하려는 것이다.
- **원본은 지워지지 않고 "정정됨" 표시만 남는다**: 원본의 상태(`CLOSED`/
  `CANCELLED`)는 그대로 두고 `supersededByActivityId`만 채운다. 원본 상세
  화면에는 "이 활동 정보는 정정되었습니다 → 최신 버전 보기" 배너가 뜨고,
  참여 신청·기여 작성 같은 실사용 UI는 숨긴다(그 데이터는 이미 새 행으로
  옮겨졌으므로). 새 행의 상세 화면에는 반대로 "이 활동은 원본의 정정본입니다
  → 원본 보기" 배너가 뜬다. 정정된 원본은 활동 목록과 상위 활동·참여·확인
  등 모든 선택형 드롭다운(`supersededByActivityId: null` 필터)에서 자동으로
  빠져, 새로 시작하는 작업이 낡은 기록을 참조하지 않게 한다.
- **거듭 정정은 최신 버전에서만**: 이미 정정된 원본에서 다시 "정정 이력
  만들기"를 시도하면(화면 진입도, API 직접 호출도) `error=already_revised`와
  함께 최신 버전으로 안내한다 — 정정의 정정은 최신 버전을 기준으로 새로
  시작해야 한다.
- **정정 계보 전체 보기(`/activities/[activityId]/lineage`)**: 배너는 원본↔최신
  한 단계만 오갈 수 있어, 두 번 이상 정정된 활동은 중간 버전을 볼 방법이
  없었다. `src/lib/activity-revision-lineage.ts`의 `getActivityRevisionLineage()`가
  `revisionOfId`를 거슬러 원본까지 올라간 뒤 `supersededByActivityId`를 따라
  최신까지 다시 내려오는 방식으로 전체 계보를 한 번에 모은다(방문한 id를
  추적해 데이터 이상으로 인한 순환에도 무한 루프에 빠지지 않는다). 계보의
  어느 버전에서 봐도 같은 목록이 나오고, 지금 보고 있는 버전에는 "지금 보는
  버전" 표시가 붙어 자기 자신으로는 링크를 걸지 않는다. 활동 상세 화면과
  같은 접근 기준(로그인만 하면 누구나 조회 가능)이며, 원본이거나 정정본인
  경우(`revisionOf` 또는 `revisions`가 있는 경우)에만 "정정 계보 전체 보기"
  링크가 나타난다.

## 활동 서비스 분류 태깅 (`ActivityClassification`, "분류 관리 화면" 확장)

`Classification`(분류표)·`ActivityClassification`(활동 ↔ 분류 N:M)은 R1 스키마
설계 때부터 있었지만, 실제로 도메인을 등록하고 활동에 붙이는 화면이 없었다
("아직 없는 것"에 있던 "분류 도메인 확장"). 지역·전문영역만 쓰던
`CLASSIFICATION_DOMAINS`(`src/lib/classification-labels.ts`)에 `ACTIVITY_SERVICE`를
추가해 기존 "분류 관리" 화면(`/admin/classifications`)에서 등록·이름 수정·
병합·사용 중지가 도메인 목록을 순회하는 방식이라 그대로 그 화면에 새 절로
나타난다 — 새 화면을 만들 필요가 없었다. 태깅 자체만 활동 상세 화면
(`/activities/[activityId]`)에 새로 추가했다.

- **REGION/EXPERTISE와 달리 라벨을 복사해 두지 않는다**: `ActivityClassification`은
  `classificationId`라는 진짜 외래키로만 연결된다(REGION/EXPERTISE가
  `Subject.region`/`expertiseTags`에 라벨 문자열 자체를 복사해 두는 것과 다르다).
  그래서 라벨을 고치거나 두 분류를 병합해도 `relabelSubjectsForClassification`
  (Subject 쪽을 찾아 바꾸는 함수)을 실행할 필요가 전혀 없다.
- **찾은 뒤 고친 실제 버그**: 기존 `isClassificationDomain()`을 그대로 재사용해
  "이 domain이면 relabelSubjectsForClassification 실행"으로 분기하던 코드가
  있었는데, ACTIVITY_SERVICE를 그 목록에 추가하는 순간 이 분기가 true가 되어
  아무 의미 없이 `Subject.expertiseTags`를 뒤지는 조용한 버그가 될 뻔했다(실제
  피해는 없었을 것 — 그 라벨을 가진 expertiseTags가 있을 리 없어 0건만
  나왔겠지만, 의미상 틀린 코드였다). `SUBJECT_LABEL_DOMAINS = ["REGION",
  "EXPERTISE"]`라는 별도의 좁은 타입과 `isSubjectLabelDomain()`을 새로 만들어
  `relabelSubjectsForClassification`의 인자 타입 자체를 그걸로 좁혔다 — 나중에
  또 다른 domain을 추가할 때 이 재라벨링이 필요한지 깜빡해도, 필요 없는
  domain은 타입이 애초에 막아준다.
- **활동 상세 화면에 태그 편집을 넣었다**: 새 API
  `POST /api/activities/[activityId]/classify`가 체크박스로 제출된 전체
  집합을 한 번에 반영한다(하나씩 추가·삭제하는 API 여러 개보다 태그 편집에
  자연스럽다) — 선택 해제된 것은 지우고 새로 선택된 것만 추가한다. 권한·잠금
  규칙은 활동 정보 수정과 같다: 그 활동의 책임자만, 종료·취소된 활동은 안 된다
  (정정 이력 몫). 제출된 ID 중 실제로 존재하고 활성 상태인 ACTIVITY_SERVICE
  분류만 인정하고, 다른 domain의 ID나 사용 중지된 분류를 새로 붙이려는 값은
  조용히 무시한다.
- **사용 중지된 분류도 이미 붙어 있으면 계속 보여준다**: 체크박스 목록은 활성
  분류 전부 + 이미 이 활동에 붙어 있는데 그사이 사용 중지된 분류를 더해
  만든다 — 안 그러면 체크박스에서 사라진 채로 다음 저장 때 조용히 태그가
  떨어져 나간다(분류 관리 화면 자체의 "사용 중지 = 지우지 않고 새로 고를 수만
  없게" 원칙과 같다).
- 태그 목록(읽기 전용 배지)은 로그인한 누구에게나 보이고, 편집 폼만 책임자·
  잠기지 않은 활동으로 좁힌다. 모든 변경은 `AuditLog`(`entityType:
  "Activity", action: "UPDATE"`)에 태그 라벨 배열(전/후)로 남는다.

## 참여 신청·배치 흐름 (FR-05 구현)

```
[조합원]                                [활동 책임자]
/activities/[id]                        /activities/[id]
  └ 참여 신청(PROPOSED) ─────────────────→  ├ 수락 → ACCEPTED (startDate 채움)
                                           └ 거절 → CANCELLED
/my/participation
  ├ 신청 철회(PROPOSED일 때만) → CANCELLED   활동 책임자만 종료 처리 가능:
  └ 진행 시작(ACCEPTED일 때만) → IN_PROGRESS  ACCEPTED/IN_PROGRESS → ENDED (endDate 채움)
```

- **배치는 실적이 아니다(BR-02)**: `ActivityAssignment`는 "누가 참여하기로 했는가"만
  기록한다. 실제 기여는 별도로 `/my/contributions/new`에서 작성해야 한다 — 수락됐다고
  자동으로 기여가 생기지 않는다. `/my/participation`과 활동 상세 화면 모두 수락된
  참여 옆에 "이 활동으로 기록하기" 링크만 둔다.
- **ACCEPTED → IN_PROGRESS 전환은 본인이 한다**: 실제로 일을 시작했는지는 책임자보다
  본인이 더 정확히 알기 때문에, 수락·거절·종료(책임자 권한)와 달리 이 전환은
  신청 철회와 같은 원칙으로 본인만 할 수 있다(`POST
  /api/activity-assignments/[id]/start`). `ACCEPTED` 상태가 아니면(아직 `PROPOSED`거나
  이미 `IN_PROGRESS`/`ENDED`/`CANCELLED`면) 조용히 무시하고, 배정 본인이 아니면
  `forbidden`으로 막는다. 별도의 시작 시각 필드는 없다 — `startDate`는 이미 수락
  시점에 채워져 있으므로 상태만 바뀐다.
- **중복 신청 방지**: 이미 PROPOSED·ACCEPTED·IN_PROGRESS 상태의 신청이 있으면 같은
  활동에 다시 신청할 수 없다. 거절(CANCELLED)되거나 종료(ENDED)된 뒤에는 다시 신청할
  수 있다 — 실제로 거절 후 재신청, 재신청 철회까지 확인했다.
  이 로직은 최신 배정 하나가 아니라 "현재 열려 있는 상태"가 있는지로 판단하므로,
  과거 이력이 몇 건이든 관계없이 동작한다.
- **권한**: 수락·거절·종료는 그 활동의 `managerAccountId`만 할 수 있다(다른 관리자
  계정으로 시도하면 거부됨을 확인). 철회는 신청 본인만, 그리고 아직 PROPOSED일
  때만 가능하다 — 수락된 뒤에는 본인이 스스로 빠질 수 없고 책임자가 종료 처리해야
  한다(활동을 무단이탈처럼 보이지 않게 하기 위한 의도적 제약).
- 역할(`role`)은 자유 문자열이지만 v0.1 A05의 예시(책임/개발/강의/보조/운영/기록/자문)를
  선택지로 제공한다(`src/lib/assignment-labels.ts`).

## 기여 작성·확인 흐름 (FR-06/07 구현)

```
[조합원]                              [담당자]
/my/contributions/new                 /review
  ├ 임시저장(DRAFT) ──┐                  ├ 확인 → CONFIRMED
  │  (활동/필요 없어도 됨, BR-01)          │   (자기 자신의 기여는 거부: self_confirm)
  └ 제출(SUBMITTED) ──┼─────────────────┤
     (활동 또는 필요 필수)                 └ 보완 요청 → NEEDS_REVISION ──┐
                                                                        │
     ┌────────── 이어 작성(같은 submissionKey로 업데이트) ◄─────────────┘
     │
     └ 확인된 기여를 "정정 요청"하면 새 행(revisionOfId 연결)을 만들고,
       그 새 행이 확인되면 원본을 SUPERSEDED로 바꾼다(BR-03~05).
```

- **멱등성(BR-06/AT-04)**: 페이지를 새로 열 때마다 서버가 `submissionKey`를 새로 발급해
  숨은 필드에 넣는다. 같은 페이지에서 제출 버튼을 여러 번 눌러도 같은 키로 upsert되어
  한 건만 생긴다. 두 요청이 진짜로 동시에 도착해 둘 다 "아직 없음"으로 보고 생성을
  시도하는 경우에도, DB 유일 제약(P2002) 위반을 잡아 조용히 넘어가도록 처리했다 —
  실제로 3개 동시 요청을 보내 한 건만 생성됨을 확인했다(§검증 이력).
- **담당 범위(FR-07의 "담당 범위별 확인 대기 목록")**: "이 항목을 확인해도 되는가"는
  역할이 아니라 소유권(`Activity.managerAccountId`, `Need.assigneeAccountId`)으로 계속
  판단한다 — 역할이 있어도 남의 활동 제출물은 볼 수 없어야 하므로. 아래 "역할 기반
  접근 제어"가 추가한 것은 "이 화면 자체에 들어올 수 있는가"라는 한 단계 위의 문제다.
- **자가확인 제한(v1.0 §3)**: 확인(`/confirm`)은 작성자 본인이면 거부한다. 보완 요청은
  막지 않는다 — 스스로에게 더 해달라고 요청하는 것은 위험한 자가승인이 아니기 때문이다.
  "소규모 조직의 자가확인 예외"는 정책이 아직 없어(ADR-0001) 구현하지 않았다.
- **주체 연결**: 초대를 수락할 때 사무국이 미리 사람을 연결해두지 않았으면, 계정에 최소
  정보의 `Subject`(상태 `NEEDS_CONFIRMATION`)를 자동으로 만들어 연결한다 — 기여를
  남기려면 반드시 주체가 있어야 하기 때문이다. "사무국이 미리 연결해두는" 경로는
  이제 실제로 있다 — 초대 관리 화면의 "미리 연결할 사람" 선택지와 사람 미리 등록
  화면 참고.

## 첨부파일 (ADR-0004, v0.1 A06 구현)

첨부는 스키마(`Attachment`)에는 R1 설계 때부터 있었지만, 어디에 저장할지(S3/
MinIO 등)가 조합 결정 사항으로 남아 있어(ADR-0001) 업로드 화면 자체가 없었다.
**ADR-0004**로 "R1은 로컬 디스크에 저장하고, 다운로드는 인증 라우트로만 제공한다"고
임시 결정해 막힌 것을 풀었다 — 나중에 S3/MinIO로 옮길 때도 `src/lib/
attachment-storage.ts` 두 함수(저장·읽기)만 바꾸면 되도록 감싸 뒀고, 실제로 그
이전 코드 경로도 이제 있다("첨부파일 저장소 — S3/MinIO 지원" 절 참고). 기여
증빙(CONTRIBUTION)이 먼저 생겼고, 활동·상담·수요(ACTIVITY/NEED)는 나중에
같은 저장소·같은 다운로드·삭제 라우트를 공유하도록 확장했다.

### 기여 증빙 첨부파일

```
/my/contributions/new?id=…            [담당자] /review
  (임시저장·보완요청 상태에서만)              증빙 링크로 다운로드
  ├ 파일 첨부 → Attachment 생성            (활동 책임자·수요 담당자만)
  │  (SELF_REPORTED였다면 DOCUMENTED로 자동 승격)
  └ 첨부 삭제(소프트) → 남은 첨부가 0건이면 DOCUMENTED를 SELF_REPORTED로 되돌림
```

- **어디서 첨부하는가**: 새로 작성하는 화면(`/my/contributions/new`, `id` 없음)에는
  첨부 UI가 없다 — `Attachment.contributionId`가 실제 레코드를 가리켜야 하는데,
  아직 저장되지 않은 기여에는 붙일 대상이 없기 때문이다. 먼저 임시저장한 뒤
  "이어 작성"(`?id=...`)으로 들어와야 첨부 영역이 나타난다.
- **잠금 조건**: 첨부 추가·삭제는 그 기여가 `DRAFT`/`NEEDS_REVISION`일 때만 된다 —
  `?id=`로 들어오는 화면 자체가 이미 이 두 상태만 통과시키므로(그 외 상태는 목록으로
  리다이렉트) 화면에서는 항상 열려 있지만, API(`/api/contributions/[id]/attachments`,
  `/api/attachments/[id]/delete`)도 독립적으로 같은 조건을 다시 확인한다 — 제출·확인된
  기여에 몰래 증거를 끼워 넣거나 빼는 것을 막기 위해서다.
- **업로드 제한**: 이미지(JPEG/PNG/WEBP/GIF)·PDF·문서(Word/Excel/PowerPoint)·
  압축(ZIP)·마크다운/일반 텍스트만, 파일당 10MB까지(`src/lib/
  attachment-storage.ts`의 `ATTACHMENT_ALLOWED_MIME_TYPES`·
  `ATTACHMENT_MAX_SIZE_BYTES` — 문서·압축 형식은 "결과물 실제 파일 첨부"
  라운드에서 추가했다). 그 외 형식이나 용량 초과는 각각
  `error=attachment_type`/`attachment_too_large`로 거부한다. 원본 파일명은
  화면에 보여줄 때만 쓰고, 실제 저장 키(`fileKey`)는 서버가 무작위로 만든다 —
  경로 조작이나 파일명 충돌을 막기 위해서다.
- **증거 수준 자동 승격/강등**: v0.1 A06은 "증거 없는 자가신고도 허용하되 등급
  표시"라고 요구한다. 스키마에 있던 `Contribution.evidenceLevel`을 이번에 처음
  실제로 움직인다 — 자가신고(`SELF_REPORTED`) 상태에서 첫 증빙을 첨부하면
  자동으로 증빙 첨부됨(`DOCUMENTED`)으로 올라가고, 마지막 남은 첨부를 지우면
  다시 `SELF_REPORTED`로 되돌아간다. 참여자 확인(`PARTICIPANT_CONFIRMED`)처럼
  더 높은 등급이 이미 있으면(아직 그 등급을 매기는 화면은 없지만) 건드리지 않는다.
- **다운로드 권한**: 업로더 본인이거나, 그 기여가 딸린 활동의 책임자·상담의
  담당자(=`/review`에서 그 항목을 볼 수 있는 사람)만 내려받을 수 있다. `public/`
  폴더에 두지 않고 `/api/attachments/[id]/download`를 거치게 해 URL만 안다고
  아무나 못 받게 막았다.
- **삭제는 소프트 삭제, 파일은 남긴다**: 지운 첨부는 `deletedAt`만 채우고 실제
  파일은 디스크에 그대로 둔다 — 실수로 지운 파일을 되살릴 여지를 남기려는
  것이며(수동 복구는 아직 DB 조작으로만 가능), 다운로드 라우트는 `deletedAt`이
  있으면 무조건 거부한다.

### 활동·상담·수요·결과물 첨부파일

`Attachment.entityType`에 처음부터 있던 `ACTIVITY`·`NEED`를 실제로 채우고,
나중에(결과물 실제 파일 첨부 라운드) `DELIVERABLE`을 추가했다. 계획서·정산
자료·회의록·결과물 파일처럼 기여 증빙과는 성격이 다른 자료를 위한 것이라
화면·API는 따로 두되(`/api/activities/[activityId]/attachments`,
`/api/needs/[needId]/attachments`, `/api/deliverables/[id]/attachments`),
다운로드·삭제(`/api/attachments/[id]/delete`, `.../download`)는 기여 증빙과
하나의 라우트를 공유한다 — `attachment.entityType`으로 분기해 누가 담당자인지,
잠겼는지를 그때그때 다시 조회해 확인한다.

- **업로드 권한·잠금은 그 대상의 수정 권한과 같다**: 활동 첨부는 그 활동의
  `managerAccountId`만, 종료·취소(`CLOSED`/`CANCELLED`)면 잠긴다(활동 수정과
  똑같은 조건). 상담·수요 첨부는 그 건의 `assigneeAccountId`만, 사업화·종결
  (`CONVERTED`/`CLOSED`)이면 잠긴다(상담·수요 수정과 똑같은 조건). 결과물은
  "담당자 1명" 필드가 없어 `DELIVERABLE_ROLES` 보유자 전체가 업로드할 수
  있고, 보관(`archivedAt` 설정)되면 잠긴다 — 별도의 잠금 규칙을 새로 만들지
  않고 이미 있는 "이 상태에서는 못 고친다" 판단을 그대로 재사용한 것이다.
- **잠긴 뒤에도 기존 첨부는 그대로 보인다**: 잠금은 "추가·삭제"만 막는다.
  활동을 종료한 뒤에도 종료 전에 올린 첨부는 목록에 그대로 남고 다운로드도
  똑같이 된다 — 화면에서는 그 상태일 때 "첨부"·"삭제" 버튼 자체가 사라질 뿐이다.
- **목록은 담당자에게만 보인다**: 다운로드 권한이 업로더·담당자로 제한되는 것과
  같은 이유로, 첨부 섹션 자체를 활동 책임자·상담 담당자·(결과물은)
  `DELIVERABLE_ROLES` 보유자가 아닌 사람에게는 아예 보여주지 않는다 —
  눌러도 막히는 링크를 보여주는 것보다 화면에서부터 안 보이는 편이
  맞다고 판단했다.
- **정직하게 남겨둔 것**: ADR-0004가 명시하듯 이 저장 방식은 서버를 한 대만
  운영한다고 전제한다(수평 확장 불가), 백업 계획이 없다, 바이러스 검사를 하지
  않는다. (수평 확장·백업 문제는 아래 "첨부파일 저장소 — S3/MinIO 지원"으로
  옮기면 해결되지만, 옮기기 전까지는 여전히 이 전제 그대로다.)

## 첨부파일 저장소 — S3/MinIO 지원 (`src/lib/attachment-storage.ts`)

ADR-0004가 약속한 "나중에 S3/MinIO로 옮길 때는 이 파일 하나만 바꾸면 된다"를
실제로 지켰다 — 바꾼 게 아니라, 그 파일 **안에** 두 번째 저장 방식을 추가하고
환경변수로 고르게 했다. 업로드·다운로드 API 네 곳(활동·상담·수요·기여 첨부)은
이 파일이 내보내는 함수 이름과 시그니처가 그대로라 한 줄도 손대지 않았다.

- **환경변수 하나로 전환**: `ATTACHMENT_STORAGE_DRIVER`가 `"s3"`면 AWS SDK
  (`@aws-sdk/client-s3`)로 업로드·다운로드하고, 그 외(빈 값 포함, 기본값)에는
  지금까지의 로컬 디스크 코드를 그대로 쓴다. 아무 것도 설정하지 않은 기존
  배포는 동작이 전혀 바뀌지 않는다 — 새 배포에만 해당하는 선택 사항이다.
- **MinIO 등 자체 호스팅 S3 호환 서비스도 그대로 지원한다**: AWS S3 전용이
  아니라 `ATTACHMENT_S3_ENDPOINT`(예: `http://minio.internal:9000`)와
  `ATTACHMENT_S3_FORCE_PATH_STYLE=true`를 채우면 같은 코드로 MinIO 등에
  붙는다 — MinIO는 버추얼호스트 스타일 URL(`bucket.host/key`)을 지원하지 않는
  경우가 많아, path-style(`host/bucket/key`)을 강제하는 옵션이 따로 필요하다.
  자격 증명은 새 전용 환경변수를 만들지 않고 AWS SDK가 원래 읽는
  `AWS_ACCESS_KEY_ID`/`AWS_SECRET_ACCESS_KEY`(또는 IAM 역할 등 SDK 기본
  자격 증명 체인)를 그대로 쓴다.
- **DB의 `fileKey`는 드라이버와 무관하게 같은 값**: `generateAttachmentFileKey()`가
  만드는 무작위 키(로컬 파일명이자 S3 객체 키)는 두 드라이버에서 형식이 똑같다
  — 드라이버를 나중에 전환해도 기존 `Attachment` 레코드의 `fileKey`를 고칠
  필요가 없다(다만 그 시점까지 쌓인 실제 파일 자체를 새 버킷으로 옮기는 일은
  별도다 — 아래 "정직하게 남겨둔 것" 참고).
- **정직하게 남겨둔 것**: 실제 AWS S3나 실제 MinIO 서버가 아니라, 같은 S3 REST
  API를 구현한 로컬 목(mock) 서버(`s3rver`, npm 패키지, Docker 없이 실행)를
  띄워 놓고 실제 Next.js 서버 + 실제 HTTP 업로드·다운로드 API를 통해
  검증했다 — AWS SDK가 그 목 서버에 보낸 요청·응답은 진짜 S3와 같은 프로토콜을
  쓰므로 신뢰할 만한 검증이지만, 실제 AWS 계정 요금·리전 지연·IAM 정책 같은
  것까지 검증한 것은 아니다. 지금까지 로컬 디스크에 쌓인 첨부파일을 새 버킷으로
  옮기는 이관 스크립트도 없다("아직 없는 것" 참고) — 조합이 실제로 버킷을
  정하는 시점에 그때 쌓인 파일 개수만큼만 한 번 처리하면 되는 일이라 미리
  만들지 않았다.

## 우리 조합 = 상담·수요 화면 (`/needs`, FR-08 구현)

v0.1 §3.1 "필요·기회" 상태전이 다이어그램을 활동 상태 전이와 같은 방식으로
코드화했다(`src/lib/need-status.ts`). 이전까지 `ScreenPlaceholder`였던 화면을
실제 접수·목록·상태 관리로 채운다.

```mermaid
stateDiagram-v2
  [*] --> 접수(RECEIVED)
  접수(RECEIVED) --> 확인중(REVIEWING): review
  확인중(REVIEWING) --> 제안중(PROPOSING): propose
  확인중(REVIEWING) --> 종결(CLOSED): close
  제안중(PROPOSING) --> 사업화(CONVERTED): convert
  제안중(PROPOSING) --> 보류(ON_HOLD): hold
  제안중(PROPOSING) --> 종결(CLOSED): close
  보류(ON_HOLD) --> 확인중(REVIEWING): resume
  보류(ON_HOLD) --> 종결(CLOSED): close
  사업화(CONVERTED) --> [*]
  종결(CLOSED) --> [*]
```

- **접근 권한**: 목록(`/needs`)은 활동 목록과 같은 원칙 — 로그인한 누구나 볼 수 있고,
  "+ 새 상담·수요 접수" 링크와 `/needs/new`는 `ACTIVITY_OPERATIONS_ROLES`를 가진
  계정만 볼 수 있다. 상세 화면은 누구나 볼 수 있지만, 상태 전이(`상태 관리` 절)는
  그 상담·수요의 `assigneeAccountId`(담당자)만 할 수 있다 — 활동 상태 전이와 똑같은
  원칙("이 화면에 들어올 수 있는가"와 "이 항목을 처리할 수 있는가"를 분리)이다.
- **전이별 필수 조건을 v0.1 표 그대로 구현**: `NEED_TRANSITIONS`(`need-status.ts`)에
  전이마다 "어느 상태에서 가능한지"·"사유가 필수인지"를 선언하고, 전이 고유의
  추가 조건은 API에서 직접 확인한다.
  - **접수→확인중(`review`)**: "담당·다음 행동일"이 조건이다. 담당자는 접수 시 이미
    필수 입력이므로, 다음 행동일(`nextActionDate`)만 레코드에 없으면 이 전이에서
    같이 받는다.
  - **확인중→제안중(`propose`)**: "문제·대상·대안"이 조건이다. 문제(`content`)는
    접수 시 이미 필수이므로, 대상(`beneficiarySubjectId`)·대안(`nextAction`)만 레코드에
    없으면 이 전이에서 같이 받는다. 한 번 채워지면 다음에 이 상태를 다시 거쳐도
    다시 물어보지 않는다(보류→재개 후 재상신에서 확인).
  - **제안중→사업화(`convert`)**: "실행 합의·활동ID"가 조건이다. 활동을 선택하면
    `NeedActivityLink`(linkType `PRIMARY`)를 만든다. v0.1의 "동일 필요·활동·연결유형은
    유일하다; 중복 생성 방지" 규칙은 스키마의 `@@unique([needId, activityId, linkType])`
    제약과 P2002 캐치(기여 제출 멱등성과 같은 패턴)로 이중 보장한다.
  - **제안중→보류(`hold`)**: "사유·재검토일"이 조건이다. 활동의 보류와 같은 방식으로
    사유는 필수, 재검토일은 선택이며 둘 다 `AuditLog`에 남는다. 다이어그램상
    보류는 제안중에서만 빠질 수 있다(확인중→보류는 없음) — 표의 "진행→보류"를
    다이어그램 기준으로 해석한 것이다.
  - **보류→확인중(`resume`)**: 활동의 재개(직전 상태로 복귀)와 달리, 여기는 다이어그램이
    복귀 지점을 확인중 하나로 고정해뒀으므로 별도의 이력 조회 없이 바로
    `REVIEWING`으로 되돌린다.
  - **확인중·제안중·보류→종결(`close`)**: "종결유형·사유"가 조건이다. 스키마에 이미
    있던 `closeType`(자체 해결/타 기관 연계/진행 안 됨/철회/사업화됨)·`closeReason`
    필드를 이 시점에 처음 채운다.
- **"사업 책임자"를 담당자로 단순화**: v0.1 표는 사업화(`convert`) 전이의 수행자를
  "사업 책임자"라고 다르게 부르지만, 이 프로젝트에는 상담·수요 담당자와 활동
  책임자를 자동으로 연결할 권한 이양 규칙이 없다. 다른 모든 전이와 마찬가지로
  상담·수요의 `assigneeAccountId` 본인만 사업화 전이도 처리하도록 단순화했다.
- **관련 기여·연결된 활동 표시**: 상세 화면은 이 상담·수요로 남겨진 기여 건수와,
  사업화로 만들어진 `NeedActivityLink`(연결된 활동 링크)를 보여준다.
- **후속 필요 생성·접수 후 수정은 이후 별도 화면으로 구현했다**: 종결 후
  "새 요청은 원본을 참조하는 새 필요로 만든다"(v0.1)는 "상담·수요 후속 필요
  생성" 절에서, 접수 후 내용 수정은 "상담·수요 수정 화면" 절에서 각각 다룬다 —
  이 절을 처음 쓸 때는 둘 다 없었지만 지금은 있다.

## 역할 기반 접근 제어 (`src/lib/auth/roles.ts`)

`PermissionGrant`(사람별 역할·기간)를 근거로 두 가지를 제공한다.

- `hasAnyRole(accountId, roles)` / `getActiveRoles(accountId)`: 시작·종료일이 지금 유효한
  부여만 센다 — 임기가 끝난 임원이 계속 권한을 갖지 않는다. 실제로 만료된 부여로는
  막히고, 유효한 부여로는 통과하는 것을 확인했다(§검증 이력).
- `requireRole(roles)`: Server Component에서 "이 역할이 없으면 못 들어온다"를 강제한다.
  실패하면 `/login`이 아니라 `/forbidden`으로 보낸다 — 이미 로그인은 되어 있으니
  "다시 로그인하라"는 안내는 틀린 안내이기 때문이다. 지금 `/admin`(SECRETARIAT,
  SYSTEM_ADMIN)에 적용했다.

`/review`는 순수 역할 게이트를 쓰지 않고 `canAccessReviewInbox`라는 별도 함수를 쓴다 —
역할이 있거나(ACTIVITY_MANAGER 등) **또는** 실제로 어떤 활동·수요의 담당자로 지정되어
있으면 통과한다. 활동 등록 화면(`/activities/new`)이 생긴 지금도 책임자는 "활동 운영
역할을 가진 계정 중에서" 고르는 게 아니라 아무 ACTIVE 계정이나 지정할 수 있다 — 순수
역할 게이트를 썼다면 이런 "역할은 없지만 실제로 담당자로 지정된" 계정이 자기 활동의
제출물조차 확인할 수 없는 상황이 생겼을 것이다. 실제로 이 세 조합(역할 없음+담당 없음 → 차단,
역할 없음+담당 있음 → 통과, 담당 있어도 역할 없으면 `/admin`은 여전히 차단)을 모두
확인했다(§검증 이력).

### 역할 관리 화면 (`/admin/roles`)

`PermissionGrant`를 만들고 종료하는 화면이다. SECRETARIAT·SYSTEM_ADMIN만 들어올 수
있고, API(`/api/admin/roles/grant`, `/api/admin/roles/[id]/revoke`)도 화면과 별개로
같은 역할을 다시 확인한다 — 폼 렌더링을 거치지 않고 바로 POST가 올 수 있어서다.

- **범위 지정은 이제 선택형이다**: 역할을 전체(GLOBAL) 또는 특정 활동·기구
  (ACTIVITY/ORG_UNIT)로 좁힐 수 있다. "활동" 필드는 실제 활동 목록에서 고르는
  드롭다운이고("선택 안 함"이면 전체 범위), "기구" 필드는 `Subject`(type=ORG_UNIT)
  레코드가 하나라도 있으면 드롭다운으로, 없으면(지금은 항상 없음 — 기구 등록 화면
  자체가 없다) ID를 직접 입력하는 텍스트 입력으로 자동 전환된다. 두 필드는 화면에서
  분리돼 있지만 실제로는 "범위 하나"를 고르는 것이라, 둘 다 채워서 제출하면
  `scope_ambiguous`로 거부한다. `scopeType`이라는 별도 선택지는 없앴다 — 어느 필드가
  채워졌는지로 자동 결정된다.
- **범위 대상의 존재도 검증한다**: 예전에는 활동·기구 ID가 순수 자유 텍스트라
  존재하지 않는 ID를 넣어도 그대로 저장됐다. 지금은 활동 ID는 `Activity` 테이블에서,
  기구 ID는 `Subject`(type이 정확히 ORG_UNIT인지까지) 테이블에서 실존을 확인하고,
  없으면 `invalid_scope`로 거부한다.
- **목록에도 사람이 읽는 이름이 보인다**: 부여된 역할 목록은 원래 범위를 `scopeId`
  원문(UUID)으로 그대로 보여줬다. 이제 활동/기구 이름을 조회해 "특정 활동:
  ACT-0001 · 신규 테스트 활동"처럼 보여준다(조회에 실패하면 ID로 안전하게 대체).
- **종료는 삭제가 아니다**: "종료" 버튼은 `endDate`를 오늘로 채운다. 누가 언제까지 그
  역할을 가지고 있었는지 이력이 남는다(v0.1 §2.1 "삭제 대신 보관").
- **자기 잠금 방지**: 자신의 마지막 SECRETARIAT/SYSTEM_ADMIN 부여를 스스로 종료하려
  하면 막는다 — 그렇지 않으면 소규모 조직에서 관리자가 한 명뿐일 때 실수로 자기 자신을
  관리 화면에서 내쫓는 상황이 생긴다.
- 계정 목록에는 이메일·연결된 주체 이름·상태와 현재 유효한 역할만 보여준다(만료된
  과거 부여는 이 목록에서 숨긴다 — 바로 아래 "지난 역할 부여 이력"에서 따로 본다).
- **지난 역할 부여 이력**: 같은 화면 아래에 `endDate`가 지난(오늘보다 이전인)
  `PermissionGrant`를 최근 200건까지 모아 보여준다 — "종료" 버튼으로 끝낸 부여든
  임기가 자연히 끝난 부여든 구분 없이 여기로 넘어온다. 계정별로 묶지 않고 전체를
  `endDate` 내림차순 평평한 목록으로 보여준다(계정 수가 많아지면 계정별 중첩보다
  "최근에 끝난 순"이 더 유용하다고 판단). 범위 표시는 위 "부여" 목록과 같은
  `scopeLabel` 함수를 재사용한다.

### 초대 관리 화면 (`/admin/invitations`)

지금까지 초대장은 `prisma/bootstrap-admin.ts` 스크립트로만 만들 수 있었다. 이제
SECRETARIAT·SYSTEM_ADMIN이 화면에서 이메일과(선택적으로) 역할을 입력해 초대를 보낼
수 있다. 역할을 함께 지정하면 그 역할이 가입과 동시에 `PermissionGrant`로 부여되고,
그 역할이 TOTP 대상(BOARD/FINANCE/SECRETARIAT/SYSTEM_ADMIN)이면 가입 직후 TOTP 등록이
강제된다 — 이 흐름은 이미 accept-invitation route에 있던 로직 그대로다.

- **중복 방지**: 이미 가입된 이메일은 거부하고("역할 관리에서 부여하라"고 안내), 이미
  PENDING 상태인 초대가 있으면 새로 만들지 않고 재발송을 쓰라고 안내한다.
- **재발송은 같은 레코드를 재사용**: 새 토큰을 발급하고 만료일을 늘려 다시 보낸다.
  이전 토큰은 그 순간 무효가 된다(같은 Invitation 행의 tokenHash가 바뀌므로). 실제로
  이전 토큰으로 접속하면 거부되는 것을 확인했다.
- **취소는 상태만 REVOKED로 바꾼다** — 레코드를 지우지 않으므로 "누가 언제 초대를
  취소했는가"가 남는다(다만 "누가"는 아직 감사기록에 남기지 않는다).
- **주체(Subject) 미리 연결하기**: "미리 연결할 사람" 선택형이 생겼다. `Invitation.
  prelinkedSubjectId`는 스키마와 accept-invitation route 양쪽에 이미 있었지만(가입
  시 그 값이 있으면 새 주체를 안 만들고 그대로 쓰는 로직) 실제로 값을 넣는 화면이
  없었다 — 이번에 그 틈을 채웠다. 선택지는 계정이 아직 없는 사람 주체
  (`type=PERSON`, `account: null`)만 보여준다. 목록에 원하는 사람이 없으면 아래
  "사람 미리 등록" 화면에서 먼저 만들어야 한다.
- **같은 사람을 두 초대가 동시에 노리지 못하게 막는다**: 이미 다른 PENDING
  초대에 연결된 사람은 선택지에서 빠지고(화면), API도 다시 확인해
  `error=subject_already_invited`로 거부한다 — 그렇지 않으면 두 초대가 모두
  수락될 때 `Account.subjectId` 유일 제약을 두 번째 수락이 위반하게 된다.
  그래도 못 막는 경쟁(예: 다른 경로로 그 사이에 계정이 생기는 경우)에 대비해
  accept-invitation route도 계정 생성 시 유일 제약 위반(P2002)을 잡아
  `/login?error=prelink_conflict`로 안전하게 돌려보낸다 — 초대·주체 레코드가
  깨진 상태로 남지 않는다.
- **미리 연결된 사람은 목록에도 보인다**: 초대 목록에 "미리 연결: SUB-0010 ·
  이름"처럼 표시해, 이 초대가 수락되면 어떤 기존 사람에게 연결될지 미리 알 수
  있다.

### 사람 미리 등록 화면 (`/admin/subjects/new`)

주체(Subject) 미리 연결 기능이 실제로 쓸모 있으려면 연결할 대상 자체가 계정 없이
먼저 존재해야 한다. 지금까지 사람 주체(`type=PERSON`)는 초대를 수락할 때만
생길 수 있었다(계정과 항상 함께). 이 화면은 그 유일한 예외를 만든다 —
SECRETARIAT·SYSTEM_ADMIN이 계정 없이 사람 정보만 먼저 등록할 수 있다.

- **기구 등록과 같은 원칙, 더 적은 필드**: 이름(필수)·지역·전문영역/관심(둘 다
  분류표 기반 선택형)·연락처만 받는다. 책임 담당자·공개범위는 기구에만 해당하는
  개념이라 넣지 않았다.
- **상태는 항상 확인 대기**: `NEEDS_CONFIRMATION`으로 시작한다 — 본인이 아직
  이 정보를 확인한 적이 없기 때문이다(초대를 수락해 로그인한 뒤 `/my/profile`에서
  저장하는 순간 `ACTIVE`로 바뀐다, 자동 생성된 주체와 같은 규칙).
  자기 정보가 아닌데도 신뢰할 수 있는지 여부는 확인일(`confirmedAt`)이 계속 비어
  있다는 사실 자체로 드러난다.
- **등록하면 바로 초대 관리 화면으로**: 등록 성공 시 그 사람이 이미 선택된
  상태로 `/admin/invitations`에 도착한다(`?prelinked=<id>`) — 등록과 초대를
  분리된 화면으로 두면서도 두 단계를 자연스럽게 이어지게 했다.
- 등록한 뒤 목록에서 보거나 동명이인·중복을 정리(병합)하는 화면은 이제 있다
  ("사람 목록·병합 화면" 절 참고) — 이 절을 처음 쓸 때는 둘 다 없어서
  "정직하게 남겨둔 것"으로 적어 뒀었다.

### 기구 관리 화면 (`/admin/org-units`)

`Subject`(type=`ORG_UNIT`)를 만드는 화면이다. 역할 관리 화면의 "기구" 범위
선택형이 이미 기구 목록을 참조하고 있었지만(§"역할 관리 화면"), 그 목록에 넣을
기구를 만드는 화면 자체가 없어 DB를 직접 조작해야 했다 — 그 틈을 채운다.
SECRETARIAT·SYSTEM_ADMIN만 들어올 수 있고, `/api/admin/org-units/create`도
화면과 별개로 같은 역할을 다시 확인한다.

- **필드는 최소로**: 이름(필수), 지역·전문영역/관심(분류표 기반 선택형 — "분류
  관리 화면" 절 참고)·책임 담당자·공개범위는 모두 선택이다. 사람 주체(내 정보
  화면)와 달리 연락처·수신 동의 필드는 넣지 않았다 — 기구 자신이 로그인해서
  동의를 표시할 일이 없기 때문이다.
- **표시번호는 사람과 같은 채번을 쓴다**: `SUB-0001`처럼 접두사 `SUB`를 그대로
  쓴다 — `Subject`는 유형과 무관하게 하나의 채번 계열이라고 이미 정해져 있었다
  (초대 수락 시 자동 생성되는 사람 주체와 같은 방식, `src/lib/display-id.ts`).
- **등록하면 바로 다른 화면에 반영된다**: 새로 등록한 기구는 역할 관리 화면의
  "기구" 드롭다운에 즉시 나타난다(그 전까지 텍스트 입력이던 필드가 자동으로
  선택형으로 바뀐다) — 실제로 등록 직후 확인했다.
- **책임 담당자 지정만, 별도 권한 부여는 아니다**: `responsibleAccountId`는
  "이 기구를 관리하는 사람이 누구인지"를 기록하는 필드일 뿐, 그 계정에게 자동으로
  어떤 역할이나 권한 범위가 부여되지는 않는다 — 권한이 필요하면 역할 관리
  화면에서 별도로 부여해야 한다.

**기구 정보 수정 (`/admin/org-units/[id]/edit`)** — 등록 화면과 같은 필드(이름·
지역·전문영역·책임 담당자·공개범위)를 그대로 다시 보여주고 같은 검증을 쓴다.
내 정보 수정과 같은 원칙으로 이름이 바뀌면 옛 이름을 `previousNames`에 남기고,
변경 전·후 값을 `AuditLog`(entityType `"Subject"`, action `UPDATE`)에 남긴다 —
사람 주체 수정(`/my/profile`)과 코드 경로를 공유하지는 않지만 같은 패턴을 그대로
따랐다.

**기구 보관·복원** — v0.1 §2.1 "삭제 대신 보관" 원칙을 여기서도 지킨다. 목록의
"보관하기" 버튼은 그 기구의 `archivedAt`만 채우고(`AuditLog` action `ARCHIVE`),
실제로 지우지는 않는다. 보관된 기구는 등록 화면 목록과 역할 관리 화면의 "기구"
드롭다운 등 `archivedAt: null`을 거르는 모든 조회에서 자동으로 빠지지만, 이미
그 기구를 가리키고 있던 `PermissionGrant.scopeId`나 `Need.raisedBySubjectId` 같은
참조는 그대로 남는다 — 실제로 지우는 것이 아니기 때문이다. 목록 화면 아래
"보관된 기구" 섹션에서 "복원" 버튼으로 언제든 되돌릴 수 있다(`archivedAt`을 다시
`null`로, `AuditLog` action `UPDATE`) — 보관이 되돌릴 수 있는 결정이라는 것을
실제로 보장한다.
동명이인·중복 기구를 하나로 합치는 병합 화면은 별도 절("기구 병합 화면")로
아래에 다룬다.

### 분류 관리 화면 (`/admin/classifications`)

`Classification`(domain·code·label·active 조회표)은 R1 스키마 설계 때부터 있었지만
아무 화면도 쓰지 않았다. 지역·전문영역/관심 두 필드를 자유 텍스트에서 선택형으로
옮기면서 이번에 처음 실제로 채운다. SECRETARIAT·SYSTEM_ADMIN만 들어올 수 있고,
`/api/admin/classifications/*`도 화면과 별개로 같은 역할을 다시 확인한다.

- **도메인은 지금 두 가지로 고정했다**: `REGION`(지역)·`EXPERTISE`(전문영역·관심).
  `domain`은 스키마에서 자유 문자열이라 나중에 활동 서비스 분류 같은 다른 도메인이
  필요해지면 `src/lib/classification-labels.ts`의 `CLASSIFICATION_DOMAINS` 배열에
  추가하면 된다 — 화면 선택지도 그 배열을 그대로 읽으므로 같이 늘어난다.
- **코드는 서버가 정규화한다**: 사람이 입력한 코드(예: " seoul ")를 대문자·공백을
  밑줄로 바꿔 저장한다(`SEOUL`) — "seoul"과 "SEOUL"이 표기 차이만으로 별개
  레코드가 되는 것을 막는다. 정규화한 뒤에도 같은 (domain, code)가 있으면
  DB 유일 제약(P2002)을 잡아 `error=duplicate`로 거부한다.
- **삭제 대신 사용 중지**: `active` 플래그를 끄고 켤 뿐 레코드를 지우지 않는다 —
  지우면 그 분류를 이미 고른 사람·기구가 "무엇을 골랐었는지" 알 수 없게 되기
  때문이다. 사용 중지하면 그 즉시 다른 화면(내 정보, 기구 등록·수정)의 선택지에서
  빠지고, 다시 사용으로 켜면 즉시 돌아온다.
- **저장 방식은 참조가 아니라 문자열 복사**: 지역·전문영역 필드(`Subject.region`,
  `expertiseTags`)는 `Classification`을 외래키로 가리키지 않고, 고른 항목의
  `label` 문자열을 그대로 저장한다 — 스키마 마이그레이션 없이 넣을 수 있는
  가장 단순한 형태를 택한 것이다. 그 대신 라벨을 고치거나 병합할 때는 이미
  저장된 문자열까지 함께 옮겨야 한다("이름 수정"·"분류 병합" 항목 참고).
- **레거시 자유 텍스트를 잃지 않는다**: 이 기능 이전에 자유 텍스트로 저장된
  지역·전문영역 값(또는 나중에 분류를 사용 중지한 뒤에도 남아 있는 값)은 활성
  분류표에 없어도 그 항목의 수정 화면에서 "(목록에 없음)"이라고 표시된 채 계속
  선택지로 나타난다(`src/lib/classification-labels.ts`의
  `isAllowedControlledValue` — "활성 분류표에 있거나, 이 항목이 원래 갖고 있던
  값이면 허용"). 수정 화면 자체가 없는 새 등록(기구 등록)에는 이 예외가 없다 —
  처음부터 활성 분류표 값만 허용한다. 화면과 API 양쪽에서 같은 규칙을 다시
  검증한다(직접 API를 호출해 목록에 없는 값을 새로 끼워 넣는 것을 막기 위해서).
- **이름 수정(오타 정정)**: 각 항목의 "이름 수정"을 펼치면(`<details>`, JS 없이
  동작) 라벨만 바꾸는 작은 폼이 나온다. 코드·종류는 그대로 두고 라벨만 바꾸되,
  이미 그 라벨을 쓰고 있는 `Subject.region`/`expertiseTags`도 같은 트랜잭션
  안에서 새 라벨로 함께 바꾼다(`relabelSubjectsForClassification` —
  `expertiseTags`는 배열이라 `updateMany`로 원소 하나만 못 바꿔 건별로 고친다).
  그 종류에 이미 같은 이름이 있으면 `error=duplicate_label`로 거부하고 병합을
  쓰라고 안내한다. `AuditLog`(entityType `"Classification"`, action `UPDATE`)에
  전·후 라벨과 영향받은 사람·기구 수를 남긴다.
- **분류 병합 화면(`/admin/classifications/merge`)**: 같은 종류(도메인) 안에서
  중복 등록된 두 항목을 하나로 합친다 — 이름 수정과 같은 문자열 이전
  (`relabelSubjectsForClassification`)에 더해, `ActivityClassification.
  classificationId`(진짜 외래키)도 target으로 옮긴다. 같은 활동이 source·target
  둘 다에 이미 연결돼 있으면(중복 태깅) 유일 제약 `(activityId,
  classificationId)`에 걸리므로, 그 경우는 source 쪽 연결을 지우고 target
  연결만 남긴다. source는 지우지 않고 이미 있던 "사용 중지"(`active=false`)로
  물러나게 한다 — 별도 필드를 추가하지 않고 기존 개념을 재사용했다. target은
  반드시 사용 중인 분류여야 하지만, source는 이미 사용 중지된 분류(예전에
  개별적으로 꺼둔 오타 항목)를 나중에 정식으로 합치는 것도 허용한다. 흐름은
  기구·사람 병합과 같은 선택→미리보기(사람·기구 건수, 활동 건수)→확정 2단계.
- **병합 후보 자동 추천**: 라벨이 완전히 같거나 비슷한 항목을 관리자가 목록
  전체를 눈으로 훑어 찾아야 했던 것을 고쳤다(아래 "병합 후보 자동 추천(세
  화면 공통)" 절 참고) — 선택 폼 위에 "이름이 비슷한 후보" 카드로 나타난다.

### 기구 병합 화면 (`/admin/org-units/merge`)

동명이인·중복 등록된 기구를 하나로 합친다 — "아직 없는 것"에 남아 있던 마지막
틈이었다. 지우는 화면이 아니라 **옮기는** 화면이다: 없앨 기구(source)를 가리키던
모든 참조를 남길 기구(target)로 옮긴 뒤, source는 기구 보관과 똑같이
`archivedAt`만 채운다 — 실제로 지우지 않는다.

- **옮기는 참조 여섯 가지**: `Need.raisedBySubjectId`·`beneficiarySubjectId`(제기한/
  대상 상담·수요), `Activity.organizerSubjectId`(주최한 활동), `ActivityAssignment.
  subjectId`(참여 배정), `Contribution.contributorSubjectId`(기여),
  `PermissionGrant`(scopeType `ORG_UNIT`인 경우의 scopeId, 역할 범위) — 여기에
  source에 로그인 계정이 연결돼 있으면(`Account.subjectId`, 원래 기구는 로그인할
  일이 없어 거의 생기지 않는 상태) 그 계정도 target으로 옮긴다. 전부 한
  트랜잭션 안에서 처리해, 일부만 옮겨진 채 실패하는 중간 상태가 생기지 않는다.
  이 여섯 가지 참조 열거·개수 세기·이전 로직은 `src/lib/subject-merge.ts`에
  모아 아래 "사람 주체 병합 화면"과 공유한다 — Subject를 가리키는 새 필드가
  생기면 이 파일 한 곳만 고치면 두 병합 화면 모두에 반영된다.
- **미리보기 없이 바로 실행하지 않는다**: 화면은 두 단계다. 먼저 없앨 기구·남길
  기구를 고르는 GET 폼, 그다음 "이 여섯 항목이 몇 건씩 옮겨진다"는 개수를
  실제로 조회해 보여주는 미리보기(같은 화면을 쿼리스트링으로 다시 그린 것)와
  "병합 확정" 버튼이다. 되돌리기 번거로운 작업이라 실수로 한 번의 클릭만으로
  끝나지 않게 했다.
- **기구 자신의 정보는 옮기지 않는다**: 이름·지역·전문영역·책임 담당자 같은
  target 자신의 필드는 병합으로 바뀌지 않는다 — "참조를 정리한다"와 "정보를
  합친다"는 서로 다른 결정이라, 정보를 맞추고 싶으면 병합 전후로 기구 정보
  수정 화면에서 따로 고쳐야 한다.
- **막는 경우**: 같은 기구를 고르면(`error=same_subject`), 둘 중 하나가 이미
  보관된 상태면(`error=archived` — 먼저 복원해야 한다), 둘 다에 로그인 계정이
  연결돼 있으면(`error=account_conflict` — `Account.subjectId`가 유일 제약이라
  둘 다는 옮길 수 없다) 각각 거부한다. 화면(쿼리스트링 검증)과 API 양쪽에서
  같은 조건을 다시 확인한다.
- **병합 후에도 흔적이 남는다**: source를 보관하며 `AuditLog`(entityType
  `"Subject"`, action `ARCHIVE`)에 `afterData.mergedIntoSubjectId`로 어디로
  합쳐졌는지 남기고, `reason`에 "기구 병합: SUB-0009 · ...으로 참조를 옮기고
  보관함"처럼 사람이 읽는 설명도 남긴다 — 별도 스키마 필드(예: `mergedIntoId`)를
  추가하지 않고 이미 있던 `AuditLog.reason`·JSON 필드로 기록했다.
- **병합 후보 자동 추천**: 이름이 비슷한 기구를 관리자가 직접 찾지 않아도
  되게 했다(아래 "병합 후보 자동 추천(세 화면 공통)" 절 참고).

### 사람 목록·병합 화면 (`/admin/subjects`, `/admin/subjects/merge`)

동명이인이거나 중복 등록된 사람(Subject type=`PERSON`) 두 건을 하나로 합친다 —
"아직 없는 것"에 남아 있던 "사람 주체 동명이인·중복 정리". 기구 병합과 원리는
같지만(참조 이전은 `src/lib/subject-merge.ts` 공유), 사람은 원래 로그인
계정이 있는 게 정상이라는 점에서 실제로 다르게 부딪히는 지점이 있다.

- **먼저 찾을 목록이 필요했다**: 기구는 원래 `/admin/org-units`에 전체 목록이
  있었지만, 사람(PERSON) 주체는 등록 화면(`/admin/subjects/new`)만 있고
  목록이 없어 "동명이인이 있는지" 눈으로 확인할 방법이 없었다. `/admin/subjects`를
  새로 만들어 이름 검색(부분 일치)과 함께 표시번호·상태·지역·로그인 계정 연결
  여부를 보여준다 — 관리자 허브의 "사람 미리 등록" 항목은 이 목록 화면(사람
  관리)으로 통합했다.
- **로그인 계정이 있는 쪽을 미리 보여준다**: 기구 병합 미리보기는 로그인 계정
  존재 여부를 굳이 강조하지 않지만(원래 없는 게 정상이라), 사람 병합
  미리보기는 두 사람 각각의 계정 상태(이메일 또는 "없음")를 맨 위에 표시하고,
  선택 화면의 각 `<option>`에도 "계정: xxx@example.org"처럼 붙여 보여준다 —
  실수로 로그인 계정이 있는 쪽을 없앨 쪽(source)으로 고르지 않게 하기 위함이다.
- **둘 다 로그인 계정이 있으면 막는다(`error=account_conflict`)**: 기구
  병합에서는 이례적 상태를 막는 방어 코드였지만, 사람 병합에서는 이 조건이
  실제로 자주 걸린다 — 어느 로그인 정체성(이메일)을 남길지는 이 화면이 대신
  정할 문제가 아니라 조합의 판단이 필요한 문제이기 때문이다. 한쪽만 계정이
  있으면 정상적으로 병합되고, 그 계정은 target으로 옮겨간다(기구 병합과 동일).
- **이전 이름을 잃지 않는다**: source와 target의 이름이 다르면(오타로 두 번
  등록됐거나, 예전 이름으로 등록된 경우) target의 `previousNames`에 source의
  이름을 추가한다 — 내 정보 수정 시 이름을 바꿀 때와 같은 필드를 재사용한다.
  이름이 같으면(가장 흔한 "완전히 같은 이름 중복 등록" 경우) 아무것도
  추가하지 않는다.
- **정직하게 남겨둔 것**: 둘 다 로그인 계정이 있는 경우(같은 사람이 두 계정으로
  각각 가입한 경우)의 실제 통합 — 어느 이메일로 로그인하게 할지, 기존 세션은
  어떻게 할지 — 은 이 화면에서 처리하지 않는다. 그 경우는 계정 하나를 먼저
  정지·탈퇴 처리해 "계정이 없는 쪽"으로 만든 뒤에야 이 화면으로 병합할 수 있다.
- **병합 후보 자동 추천**: 동명이인을 관리자가 전체 목록에서 직접 찾지
  않아도 되게 했다(아래 절 참고).

## 병합 후보 자동 추천(세 화면 공통)

기구 병합·사람 병합·분류 병합 세 화면 모두 "병합할 후보를 자동으로 찾아
추천하는 기능은 없다 — 관리자가 목록에서 직접 찾아야 한다"는 같은 틈을
갖고 있었다. 외부 유사도 라이브러리 없이 레벤슈타인 거리(`src/lib/
text-similarity.ts`)만으로 "이름/라벨이 완전히 같거나 비슷한 쌍"을 찾아,
선택 폼 위에 공유 컴포넌트(`src/components/MergeSuggestions.tsx`)로
보여준다.

- **왜 레벤슈타인 거리만으로 충분한가**: 실제로 걸리는 중복 패턴은 복잡한
  의미 유사도가 아니라 단순한 표기 차이다 — 띄어쓰기만 다름("은평지역아동
  센터"/"은평 지역아동센터"), 접미사 차이("서울"/"서울시"), 단순 오타. 비교
  전에 공백을 지우고 소문자로 맞춰(`textSimilarity`) 이런 경우를 잡고, 점수는
  `1 - 편집거리/최장길이`로 0~1에 정규화해 임계값(기본 0.6)을 하나로 통일했다.
- **모든 쌍을 비교해도 괜찮다(O(n²))**: 조합 규모(기구·사람·분류 각각 많아야
  수백 건)에서는 전수 비교가 느리지 않다 — 인덱스나 사전 그룹핑 같은 최적화
  없이 가장 단순한 구현을 그대로 썼다. 점수 높은 순 상위 10쌍만 보여줘
  카드가 끝없이 길어지지 않게 한다.
- **분류 병합은 "지금 쓰이는" 라벨끼리만 비교한다**: 이미 사용 중지된 분류는
  정리가 끝난 셈이라 사용 중인(`active`) 분류들 사이의 중복만 찾는다 — 후보
  목록에 안 나온다고 사용 중지된 항목을 병합할 수 없는 건 아니다(선택 폼
  자체는 여전히 전부 보여준다).
- **추천은 링크일 뿐, 바로 실행하지 않는다**: "이 둘 병합하기 →"는 그 두
  항목의 `sourceId`/`targetId`(분류는 `domain`도)가 이미 채워진 채로 같은
  화면의 미리보기로 이동할 뿐이다 — 건수 확인·확정 버튼 등 기존 2단계
  안전장치를 그대로 거친다. 실제로 같은 대상인지는 추천이 아니라 관리자의
  판단이라는 점을 카드 설명에도 명시했다.

### 계정 상태 관리 화면 (`/admin/accounts`, FR-01 구현)

관리자 허브에 마지막까지 남아 있던 자리표시자 화면(FR-01 "계정 상태")을 채웠다.
그동안 계정을 정지·탈퇴 처리하려면 DB를 직접 만져야 했다. 활동·상담 상태표와
같은 방식으로 상태표 하나(`src/lib/account-status.ts`)에 "어느 상태에서 어느
동작이 가능한지"·"사유가 필수인지"를 선언한다(`activate`/`suspend`/
`reactivate`/`withdraw`/`rejoin`).

- **세션을 따로 폐기할 필요가 없다**: `getActiveSession()`(session.ts)이 매
  요청마다 `account.status !== "ACTIVE"`를 확인하고 있었으므로(인증 흐름
  구현 때부터 있던 코드), 이 화면은 `Account.status`만 바꾸면 된다 — 이미
  로그인된 세션 쿠키가 남아 있어도 그 다음 요청부터 바로 막히거나(정지·탈퇴)
  풀린다(재활성화·재가입). 실제로 정지 전에 발급받은 세션 쿠키로 테스트해
  확인했다(아래 검증 이력 참고).
- **자기 자신은 절대 못 바꾼다**: 역할 종료 화면은 "본인이 마지막 관리자
  권한을 스스로 회수하는 것"만 막는(남은 관리자가 있으면 허용) 상대적
  규칙이었지만, 계정 상태는 그 사람의 접근 전체를 막는 것이라 다른 관리자가
  남아 있는지와 무관하게 자기 자신에게는 아예 적용할 수 없게 했다
  (`error=cannot_change_self`).
- **정지·탈퇴만 사유가 필수다**: 제한 상태로 들어가는 동작(`suspend`,
  `withdraw`)은 사유를 반드시 남기지만, 그 반대(`reactivate`, `rejoin`)는
  기구 복원과 같은 이유로 사유를 요구하지 않는다 — 제한을 푸는 쪽은 "긍정적"
  결정으로 본다.
- **PENDING→ACTIVE(`activate`)는 지금 실제로 쓰이지 않는다**: 초대 수락 시
  계정을 항상 바로 ACTIVE로 만들기 때문에(코드 전체를 확인함) 스키마 기본값
  (`@default(PENDING)`)에 실제로 도달하는 경로가 없다. 그래도 스키마와 맞춰
  전이표에 넣어 두어, 나중에 그런 계정이 생기더라도 이 화면에서 바로 처리할
  수 있게 방어적으로 남겼다.
- 모든 전이는 `AuditLog`(`entityType: "Account"`, `action: "STATUS_CHANGE"`)에
  행위자·이전/이후 상태·사유와 함께 남아 `/admin/audit-log`에서 조회된다.
- **TOTP 재설정(`POST /api/admin/accounts/[id]/reset-totp`)**: 계정 상태와는
  다른 문제지만 같은 화면에 자연스럽게 붙는다 — 임원·재무·운영관리자 등
  TOTP가 강제되는 역할(`ELEVATED_ROLES`)인 계정이 기기와 복구 코드 10개를
  모두 잃어버리면 `/login/totp`에 코드·복구코드 입력 칸만 있어 앱 안에
  복구 수단이 전혀 없었다 — 지금까지는 DB를 직접 고쳐야만 풀렸다. 이 버튼
  하나로 `totpEnabledAt`·`totpSecretCiphertext`를 지우고 남아 있던
  `TotpRecoveryCode`를 전부 삭제해, 다음 로그인 때 `/login/totp/setup`에서
  새로 등록하게 한다. 혹시 남아 있는 세션이 있으면
  `revokeAllSessionsForAccount`로 함께 끊어 재인증을 강제한다(이 함수는
  그동안 정의돼 있었지만 실제로 쓰이는 곳이 없었다 — 계정 정지·탈퇴는
  `getActiveSession()`의 매 요청 상태 확인만으로 충분해 애초에 필요 없었다).
  사유를 반드시 남기고(suspend·withdraw와 같은 원칙), `AuditLog`
  (`entityType: "Account"`, `action: "UPDATE"`)에 지워진 복구코드 수까지
  남긴다. 이미 TOTP가 등록되지 않은 계정에는 이 버튼 자체가 나타나지 않는다.
- **자기 자신의 TOTP는 재설정할 수 없다**: 계정 상태 자기 변경 금지와 같은
  모양이지만 이유는 다르다 — 세션을 탈취한 사람이 스스로 자기(피해자) 계정의
  2단계 인증을 꺼버리고 자기 기기로 다시 등록해 원래 소유자를 완전히 몰아낼
  수 있는 경로를 막기 위해서다. 다른 관리자가 처리하게(두 사람 확인) 했다.

## 상태 이력 조회 화면 (`/admin/audit-log`)

활동 상태 전이·수정, 상담·수요 상태 전이, 내 정보(Subject) 수정이 모두
`AuditLog`에 남고 있었지만, 그동안 그 이력을 사람이 보는 화면이 없어 DB를 직접
조회해야 했다. v1.0 §3 역할표가 "감사기록은 시스템 관리자 몫"이라고 명시하므로
SECRETARIAT·SYSTEM_ADMIN만 들어올 수 있다(`/admin`의 다른 화면과 같은 권한).

- **필터는 실제 데이터에서 뽑는다**: "종류"(entityType) 드롭다운은 하드코딩한
  목록이 아니라 `AuditLog` 테이블에 실제로 쓰인 값을 조회해 채운다 — 나중에 다른
  기능이 새 entityType으로 로그를 남기기 시작해도 이 화면을 고칠 필요가 없다.
  "대상 ID"로 특정 활동·상담·수요 하나의 이력만 좁혀볼 수도 있다.
- **바뀐 값만 보여준다**: `beforeData`/`afterData`(JSON)를 그대로 덤프하지 않고,
  두 값이 다른 키만 뽑아 "key: 이전값 → 이후값"으로 보여준다(`src/lib/
  audit-labels.ts`의 `diffAuditData`). 활동 상태 전이 하나만 있는 로그는
  `status: PENDING_APPROVAL → PLANNING`처럼 한 줄로, 활동 정보 수정처럼 여러
  필드가 한 번에 바뀐 로그는 그 필드 수만큼 여러 줄로 나온다.
- **대상으로 바로 이동**: entityType이 `Activity`·`Need`이면 대상 ID를 그
  활동·상담 상세 화면으로 가는 링크로 보여준다. 그 외(예: `Subject`)는 아직 상세
  화면이 없어 ID만 보여준다.
- **행위자는 이메일로 표시**: `actorAccountId`(계정 ID)를 그대로 보여주지 않고
  이메일·전화번호로 바꿔 보여준다. 시스템이 자동으로 남긴 로그(행위자 없음)는
  "시스템"으로 표시한다(지금은 모든 로그에 행위자가 있지만, 앞으로 배치
  작업 등이 생기면 대비한다).
- **페이지네이션**: 처음엔 최근 200건만 보여주고 더 과거로 갈 방법이 없었다
  ("정직하게 남겨둔 것"에 있던 틈). 50건씩 페이지를 나누고(`src/lib/
  audit-labels.ts`의 `AUDIT_LOG_PAGE_SIZE`), `count`로 전체 건수를 먼저 구한
  뒤 요청된 `page`가 마지막 페이지를 넘으면(필터를 바꿔 결과가 줄어든 경우 등)
  조용히 마지막 페이지로 맞춘다 — 빈 화면 대신 있는 결과를 보여준다. 이전·다음
  링크는 일반 `<a>`라 자바스크립트 없이도 동작하고, 종류·대상 ID 필터를 그대로
  유지한 채 페이지만 바꾼다. 페이지 이동 UI(`src/components/
  AuditLogPagination.tsx`)는 아래 "내 담당 이력" 화면과 공유한다.
- 로그 한 건을 렌더링하는 부분(시각·행위자·변경분·사유)은 `src/components/
  AuditLogEntries.tsx`로 분리해 아래 "내 담당 이력" 화면과 공유한다 — 둘의
  차이는 필터링 범위뿐이다.

## 내 담당 이력 화면 (`/my/audit-log`)

`/admin/audit-log`는 v1.0 역할표대로 시스템 관리자 전용으로 좁혀 뒀지만, 그 결과
활동 책임자·상담 담당자는 자기가 맡은 항목이라도 변경 이력을 볼 방법이 없었다 —
이 화면이 그 틈을 채운다.

- **역할 게이트가 아니라 조회 범위로 막는다**: 로그인만 하면 누구나 들어올 수
  있다("내 참여"·"내 정보"처럼) — 대신 조회 자체를 "내가 `managerAccountId`인
  활동" 또는 "내가 `assigneeAccountId`인 상담·수요"의 로그로 미리 좁힌다. 남의
  활동·상담을 관리자 화면처럼 자유롭게 찾아볼 수는 없다 — `entityId`를 직접
  URL에 넣어 우회해도, 애초에 그 항목이 내 것이 아니면 필터링된 목록에 없으므로
  결과가 비어 있다.
- **활동 정정 이력도 자연히 따라온다**: 정정된 원본과 새 활동 모두
  `managerAccountId`가 (보통) 같은 사람이라, 원본의 종료 시점 로그와 정정
  생성·이관 로그가 한 목록에 같이 나온다 — 별도로 "정정 이력만 모아 보기"를
  만들지 않아도 이미 시간순으로 섞여 보인다.
- **어디서 들어가는가**: 내 정보 화면("내 담당 이력 보기"), 그리고 활동·상담
  상세 화면에 각각 "이 활동/상담·수요 변경 이력 →" 링크를 달아 해당 항목의
  `entityId`로 이미 좁혀진 채로 들어갈 수 있다.
- **정직하게 남겨둔 것**: 관리자 화면과 달리 필터의 "종류" 선택지는 Activity·
  Need 둘로 고정했다(관리자 화면처럼 실제 데이터에서 뽑지 않는다) — 이 화면의
  조회 범위 자체가 애초에 이 둘뿐이기 때문이다.
- **페이지네이션**: 위 "상태 이력 조회" 화면과 같은 방식(50건씩, `count` 기반
  페이지 클램프, 필터 유지)을 그대로 쓴다 — 조회 범위를 "내가 담당하는 항목"으로
  좁히는 `where` 절만 다르고, 건수 세기·페이지 자르기·이동 UI는 전부 공유한다.

## 홈 화면 (`/`, v1.0 §6 구현 + FR-26 공통 홈, v1.1 개발계획서)

이전까지 `ScreenPlaceholder`였던 첫 진입 화면을 v1.0 §6이 요구하는 "참여 중인 활동,
기록하기, 보완 요청, 최근 확인 결과"로 채운 뒤, v1.1 FR-26 요청("정보 생산자(임원·
사무국)보다 정보를 얻는 조합원 관점을 우선, 지금까지 만든 것에 구애받지 않고 심플한
정보 공유 환경부터")으로 화면 위쪽에 조합 전체 공통 영역을 새로 얹었다. 화면은
이제 두 층이다 — 위는 로그인한 조합원 누구나(`subjectId` 없는 계정도) 보는 공통
영역, 아래는 본인 참여·기여를 모은 "나의 활동"(기존 내용을 그대로 옮긴 것, v1.1이
명시한 "개인 홈 기능 보존").

- **"이번 주 조합 일정"**: 오늘이 속한 주(월요일~일요일, UTC 자정 기준 —
  `/calendar`와 같은 날짜 계산 원칙)에 계획일정이 겹치는 활동을 모아 보여준다.
  새 모델·새 날짜 필드는 없다 — `/calendar`가 쓰는 것과 같은 `Activity.
  plannedStartDate`/`plannedEndDate` 겹침 조건이다. 활동 가시성 필터
  (`activityVisibilityWhere`, FR-25)를 그대로 적용해 권한 밖 활동은 여기에도
  새지 않는다.
- **"최근 조합 소식"은 활동·결정·공유글을 날짜순으로 섞은 것이다**: 처음
  만들 때는 조합원이 직접 쓰는 게시물 모델(`MemberPost`, FR-27)이 없어
  활동·결정만 모았지만, FR-27이 생긴 뒤에는 게시됨(PUBLISHED)+조합원
  공개(MEMBER)인 공유글도 같은 목록에 섞는다("공유글(MemberPost) — FR-27"
  절 참고). 활동은 가시성 필터(`activityVisibilityWhere`, FR-25)를 적용하고,
  결정은 `Decision`에 visibility 필드 자체가 없어 `/decisions`와 같이
  전부 공개로 취급한다. 최대 8건, 날짜 내림차순.
- **`subjectId` 없는 계정도 공통 영역은 본다**: 예전엔 계정에 연결된 `Subject`가
  없으면("아직 사람 정보가 연결되지 않은 신규 계정" 등) 홈 화면 전체를
  에러 문구로 막아버렸다 — FR-26의 핵심 요구("신규/일반 조합원이 로그인 후
  최근 일정·활동을 바로 발견")와 정면으로 어긋나는 동작이었다. 이제는 공통
  영역(이번 주 일정·최근 소식)은 항상 보여주고, "나의 활동" 절 안에서만 "사람
  정보가 없다"는 안내를 좁혀서 보여준다 — 담당자로서 처리할 일·운영 현황
  카드는 애초에 `accountId`만으로 조회돼 `subjectId`가 없어도 원래 보였어야
  했는데, 이전 코드는 그 앞단 에러 때문에 이마저 가려져 있었다.

- **세 묶음으로 구성**: "참여 중인 활동"은 `ActivityAssignment.status`가
  `ACCEPTED`/`IN_PROGRESS`인 것, "보완 요청"은 `Contribution.status`가
  `NEEDS_REVISION`인 것, "최근 확인 결과"는 `CONFIRMED`인 것 중 최근 5건이다 —
  각각 참여 신청·배치 흐름과 기여 작성·확인 흐름에서 이미 쓰던 상태값을 그대로
  재사용할 뿐, 홈 화면을 위한 별도 필드는 추가하지 않았다.
  - **활동 카드마다 바로 기록하기 링크**: 참여 중인 활동 각각에 "이 활동으로
    기록하기" 링크를 달아 `/my/contributions/new?activityId=...`로 바로 들어가게
    했다 — 기록하기 화면까지 가서 다시 활동을 찾아 선택하는 단계를 없앤다.
  - **보완 요청 카드마다 재제출 링크**: 보완 요청된 기여 각각에 사유(빨간 글자)와
    "보완해서 다시 제출" 링크(`/my/contributions/new?id=...`)를 함께 보여준다 —
    기존 "내 기여" 목록에 있던 것과 같은 이어 작성 링크를 홈에서도 바로 쓸 수 있게
    한 것이다.
- **역할에 따라 추가 섹션이 얹힌다(v0.1 §4.2/4.5 구현)**: 조합원 기본 구성(위
  세 묶음)은 누구나 똑같이 보되, 그 위에 역할별 요약 카드를 조건부로 얹는다.
  둘 다 "보여줄 게 있을 때만" 나타난다 — 자격은 있지만 처리할 항목이 0건이면
  섹션 자체가 안 뜬다(빈 카드로 화면을 채우지 않기 위함).
  - **담당자로서 처리할 일**: `canAccessReviewInbox`(역할이 있거나 실제 담당
    활동·상담이 있음 — `/review` 접근 자격과 같은 판정)가 있으면, 확인 대기
    기여(`/review`와 정확히 같은 조건: `status=SUBMITTED`이고 본인이 관리하는
    활동·담당하는 상담), 본인이 관리하는 활동의 참여 신청 대기
    (`ActivityAssignment.status=PROPOSED`), 본인이 담당하는 상담·수요 중
    확인을 시작하지 않은 건(`status=RECEIVED`) 세 가지를 건수와 함께 보여주고
    각각 해당 화면으로 링크한다.
  - **운영 현황**: SECRETARIAT·SYSTEM_ADMIN 역할이 있으면, 조합 전체 기준으로
    응답 대기 중인 초대(`status=PENDING`)와 아직 확인을 시작하지 않은
    상담·수요(`status=RECEIVED`, 담당자 무관 전체 건수)를 보여준다 — 위
    "담당자로서 처리할 일"이 "내가 담당하는 것"만 보는 것과 달리, 이건
    "조합 전체에서 새로 들어와 아무도 아직 손대지 않은 것"을 보는 사무국
    관점이다(v0.1 §4.2 "미응답 필요").
  - **정직하게 남겨둔 것**: v0.1 §4.5가 그리는 사업 책임자 화면의 예산·청구·
    성과 탭, §4.2의 마감·지연 청구 등은 계약·청구·성과 지표 데이터가 R1
    스키마에 없어 옮기지 못했다 — 지금은 이미 있는 화면으로 이어주는
    요약 카드로 범위를 좁혔다.
- **주체가 연결되지 않은 계정을 방어**: 계정에 `Subject`가 없는 상태를 대비해,
  그 경우 "나의 활동" 절 안에서만 "계정에 연결된 사람 정보가 없습니다" 안내를
  보여준다 — 예전엔 화면 전체를 이 안내로 막았지만(FR-26 공통 홈 라운드에서
  고침), 공통 영역(이번 주 조합 일정·최근 조합 소식)은 `Subject` 없이도 봐야
  하므로 안내를 그 절 하나로 좁혔다.
- **안 읽은 알림 배너**: 안 읽은 `Notification`이 있으면 맨 위에 "새 알림이 N건
  있습니다"라는 배너를 띄운다(§"알림 화면" 참고).

## 공유글(`MemberPost`) — FR-27, v1.1 개발계획서 "공유글/일정 빠른 작성·편집·철회"

FR-26(공통 홈)을 만들 때 "아직 조합원이 직접 쓰는 소식 게시물 모델이
없다"고 남겨 둔 선행 과제다. Activity·Decision 같은 "운영 기록"과는 다른
새 모델이다 — 기획서 4.2절이 원칙을 분명히 한다: 공유글은 관리용 원본의
전체 사본이 아니라 **공개에 알맞게 선택된 표현**이다. 그래서 `MemberPost`는
기존 어떤 모델의 필드도 그대로 베끼지 않고, "무엇을, 어느 단위가, 누구에게,
어떤 상태로 알렸는가"만 담는다.

- **게시 단위(기구) 범위 권한을 처음으로 실제 소비한다**: "단위별 주
  게시자와 대체 게시자를 지정한다"(§6)는 요청을, 새 권한 개념을 만들지
  않고 이미 있던 `PermissionGrant(scopeType=ORG_UNIT, scopeId=그 기구
  Subject.id)`로 그대로 구현했다(`src/lib/member-post-roles.ts`의
  `canPublishForOrgUnit`/`getPublishableOrgUnits`). 역할 관리 화면
  (`/admin/roles`)은 이 범위 부여를 만드는 화면이 R2 때부터 이미 있었지만,
  실제로 그 부여를 검사해 쓰는 기능은 이번이 처음이다 — 오래 묵혀 둔
  인프라를 그대로 꺼내 쓴 경우다. 전역 운영 역할
  (`ACTIVITY_OPERATIONS_ROLES`)을 가진 계정은 모든 단위에 게시할 수 있다 —
  이 코드베이스 전반에서 같은 역할이 이미 "운영 전반을 다루는 자격"으로
  쓰이는 것과 같은 원칙.
- **게시 상태와 공개 범위는 서로 다른 축이다(기획서 5절 권고)**:
  `publicationState`(DRAFT/PUBLISHED/WITHDRAWN)는 "이 글이 공개 절차를
  거쳤는가"를, `audience`(Visibility 재사용 — MEMBER/TEAM/RESTRICTED/
  PENDING_REVIEW)는 "공개되면 누가 보는가"를 가른다. 같은 PUBLISHED 글도
  TEAM 공개면 그 단위 게시 담당자만, MEMBER 공개면 조합원 전체가 본다.
  기본값은 TEAM(§5 "기본 TEAM/초안, '전체 조합원에게 게시'는 명시적
  행동") — 작성 폼의 두 제출 버튼("임시저장"/"조합원에게 게시")이 그
  명시적 행동이다.
- **공통 가시성 함수를 그대로 확장했다(FR-25 원칙 재사용)**:
  `src/lib/visibility.ts`의 `memberPostVisibilityWhere`가 Activity·Need·
  Deliverable과 같은 모양이다 — 목록·상세가 같은 WHERE 조각을 공유하고,
  허용 안 되면 상세는 404로 존재를 숨긴다. 허용 범위: 일반 조합원은
  "PUBLISHED + MEMBER 공개"만; 작성자 본인은 상태·범위 무관하게 항상;
  그 단위 게시 권한 보유자(대체 게시자 포함)는 그 단위의 글을 전부(임시
  저장·철회·TEAM 공개 포함) — 같은 단위를 맡은 다른 게시 담당자가 서로의
  초안을 검토·이어받을 수 있어야 하기 때문이다; 운영 역할 보유자는 전체.
- **홈(FR-26)·달력(FR-14)에 바로 반영된다**: "최근 조합 소식"에 활동·
  결정과 함께 게시됨+MEMBER 공개 공유글이 날짜순으로 섞여 나오고,
  "이번 주 조합 일정"에는 일정형(`kind=EVENT`) 공유글이 이번 주 활동
  일정과 섞여 나온다. `/calendar` 격자에도 같은 일정형 공유글이 파란
  배지("일정 · …")로 추가됐다 — 업무(노랑)·활동(초록)과 같은 자리에
  하나 더 끼워 넣은 것뿐, 격자·월별 네비게이션 로직은 그대로다. 둘 다
  PUBLISHED+MEMBER만 보여준다 — 이 두 자리는 조합원 누구나 보는 공통
  자리라, TEAM/RESTRICTED 공개범위 글은 해당 단위 게시 담당자가
  `/posts`에서 따로 본다.
- **최소 입력 폼(§4.1)**: 유형·게시 단위·제목·내용만 실질적으로 필수다
  (유형이 "일정"이면 시작일도 필수 — 서버가 검증). 실제 발생일과 일정
  (시작·종료일)은 서로 다른 필드다(§4.2 "발생일과 게시일을 분리") — 활동
  소식은 발생일만, 일정 글은 시작·종료일을 쓴다. 관련 활동 연결은
  선택이고, 그 드롭다운도 `activityVisibilityWhere`를 적용해 제목이
  새지 않는다.
- **의도적으로 좁힌 범위**: 댓글·피드백(FR-30)과 활동단위 전용 페이지
  (FR-29)는 이제 있다("활동단위(`/org-units`) — FR-29"와 "공유글 댓글
  (`MemberComment`) — FR-30" 절 참고). 일정 진행 상태(`PostEventStatus`:
  예정/진행 중/완료/변경·취소)는 필드만 만들어 뒀고, 상태를 바꾸는 화면은
  아직 없다(등록 시 항상 `SCHEDULED`로 시작) — "실제 운영 상황이 확인될
  때" 수동으로 바뀌는 것이라 급하지 않다고 봤다. 상세 글 확장(요약과
  별개의 긴 본문)도 기획서가 "선택적으로 확장 가능"이라고만 해 이번엔
  단일 `body` 필드로 좁혔다.

## 활동단위(`/org-units`) — FR-29

공유글(FR-27)이 어느 단위(기구)가 쓴 것인지는 보이지만, 그 단위 자체를
둘러보는 화면은 없었다 — 한 단위의 소식을 모아 보려면 이 화면이
필요하다.

- **`Subject.visibility`를 처음으로 실제 소비한다**: FR-25 2단계에서 "Subject
  자체를 직접 열람하는 화면이 없어 급하지 않다"고 남겨 둔 바로 그 필드다.
  이번에 일반 조합원이 직접 여는 화면(`/org-units`, `/org-units/[id]`)이
  생겨 `src/lib/visibility.ts`의 `orgUnitVisibilityWhere`가 이 필드를
  실제로 거른다. 등급별 허용 범위는 MemberPost와 같은 모양이다 —
  MEMBER는 누구나; 그 단위 담당자(`responsibleAccountId`)·게시 권한
  보유자(대체 게시자 포함, ORG_UNIT 범위 `PermissionGrant`)는 자기
  단위를 항상; 운영 역할은 전체.
- **단위 상세는 그 단위의 소식과 활동을 한 화면에 모은다**: 공유글은
  `memberPostVisibilityWhere` + `organizationSubjectId` 조건으로,
  활동은 `activityVisibilityWhere` + `organizerSubjectId`(기존
  `ActivityOrganizerSubject` 관계) 조건으로 각자의 가시성 필터를 그대로
  적용한다 — 단위를 볼 수 있다고 그 단위의 비공개 글·활동까지 보이는 건
  아니다.
- **`/posts` 목록·상세의 단위 이름이 이 화면으로 이어진다**: 공유글
  목록·상세에 나오는 게시 단위 이름을 `/org-units/[id]`로 링크했다 —
  공유글을 읽다가 "이 단위가 또 뭘 했지"로 바로 넘어갈 수 있게.

## 공유글 댓글(`MemberComment`) — FR-30

v1.1 문서의 "일반 조합원은 우선 열람+댓글까지만 가능"(§6) 원칙을 그대로
따른다 — 댓글을 달기 위한 별도 자격은 없다. 공유글을 볼 수 있는 사람이면
(`memberPostVisibilityWhere`를 통과하면) 누구나 댓글을 달 수 있다.

- **점수화·순위 없음(기획서 명시 배제)**: 시간순으로만 쌓이는 단순한 1단
  댓글이다. 좋아요·추천·대댓글·고정 같은 기능은 없다.
  `ParticipationPoint`(FR-34, 열람 참여 포인트)와도 무관하다 — 댓글
  작성이 포인트로 이어지지 않는다(아직 FR-34 자체가 없기도 하다).
- **삭제는 소프트 삭제다**: 이 코드베이스 전체가 하드 삭제 없이 상태로만
  기록을 남기는 것과 같은 원칙으로, `archivedAt`/`archivedBy`만 채운다.
  작성자 본인이거나 그 글이 속한 단위의 게시 권한 보유자(대체 게시자
  포함, `canPublishForOrgUnit`)만 지울 수 있다 — 후자는 부적절한 댓글을
  그 단위 담당자가 치울 수 있어야 한다는 모더레이션 요구다.
- **새 댓글은 글 작성자에게 알림이 간다**: 기존 `Notification`/`notify()`
  헬퍼(FR-10)를 그대로 재사용해 `POST_COMMENTED` 유형을 하나 추가했다.
  본인이 단 댓글은 알리지 않는다. 다른 알림과 같은 원칙으로 단일
  수신자(글 작성자)에게만 간다 — 같은 단위의 다른 게시 담당자에게까지
  알리는 건 이번 범위 밖이다.
- **작성자 표시는 계정을 직접 보여주지 않는다**: `MemberComment.
  authorAccountId`는 이 코드베이스의 "책임자류 Account 필드" 관례대로
  문자열 전용 참조라 Prisma 관계로 조인할 수 없다 — 댓글을 보여줄 때
  작성자 id 목록을 모아 `Account.subject.name`(있으면)·`email`(없으면)
  순으로 사람이 읽을 이름을 따로 조회해 붙인다.

## 열람 참여 포인트(`ParticipationPoint`) — FR-34

v1.1 문서가 5절에서 거듭 강조하는 제약을 스키마부터 지킨다: 이건 "점수"가
아니라 "이 계정이 이 공유글을 읽었다"는 사실 하나만 담는 별도 원장이고,
공식 기여·출석·사회적 회계(Contribution/Attendance/IndicatorMeasurement)
어디에도 엮이지 않는다. 출자·배당·의결권과 무관하고, 순위표·최소 기준·
현금화도 없다.

- **적립은 버튼이 아니라 "읽는 행동" 자체다**: `src/lib/participation-
  points.ts`의 `recordPostView`를 공유글 상세 화면(`/posts/[id]`)
  렌더링 시작 지점에서 바로 호출한다 — 다른 기록들처럼 명시적 제출
  버튼이 없다(열람이라는 행동 자체가 참여이기 때문에 버튼을 만드는 게
  오히려 원칙에 어긋난다). 계정 하나·글 하나에 최대 한 행만 쌓이게
  `@@unique([accountId, postId])`로 막고 `upsert`로 적립해, 같은 글을
  몇 번을 다시 열어도 한 번만 세고 경쟁 조건도 걱정할 필요가 없다.
- **적립되지 않는 경우**: 글이 게시됨(PUBLISHED) 상태가 아니면(임시저장
  상태를 단위 게시 담당자가 검토차 열어 보는 경우 등) 적립하지 않는다.
  글 작성자 본인이 자기 글을 보는 것도 적립하지 않는다 — 둘 다 "열람
  참여"가 아니라 업무이기 때문이다.
- **본인에게는 누적 건수만**: `/my/participation`(FR-05 "내 참여" 화면
  재사용)에 "열람 참여: 지금까지 읽은 공유글 N건"만 보여준다. 다른
  사람과 비교할 수 있는 수치(순위·평균·최소 기준)는 아예 계산하지
  않는다. 이 카드는 `Subject`가 연결되지 않은 계정(신규 계정 등)에도
  보인다 — FR-26 공통 홈과 같은 원칙으로, 열람 참여는 `Subject` 연결과
  무관하게 계정만 있으면 쌓이기 때문이다.
- **운영자에게는 5명 미만이면 숨기는 익명 집계만**: `/admin/
  participation-points`(SECRETARIAT/SYSTEM_ADMIN 전용)는 활동단위별로
  "서로 다른 사람이 몇 명 읽었는가"만 보여주고, 개인별 열람 여부는
  어떤 역할로도 볼 수 없다. 집계 단위를 글 하나하나가 아니라 활동단위로
  일부러 거칠게 잡았다 — 글 단위 집계는 그 자체로 훨씬 쉽게 "누가
  읽었는지" 유추할 수 있다. 서로 다른 열람자 수가 5명 미만이면 실제
  숫자 대신 "5명 미만 — 비공개"로 가린다(작은 조합에서는 작은 숫자
  하나만으로도 개인을 특정할 수 있기 때문이다).

## 알림 화면 (`/my/notifications`, FR-10 구현)

`Notification` 모델은 R1 스키마 설계 때부터 있었지만("보완요청·확인결과·배정변경을
앱 안에서 확인") 이번에 처음 실제로 채운다. 이메일 발송(ADR-0003, Resend)과는
완전히 별개의 통로다 — 이메일은 로그인·초대 두 가지뿐이고, 이 알림은 앱 안에서만
보인다.

```
[이벤트를 일으키는 요청들]                         [받는 사람]
보완 요청(request-revision)     ─┐
기여 확인(confirm)               ├→ src/lib/notifications.ts의 notify() ─→ Notification 생성
참여 수락·거절·종료(accept/       │    (이벤트를 처리하는 트랜잭션 안에서 바로)      (status=SENT)
  reject/end)                   │
상담·수요 접수·담당자 변경        ─┘
  (create/update, 배정자가 바뀔 때만)
```

- **큐를 거치지 않는다**: "백그라운드 작업 큐(BullMQ/Redis)"도 후보였지만, 이메일
  발송이 지금도 동기로 문제없이 나가고 있어 당장 급한 필요가 아니었고, Redis를
  새 필수 의존성으로 들이는 것은 더 무거운 결정(ADR 필요)이라 판단해 미뤘다. 대신
  이 알림은 이벤트를 일으키는 요청의 트랜잭션 안에서 바로 만든다 — `status`는
  항상 `SENT`로 채운다("PENDING → 발송 시도"라는 중간 단계가 없다는 뜻). `PENDING`·
  `FAILED`는 나중에 이메일 등 외부 채널로도 보내는 실제 발송 계층이 생기면 쓸
  자리로 스키마에 남겨둔다.
- **어디서 만들어지는가**: `src/lib/notifications.ts`의 `notify()` 헬퍼 하나를
  다섯 라우트가 함께 쓴다 — 기여 보완 요청·확인(`REVISION_REQUESTED`/
  `CONTRIBUTION_CONFIRMED`, 받는 사람은 `Contribution.contributorSubjectId`의
  계정), 참여 배정 수락·거절·종료(`ASSIGNMENT_CHANGED`, 받는 사람은
  `ActivityAssignment.subjectId`의 계정), 상담·수요 접수·담당자 변경
  (`NEED_ASSIGNED`, 받는 사람은 새 `assigneeAccountId`, 단 그 사람이 자기
  자신에게 배정한 경우는 알리지 않는다). 대리입력 등으로 받는 사람의 계정을
  찾을 수 없으면(예: 기여자 주체에 로그인 계정이 없음) 조용히 건너뛴다.
- **화면은 세 가지**: 목록(`/my/notifications`, 안 읽은 것 굵게+"안 읽음" 표시),
  낱개 읽음 처리(`POST /api/notifications/[id]/read`, 본인 알림만), 모두 읽음
  처리(`POST /api/notifications/read-all`). 알림 제목은 `relatedEntityType`에
  따라 실제 활동·상담·기여 화면으로 가는 링크가 된다(기여는 `/my/contributions/
  new?id=...`로, 이어 작성 화면과 같은 링크 규칙).
- **홈 화면·내 정보 화면에서 진입**: 안 읽은 알림이 있으면 홈 화면 맨 위에 배너로
  뜨고, 내 정보 화면에도 "알림 보기" 링크를 뒀다.
- **정직하게 남겨둔 것**: 이메일 등 외부 채널로 이중 발송하지 않는다(로그인 링크·
  초대 메일만 계속 Resend로 나간다). `GENERIC` 타입은 이제 공지사항 발송
  화면이 쓴다(아래 "공지사항 발송 화면" 절 참고).

## 공지사항 발송 화면 (`/admin/notices`)

`NotificationType.GENERIC`이 R1 스키마 설계 때부터 있었지만 "나중에
정형화되지 않은 공지가 필요해지면 쓸 자리"로 아무 데서도 안 쓰고 있었다
(위 "알림 화면" 절). SECRETARIAT·SYSTEM_ADMIN이 전체 활성 계정 또는 특정
역할에게 앱 내 알림(`/my/notifications`)을 한 번에 보낸다.

- **대상은 전체 활성 계정 또는 특정 역할이다**: "전체"는 `status: "ACTIVE"`인
  계정 전부(역할 유무와 무관) — 정지·탈퇴된 계정은 당연히 빠진다. "특정
  역할"은 역할 관리·역할 기반 접근 제어와 같은 "지금 유효한 부여"
  기준(`startDate <= 지금`, `endDate`가 없거나 지금 이후)으로 좁힌다 —
  임기가 끝난 역할 부여를 가진 계정에게는 안 간다. 체크박스로 역할을
  여러 개 고르면 그 역할 중 하나라도 있는 계정 전부가 대상이다(합집합).
- **대상이 0명이면 보내지 않는다**: 실제로 아무도 없는 역할을 고르는 건
  흔한 실수(예: 아직 아무에게도 부여하지 않은 역할)라, 조용히 0건을
  만드는 대신 `error=no_recipients`로 거부해 다시 고르게 한다.
- **`Notification.createMany`로 한 번에 만든다**: 기존 `notify()` 헬퍼
  (`src/lib/notifications.ts`)는 한 계정짜리 알림 하나를 만드는 용도라
  대상 수가 많을 수 있는 공지에는 안 맞는다 — 같은 `type: GENERIC,
  status: SENT` 모양으로 직접 `createMany`를 썼다.
- **발송 이력도 감사기록으로 남긴다**: 별도 "공지" 테이블을 추가하지 않고
  `AuditLog`(`entityType: "Notice", entityId: "ALL", action: "CREATE"`)에
  제목·내용·대상 범위·받은 사람 수를 `afterData`로 남긴다 — 관리자 백업
  내보내기 이력(`/admin/backup`)과 같은 패턴이다. 화면 자체에서 최근
  20건의 발송 이력(시각·보낸 사람·제목·대상·받은 수)을 바로 보여준다.

## 상담·수요 수정 화면 (`/needs/[needId]/edit`, FR-08 구현)

우리 조합 화면을 처음 만들 때 "접수 후 내용 수정 화면이 없다"고 남겨뒀던 틈을
채운다. 활동 수정 화면과 완전히 같은 원칙으로 만들었다 — 접수 화면과 같은 필드를
그대로 다시 보여주고 같은 검증 규칙을 쓰며, 상태 전이 전용 필드(다음 행동·다음
행동일·종결유형·종결사유 등)는 여기서 건드리지 않고 `/transition`에게 계속
맡긴다(두 개의 서로 다른 변경 경로가 같은 필드를 두고 경쟁하지 않도록).

- **권한**: 활동 수정과 같은 원칙 — 그 상담·수요의 `assigneeAccountId`(담당자)만
  수정할 수 있다. 활동 운영 역할이 있어도 자기 담당이 아니면 `error=forbidden`으로
  막힌다. 화면(리다이렉트)과 API 양쪽에서 같은 검사를 반복한다.
- **사업화·종결된 건은 잠긴다**: `CONVERTED`·`CLOSED` 상태에서는 수정 화면 진입
  자체가 `error=locked`로 막힌다 — 활동의 "종료 후 수정은 정정 이력으로"와 같은
  이유다(정정 이력 절차는 아직 없어 지금은 막기만 한다). 상세 화면의 "상담·수요
  정보 수정" 링크도 이 두 상태에서는 아예 보이지 않는다.
- **담당자를 바꾸면 그 순간 권한도 넘어간다**: 활동 책임자 변경과 같은 방식 — 별도
  이관 절차 없이 이 화면에서 바로 담당자를 바꿀 수 있고, 바꾸는 즉시 이전 담당자는
  수정·상태 전이 모두에서 접근할 수 없다.
- **수정도 감사기록을 남긴다**: `AuditLog`(action `UPDATE`)에 바뀌기 전·후 값을
  통째로 남긴다 — `/admin/audit-log`에서 바로 조회할 수 있다.
## 상담·수요 후속 필요 생성 (v0.1 §3.1 구현)

v0.1이 명시한 규칙: "종결 후 새 요청은 원본을 참조하는 새 필요로 만든다. 오입력
정정은 권한자만 이력과 함께 재개한다." 뒤 문장(오입력 정정)은 이미 위 수정
화면이 처리하고, 앞 문장(종결 후 새 요청)이 이번에 채운 틈이다.

- **정정이 아니라 새 기록이다**: 활동·기여의 `revisionOfId`는 원본을 "대체"한다
  (원본은 `supersededBy...`로 낡은 기록이 되어 실사용 UI에서 숨는다). 상담·수요의
  `followsUpOnNeedId`는 그렇지 않다 — 원본과 후속 둘 다 독립된 현재 기록으로
  남는다. 종결된 상담이 "틀려서" 새로 만드는 게 아니라, 같은 맥락에서 "또
  요청이 들어와서" 새로 만드는 것이기 때문이다(원인이 다르면 스키마 의미도
  다르다).
- **원본은 종결(CLOSED)된 것만 가능**: `/needs/new`의 "이전 상담·수요의
  후속인가요?" 선택형은 `status: CLOSED`인 상담·수요만 보여주고, API도 같은
  조건을 다시 확인해 `error=invalid_follow_up`으로 거부한다. 사업화(`CONVERTED`)는
  v0.1이 "완료 성과가 아니라 수요가 실행으로 넘어간 상태"라고 못박은 별개
  상태라 후속의 원본이 될 수 없다 — 사업화된 필요는 `NeedActivityLink`로 이미
  활동에 연결돼 있으므로, 추가 요청은 그 활동에 배정을 늘리는 문제이지 새
  상담을 만들 문제가 아니다.
- **양방향으로 보여준다**: 후속 상담·수요의 상세 화면에는 "이 상담·수요는
  [원본]의 후속입니다" 배너가, 원본(종결된 건)의 상세 화면에는 "후속
  상담·수요" 목록(상태 배지 포함, 여러 건 가능 — 1:N)이 뜬다. 종결된 상담·수요를
  보는 화면(활동 운영 역할이 있는 사람 누구나, 담당자로 한정하지 않음)에는
  "후속 상담·수요 만들기 →"가 `/needs/new?followsUpOnNeedId=<id>`로 링크돼
  선택형이 미리 채워진 채 열린다.
- **다른 필드는 자동으로 옮기지 않는다**: 제기한 사람·대상(수혜)·예산 등은
  후속이라고 자동 복사하지 않는다 — 같은 맥락이라도 요청자나 대상이 바뀌었을
  수 있어, 잘못 넘겨짚는 것보다 담당자가 다시 확인해 입력하는 편이 안전하다고
  판단했다.

## Docker Compose 배포 설정

로컬에 Postgres를 직접 설치하지 않고도, 또는 조합의 서버 한 대에 그대로 올려
운영을 시작할 수 있도록 `Dockerfile`·`docker-compose.yml`을 추가했다.

- **3단계 Dockerfile**: `deps`(의존성 설치만, 소스 변경과 무관하게 캐시 재사용)
  → `builder`(Prisma client 생성 + `next build`, devDependencies 포함) →
  `runner`(Next.js `output: "standalone"` 결과만 담은 최소 런타임 이미지).
  `next.config.mjs`에 `output: "standalone"`을 이번에 추가했다 — 안 하면
  `.next/standalone`이 아예 생기지 않아 `runner` 스테이지가 복사할 파일이 없다.
  (처음 작성했을 때는 흔한 Next.js 관례를 그대로 따라 `runner` 스테이지에
  `COPY --from=builder /app/public ./public`도 넣었는데, 이 저장소에는
  `public/` 디렉터리 자체가 없어서(정적 자산 없음 — 폰트는 CDN 링크) 빌드가
  실패했다. 이 샌드박스는 Docker Hub 접근이 막혀 있어 그때는 실제로 빌드해
  잡아낼 수 없었던 버그였는데, "CI (GitHub Actions)" 절의 `docker` 잡이
  PR에서 처음 돌자마자 바로 이 오류로 잡아냈다 — CI를 왜 만들었는지 보여주는
  사례라 여기 남겨둔다. `public/` COPY 줄은 지웠다.)
- **왜 런타임 이미지에 Prisma CLI를 넣지 않았는가**: `runner`는 `next start`가
  아니라 standalone 출력의 `server.js`만 실행한다. 마이그레이션은 별도
  `migrate` 서비스가 `builder` 이미지(전체 `node_modules`+`prisma/` 포함)로
  `npx prisma migrate deploy`를 실행해 처리하고, `app` 서비스는
  `depends_on: migrate: condition: service_completed_successfully`로 그
  마이그레이션이 끝난 뒤에만 뜬다 — 이 세션에서 스키마를 바꿀 때마다 써 온
  "직접 `migrate deploy`를 실행해 적용" 방식(이 문서 "검증 이력" 여러 항목 참고)을
  컨테이너 시작 절차에 그대로 옮긴 것이다.
- **db 서비스**: `postgres:16` 공식 이미지, `POSTGRES_USER/PASSWORD/DB`를
  `.env.example`의 `DATABASE_URL`과 같은 `memberp`/`memberp`/`memberp`로
  맞췄다. `pg_isready` 헬스체크가 통과해야 `migrate`가 시작된다.
  데이터는 `db-data` 볼륨에 남아 `docker compose down`(볼륨 삭제 없는 기본
  동작) 후 다시 올려도 보존된다.
- **app 서비스**: `DATABASE_URL`·`ATTACHMENT_STORAGE_DIR`은 컨테이너 내부
  주소(`db` 서비스명, `/app/storage/attachments`)로 `docker-compose.yml`이
  직접 고정한다 — `.env`의 같은 값(로컬 실행 기준)은 이 두 항목에 한해 무시된다.
  `APP_BASE_URL`·`RESEND_API_KEY`·`EMAIL_FROM`은 `.env`에서 그대로 가져오고,
  `TOTP_ENCRYPTION_KEY`는 `${VAR:?메시지}` 문법으로 비어 있으면 컨테이너
  시작 자체를 막는다(ADR-0002가 요구하는 암호화 키를 빈 값으로 띄우는 실수를
  막기 위함). 첨부파일은 `attachments` 볼륨에 남는다. `/api/health`(기존
  구현, DB 연결 확인)를 컨테이너 헬스체크로 그대로 재사용한다.
- **정직하게 남겨둔 것 — 이 샌드박스에서 확인할 수 없었던 부분**: 이 환경의
  네트워크 정책이 Docker Hub 이미지 레이어 저장소(`production.cloudfront.
  docker.com`)로 나가는 연결을 막고 있어(`docker pull node:22-slim` 자체가
  `403 Forbidden`으로 거부됨), `docker compose up --build`를 이 세션에서
  끝까지 실행해 컨테이너가 실제로 뜨는 것까지는 확인하지 못했다. 대신 확인한
  것: (1) `docker compose config`로 이 compose 파일이 문법 오류 없이
  파싱되고, `.env`의 실제 값(테스트용으로 이미 만들어둔 진짜
  `TOTP_ENCRYPTION_KEY` 포함)이 정확히 치환되며, `TOTP_ENCRYPTION_KEY`가
  비어 있었다면 필수값 검증에 걸렸을 것임을 확인; (2) `next.config.mjs`에
  `output: "standalone"`을 넣은 뒤 `npx next build`를 직접 실행해
  `.next/standalone/server.js`와 `.next/static`이 실제로 생성되고,
  `runner` 스테이지가 `COPY`하는 경로들이 정확히 맞음을 확인(참고로
  standalone `node_modules`는 142MB로, 전체 814MB의 5분의 1 이하로 줄어듦도
  확인); (3) Docker 데몬을 이 세션에서 직접 띄워 데몬 자체는 정상 기동됨을
  확인했으나, 이후 이미지 빌드가 위 네트워크 제약으로 막혀 컨테이너 기동·
  `migrate`→`app` 순서 의존성·헬스체크 동작은 실제 조합 서버나 네트워크
  제약이 없는 환경에서 최초 실행 시 확인이 필요하다.

## Vercel 배포

Docker Compose(바로 위 절)는 조합이 서버 한 대를 직접 운영하는 경우를 위한
것이고, Vercel은 서버를 직접 관리하지 않고 올려보고 싶을 때를 위한 경로다.
Next.js를 만든 회사의 플랫폼이라 `next build` 자체는 설정 없이도 인식하지만,
이 프로젝트의 Docker 전용 설정과 "로컬 디스크에 파일을 쓴다"는 가정 두 가지는
Vercel에서 그대로 두면 깨진다 — 이번에 고친 지점이다.

- **`output: "standalone"`은 Vercel 빌드에서 꺼야 한다**: Docker `runner`
  스테이지가 `.next/standalone`만 복사해 쓰려고 넣은 옵션인데, Vercel은 자기
  빌드 출력 체계가 따로 있어 이 옵션이 있으면 오히려 안 맞는다. Vercel
  빌드에서는 플랫폼이 자동으로 `VERCEL=1`을 설정하므로, `next.config.mjs`가
  그 값이 있을 때만 `output`을 빼도록 바꿨다 — Docker 빌드는 `VERCEL`을 설정할
  일이 없으니 그대로 standalone 출력을 받는다(아래 검증 이력에서 두 경우
  모두 실제로 빌드해 확인했다).
- **마이그레이션은 `vercel.json`의 `buildCommand`가 맡는다**: Docker Compose는
  별도 `migrate` 서비스가 있지만 Vercel에는 그런 멀티 서비스 개념이 없다.
  `npx prisma generate && npx prisma migrate deploy && next build`를
  빌드 명령으로 지정해, 매 배포(프로덕션 빌드)마다 그 시점의 DB에 마이그레이션을
  적용한 뒤 빌드한다 — `DATABASE_URL`은 Vercel 프로젝트의 환경변수로 넣으면
  빌드 단계에도 자동으로 노출된다.
- **첨부파일은 반드시 S3 드라이버를 써야 한다**: 로컬 디스크 드라이버
  (`ATTACHMENT_STORAGE_DRIVER` 기본값)는 서버 한 대가 계속 떠 있다고 가정한다
  (ADR-0004, "첨부파일" 절 참고). Vercel의 서버리스 함수는 요청마다 다른
  인스턴스에서 실행될 수 있어 로컬 디스크에 쓴 파일이 다음 요청에는 없을 수
  있다 — 이미 만들어 둔 S3/MinIO 드라이버("첨부파일 저장소 — S3/MinIO 지원"
  절)를 그대로 켜면 된다. `.env.example`에 이 경고를 추가했다.
- **그 외에는 바꾼 게 없다**: CSRF 미들웨어(Origin/Referer 검증)는 Edge
  런타임에서 표준 Web API만 쓰므로 그대로 동작한다. 로그인 속도 제한
  (`RateLimitAttempt`)도 Redis 없이 Postgres 테이블 하나로 처리하므로 추가
  인프라가 필요 없다. 세션 쿠키의 `secure` 플래그는 `NODE_ENV==="production"`
  기준이라 Vercel 프로덕션 배포에서 자동으로 켜진다.
- **`DATABASE_URL`·`DIRECT_URL` 두 값이 필요하다**: Supabase·Neon처럼
  커넥션 풀러(Supavisor/PgBouncer)를 앞에 두는 서비스는, 풀러의 트랜잭션
  모드가 마이그레이션이 쓰는 장기 세션·advisory lock을 지원하지 않는다 —
  그래서 Prisma CLI(`migrate deploy` 등)는 풀러를 거치지 않는 직접 연결
  (`DIRECT_URL`)을 쓰고, 앱이 실제 쿼리를 보낼 때 쓰는 `@prisma/client`는
  풀러 주소(`DATABASE_URL`)를 쓰도록 `schema.prisma`에 `directUrl`을
  추가했다. 로컬·Docker처럼 풀러가 없는 환경은 둘을 같은 값으로 두면 된다
  (`.env.example`·`docker-compose.yml`·CI 모두 이미 그렇게 해 뒀다). 실제로
  `prisma generate`는 `DIRECT_URL`이 없어도 되지만 `migrate deploy`/`migrate
  status`는 없으면 즉시 거부함을 이 세션에서 직접 확인했다 — 왜 두 값이
  엄격히 구분되는지 보여준다.
- **함수 리전을 DB와 같은 지역으로 고정해야 한다**: `regions` 설정이 없으면
  Vercel 함수는 기본 리전(미국 동부, `iad1`)에서 실행된다. Supabase DB를
  도쿄(`ap-northeast-1`, 풀러 호스트가 `aws-0-ap-northeast-1.pooler.supabase.com`
  형태)에 만들었다면, 요청마다 미국 동부↔도쿄를 왕복하는 지연이 그대로
  쌓여 체감 응답 속도가 느려진다. `vercel.json`에 `"regions": ["hnd1"]`
  (도쿄)을 지정해 DB와 같은 지역에서 함수가 실행되게 했다 — Hobby 플랜도
  리전 1개는 직접 고를 수 있다. DB를 다른 리전에 만들었다면 그 리전에 맞는
  코드로 바꿔야 한다.
- **Supabase 무료 플랜이 DB를 일시정지하지 않게 Vercel Cron으로 매일
  더미 쓰기를 발생시킨다**: Supabase 무료 플랜은 실제 쓰기(연결·조회만으로는
  안 됨)가 1주일 넘게 없으면 프로젝트를 자동으로 일시정지한다. `vercel.json`에
  `crons` 항목(`/api/cron/keep-alive`, 매일 UTC 03:17)을 추가하고, 그
  라우트가 `SystemHeartbeat` 테이블(행 1개 고정, `schema.prisma` 참고)을
  upsert해 실제 UPDATE를 발생시킨다. Vercel은 Cron이 호출할 때 프로젝트
  환경변수 `CRON_SECRET` 값을 `Authorization: Bearer` 헤더로 자동으로 실어
  보내므로, 라우트는 그 값이 일치할 때만 응답한다 — 아무나 주소를 알아도
  DB에 쓰기를 반복시킬 수 없게 막는 용도다. Vercel Hobby 플랜은 Cron 실행
  빈도가 하루 1회로 제한돼 있어 그 안에서 가장 안전하게(비활성 기준인 1주일
  보다 훨씬 자주) 돌도록 매일로 잡았다. Pro 플랜으로 올리면 이 문제 자체가
  없어진다(유료 플랜은 자동 일시정지 대상이 아님) — 지금은 무료로 유지하는
  쪽을 선택했다.

### Supabase를 쓴다면: `DATABASE_URL`·`DIRECT_URL`에 정확히 뭘 넣는가

Supabase 프로젝트 설정의 "Connect" 패널에 연결 문자열이 세 종류 있다 —
직접 연결(포트 5432, `db.<project-ref>.supabase.co`), Transaction 풀러
(포트 6543), Session 풀러(포트 5432, 둘 다 `*.pooler.supabase.com`). 셀 중
무엇을 넣어야 하는지가 헷갈리기 쉬운데, Vercel에 올릴 때는 이렇게 고정된다:

- **`DATABASE_URL` = Transaction 풀러(6543) + `?pgbouncer=true`**:
  `postgresql://postgres.<project-ref>:<비밀번호>@<풀러 호스트>:6543/postgres
  ?pgbouncer=true`. Vercel 함수(서버리스)는 요청마다 커넥션을 새로 열 수
  있어 짧고 많은 연결에 맞는 트랜잭션 모드가 맞다. `pgbouncer=true`는
  Prisma에게 "이 연결은 prepared statement를 못 쓴다"고 알려주는 플래그다.
- **`DIRECT_URL` = Session 풀러(5432, 풀러 호스트)**: 직접 연결
  (`db.<project-ref>.supabase.co`)이 아니라 **풀러 호스트의 5432 포트**를
  쓴다 — Supabase 무료/기본 플랜에서 직접 연결 주소는 IPv6로만 응답하는데,
  Vercel의 빌드·함수 실행 환경은 IPv4만 지원한다(유료 "IPv4 add-on"을 따로
  켜지 않는 한). 풀러 호스트는 Session 모드든 Transaction 모드든 IPv4를
  지원하므로, 포트만 5432로 바꿔서 그대로 쓰면 이 문제를 아예 피할 수 있다.
  `vercel.json`의 빌드 명령이 이 값으로 `prisma migrate deploy`를 실행한다.
- **둘 다 "Connect" 패널에서 복사**해서 `<project-ref>`·`<풀러 호스트>`·
  비밀번호를 손으로 맞추기보다, 드롭다운에서 "Transaction"/"Session"을
  각각 고른 뒤 그 화면이 보여주는 문자열을 그대로 쓰는 쪽이 안전하다 —
  리전별로 풀러 호스트 이름(`aws-0-<region>.pooler.supabase.com`)이 달라
  손으로 재구성하면 오타가 나기 쉽다.
- 로컬 개발 DB(Postgres 직접 설치)나 Docker Compose처럼 풀러가 없는
  환경에서는 이 구분이 필요 없다 — `DATABASE_URL`과 `DIRECT_URL`을 같은
  가치로 두면 된다(`.env.example` 기본값이 이미 그렇다).

### 배포 절차(조합이 직접 할 일)

1. **DB 준비**: Neon이나 Supabase 등에서 Postgres를 하나 만든다. Supabase라면
   바로 위 절대로 `DATABASE_URL`(Transaction 풀러)·`DIRECT_URL`(Session
   풀러) 두 문자열을 챙긴다.
2. **Vercel 프로젝트 생성**: vercel.com에서 이 GitHub 저장소를 연결한다 —
   `vercel.json`이 있어 빌드 명령은 자동으로 잡힌다.
3. **환경변수 설정**(Vercel 프로젝트 설정 → Environment Variables):
   `DATABASE_URL`·`DIRECT_URL`(1번 값), `APP_BASE_URL`(배포될 주소, 예:
   `https://메인도메인.vercel.app`), `TOTP_ENCRYPTION_KEY`(`openssl rand
   -base64 32`), `RESEND_API_KEY`·`EMAIL_FROM`, `ATTACHMENT_STORAGE_DRIVER=s3`
   와 `ATTACHMENT_S3_*`/`AWS_*`(S3 호환 버킷 — AWS S3·Cloudflare R2·Supabase
   Storage 등).
4. **첫 배포 후 최초 관리자 초대**: 서버에 직접 접속할 수 없으므로
   `npx tsx prisma/bootstrap-admin.ts you@example.org`를 **로컬 컴퓨터에서**
   `DATABASE_URL`을 1번 값(Supabase라면 Session 풀러나 직접 연결 — 로컬
   컴퓨터는 IPv4 제약이 없어 둘 다 된다)으로 바꿔 실행한다 — 이 스크립트는
   초대장만 만들고 끝나므로(ADR-0002), 운영 서버 프로세스에 접속할 필요가
   없다.
- **정직하게 남겨둔 것**: 이 샌드박스에는 Vercel·Neon/Supabase 계정이 없어
  실제 배포·실제 외부 Postgres(풀러 포함) 연결까지는 확인하지 못했다. 대신
  확인한 것: `VERCEL=1`로 `next build`를 실행하면 `.next/standalone`이 안
  생기고(Vercel이 기대하는 모양), `VERCEL`을 안 주면 그대로 생김(Docker가
  기대하는 모양)을 둘 다 실제로 빌드해 확인; `vercel.json`의 빌드 명령
  전체(`prisma generate && prisma migrate deploy && next build`)를 완전히
  빈 로컬 PostgreSQL DB(마이그레이션 0건 상태)에 대해 그대로 실행해, 11개
  마이그레이션이 전부 적용되고 빌드가 끝까지 성공함을 확인(검증용 DB는
  이후 삭제함) — 실제 첫 배포가 겪을 상황과 똑같다; `directUrl` 추가
  이후에는 `DIRECT_URL`이 없을 때 `prisma generate`(영향 없음)와 `prisma
  migrate deploy`/`migrate status`(즉시 거부)가 서로 다르게 반응함을, 그리고
  `@prisma/client` 런타임(`new PrismaClient()`로 실제 쿼리 실행)은
  `DIRECT_URL`과 전혀 무관하게 동작함을 각각 실제로 실행해 확인했다 — 왜
  `app` 서비스(Docker)·Vercel 함수 런타임에는 `DIRECT_URL`을 안 넣어도
  되는지의 근거다.

## CI (GitHub Actions, `.github/workflows/ci.yml`)

push(main)·PR마다 두 잡을 돌린다. `docker` 잡은 바로 위 "정직하게 남겨둔
것"이 말한 한계 — 이 개발 샌드박스는 네트워크 정책상 Docker Hub 이미지를
받을 수 없어 `docker compose up --build`를 끝까지 실행해 본 적이 없다는
것 — 을 실제로 메운다. GitHub 호스팅 러너는 이 샌드박스와 달리 완전한
인터넷 접근이 있어, CI가 이 저장소의 Dockerfile·docker-compose.yml을
실제로 빌드·기동해 보는 첫 번째 곳이 된다.

- **`app` 잡 — 빌드·린트·마이그레이션 검증**: `postgres:16` 서비스 컨테이너를
  띄운 완전히 빈 DB에 `npx prisma migrate deploy`로 이 저장소의 마이그레이션
  **전체**를 처음부터 순서대로 적용한다. 이게 중요한 이유: 이 세션의 여러
  마이그레이션은 샌드박스에서 `prisma migrate dev`가 비대화형 환경을 지원하지
  않아 매번 `prisma migrate diff`로 SQL을 뽑아 손으로 파일을 만들어 넣은
  것들이다 —
  손으로 쓴 SQL이 실제로 순서대로 다 적용되는지, 이 세션의 개발 DB(계속
  누적되어 온 하나의 DB)에서는 검증된 적이 있어도 "완전히 새로운 DB"
  기준으로는 CI가 처음 확인해 준다. 이어서 `prisma migrate status`로 스키마와
  마이그레이션 이력이 어긋나지 않는지, `eslint`·`next build`(TypeScript
  타입체크 포함)까지 확인한다.
- **`docker` 잡 — Docker Compose 실제 기동**: `app` 잡이 통과해야 시작한다
  (린트·빌드부터 깨진 채로 무거운 Docker 빌드를 돌리지 않기 위해). `.env.example`을
  복사하고 `TOTP_ENCRYPTION_KEY`만 실제 값으로 채운 뒤 `docker compose up
  -d --build`로 `db`→`migrate`→`app` 전체를 띄우고, `/api/health`가
  `{"status":"ok"}`를 반환할 때까지 최대 60초 기다린다. 실패하면
  `docker compose logs`를 출력해 어느 서비스가 왜 안 됐는지 바로 보이게
  하고, 성공하든 실패하든 `docker compose down -v`로 정리한다.
- **로컬에서 대신 확인한 것**: 이 세션에서는 여전히 실제 `docker compose up`을
  실행해 볼 수 없었지만(같은 네트워크 제약), `app` 잡이 하는 것과 똑같은
  검증 — 완전히 새 Postgres 데이터베이스를 만들어 `prisma migrate deploy`를
  처음부터 실행 — 은 로컬에서 실행해 7개 마이그레이션이 모두 깨끗하게
  적용됨을 확인했고, `prisma migrate diff`로 그 결과가 현재
  `prisma/schema.prisma`와 한 글자도 다르지 않음(빈 diff)을 확인했다.
  `npm ci`(락파일 그대로 설치)·`eslint`·`next build`도 다시 실행해 통과함을
  확인했다.
- **정직하게 남겨둔 것**: 이미지를 레지스트리에 올리거나 실제 서버에 배포하는
  단계는 없다 — CI는 "빌드가 되는가·뜨는가"만 검증하고 멈춘다("아직 없는 것"의
  "Docker 이미지 레지스트리 배포" 참고).
- **후속 업데이트 — 실제 GitHub Actions에서 확인함**: 이 절을 처음 쓸 때는
  워크플로 자체를 GitHub Actions 러너에서 실행해 본 적이 없어(`act` 같은
  로컬 러너가 이 샌드박스에 없다) 문법만 YAML 파서로 검증한 상태였다. 이후
  실제 PR(#2)을 올려 두 잡을 처음 실행해 보니, `docker` 잡이 `runner`
  스테이지의 `COPY --from=builder /app/public ./public`이 존재하지 않는
  `public/`을 복사하려 한 버그를 즉시 잡아냈다(이 저장소에는 정적 자산이
  없어 `public/` 디렉터리 자체가 없다 — 이 샌드박스는 Docker Hub 접근이
  막혀 있어 로컬에서는 발견할 수 없었던 문제). 그 COPY 줄을 지우고 다시
  푸시하자 `app`·`docker` 두 잡 모두 성공했다.

## 데이터 백업·내보내기 (`/admin/backup`, `/my/profile`, 병행운영전략 v0.2 구현)

병행운영전략 v0.2가 "v0.1 참여 시범" 범위로 명시한 항목(140행) 중 "내보내기·백업"이
지금까지 유일하게 빠져 있었다 — `/admin` 화면에도 "백업 상태… 아직 구현되지
않았습니다"라는 자리표시자가 처음부터 있었다. 두 갈래로 나눠 구현했다.

- **관리자 전체 백업(`/admin/backup`)**: SECRETARIAT/SYSTEM_ADMIN만(`/admin`의
  다른 화면과 같은 권한). "전체 데이터 내보내기" 버튼을 누르면 사람(Subject)·
  계정·분류·상담/수요·활동·배정·기여·첨부파일 메타데이터·알림·권한부여·초대·
  감사기록을 테이블별 배열로 묶은 JSON 파일 하나를 내려받는다. 병행운영전략
  23행 "데이터와 소스코드를 조합이 통제하며, 내보내기와 복원으로 다른 운영자로
  이전할 수 있게 한다"를 만족하기 위한 것 — 재해 복구용 바이너리 DB 덤프가
  아니라 업무 데이터를 사람이 읽고 다른 시스템으로 옮길 수 있는 구조화된 형태다.
- **본인 데이터 내보내기(`/my/profile`의 "내 데이터 내보내기" 버튼)**: 역할과
  무관하게 로그인한 계정이면 누구나 자신에 관한 데이터(계정·사람 정보·본인
  기여·참여 배정·책임 활동·담당 상담/수요·본인이 접수/수혜자인 상담/수요·알림·
  권한부여·업로드한 첨부·본인이 행위자인 감사기록)를 JSON으로 받는다 — 개인
  정보 자기결정권 쪽 요구를 채운다.
- **인증 비밀은 절대 포함하지 않는다**: 두 내보내기 모두 `Session`·
  `LoginToken`·`RecoveryCode`·`Account.totpSecretCiphertext`·
  `Invitation.tokenHash`를 조회 대상에서 아예 뺐다(Prisma `select`로 명시적
  화이트리스트). 관리자 백업이라도 로그인 상태 자체를 복제할 이유는 없고,
  세션 토큰 해시 같은 값이 파일로 굴러다니는 것 자체가 위험이기 때문이다.
- **모든 내보내기는 감사기록에 남는다**: `AuditAction`에 `EXPORT`를 새로 추가했다
  (마이그레이션 `20260921014704_add_export_audit_action`). 관리자 백업은
  `entityType: "Backup", entityId: "ALL"`, 행위자와 테이블별 건수(`afterData`)를
  남기고 `/admin/backup` 화면 자체에서 최근 20건의 내보내기 이력(시각·행위자·
  총 건수)을 바로 보여준다. 본인 내보내기는 `entityType: "Account", entityId:
  <본인 계정 ID>`로 남아 `/admin/audit-log`에서 관리자가 "누가 언제 자기 데이터를
  내려받았는지" 조회할 수 있다.
- **정직하게 남겨둔 것**: 첨부파일은 메타데이터(파일명·크기·업로더 등)만 내보내고
  실제 파일 바이트는 포함하지 않는다 — ADR-0004의 로컬 디스크 저장을 그대로
  압축해 내보내는 것은 별도 작업으로 남겨둔다. Notion 이전 이력
  (`MigrationRun`/`SourceLink`)도 업무 데이터가 아니라 이전 추적용이라 내보내기
  범위에서 뺐다. "다른 운영자로 이전"을 실제로 검증하려면 이 JSON을 다시 읽어
  새 DB로 복원하는 가져오기 기능이 필요한데, 그건 아래 "백업 가져오기(복원)
  스크립트" 절에서 구현했다 — 화면이 아니라 CLI 스크립트인 이유도 그 절에 있다.

## 백업 가져오기(복원) 스크립트 (`prisma/restore-backup.ts`)

위 내보내기가 만든 JSON을 다시 읽어 새 DB에 넣는다. 병행운영전략 v0.2가
요구하는 "다른 운영자로 이전"을 실제로 끝까지 검증하려면 내보내기 혼자로는
부족하다 — 가져와서 새 시스템에서 그대로 쓸 수 있어야 이전이 끝난 것이다.

- **화면이 아니라 스크립트인 이유**: 관리자 화면으로 만들면 "누가 실행할 수
  있는가"를 로그인 역할로 막아야 하는데, 복원이 필요한 상황은 정확히 "아직
  로그인할 계정이 하나도 없는 새 DB"다 — 역할 검사를 통과시킬 계정 자체가
  없다(부트스트랩 관리자를 먼저 만들면 그 순간 `accounts`·`subjects`·
  `invitations`·`permission_grants`에 이미 행이 생겨 아래 "완전히 빈 DB" 조건이
  깨진다). 그렇다고 로그인 없이 여는 HTTP 엔드포인트를 만들면 그 자체가 데이터를
  통째로 갈아치우는 인증 없는 공격 표면이 된다. `prisma/bootstrap-admin.ts`(최초
  관리자 초대)와 같은 이유로, 서버·DB에 직접 접근할 수 있는 사람만 실행하는 CLI
  스크립트로 만들었다. 실행 순서는 "새 DB에 마이그레이션 적용 → 이 스크립트로
  복원 → 복원된 원래 관리자 계정으로 로그인"이다(`bootstrap-admin.ts`는 이
  경로에서는 필요 없다 — 원래 관리자 계정이 백업에 이미 들어 있다).
- **"병합"이 아니라 "완전히 빈 DB에만"**: 내보내기가 다루는 14개 테이블(subjects
  ~ auditLogs) 중 하나라도 행이 있으면 아무것도 쓰지 않고 즉시 거부한다. ID를
  그대로 복원하므로 기존 행과 충돌할 수 있고, 어느 쪽을 남길지는 스크립트가
  대신 정할 문제가 아니기 때문이다 — 실제로 이미 복원된 DB에 다시 실행하면
  "대상 DB가 비어 있지 않습니다"로 거부되고 아무 것도 바뀌지 않음을 확인했다.
- **인증 비밀은 여전히 복원되지 않는다(내보내기와 대칭)**: `totpEnabledAt`은
  백업에 값이 있어도 항상 `null`로 넣는다 — 내보내기가 `totpSecretCiphertext`를
  절대 포함하지 않으므로, enabledAt만 살아있으면 로그인 흐름이 "이미 등록됨"으로
  보고 코드 입력 화면으로 보내는데 확인할 비밀키가 없어 그 계정은 영원히
  로그인하지 못한다(`src/lib/auth/login.ts`의 `hasTotpEnrolled` 판단 기준).
  복구코드도 내보내지 않아 우회할 방법이 없으므로, 반드시 null로 둬서 다음
  로그인 때 `/login/totp/setup`에서 재등록하게 한다. `Invitation.tokenHash`도
  같은 이유(원문 토큰은 애초에 DB 어디에도 저장하지 않는다)로 내보내기에 없어,
  복원 시 무작위 값으로 채운다 — 그 결과 복원된 PENDING 초대는 이 화면에서
  다시 링크를 발급하기 전까지는 아무도 수락할 수 없다(상태·이력은 보존됨).
- **자기 참조 필드는 2단계로 넣는다**: `Activity.parentActivityId`/
  `revisionOfId`/`supersededByActivityId`, `Need.followsUpOnNeedId`,
  `Contribution.revisionOfId`/`supersededByContributionId`,
  `Attachment.replacesAttachmentId`는 모두 같은 테이블의 다른 행을 가리킨다.
  참조 대상이 아직 없는 상태에서 한 번에 넣을 수 없으므로, 1단계에서는 이
  필드들을 비워 넣고 2단계에서 원래 값으로 채운다.
- **표시번호 채번이 복원 값과 겹치지 않게 한다**: 복원된 `displayId`(SUB-0001
  같은) 중 접두사(SUB/ACT/NEED/CONT)별로 가장 큰 번호를 찾아 `DisplaySequence`를
  그 값으로 맞춘다. 정규식에 맞지 않는 예전 임시 표시번호(예: 이 저장소의 개발용
  더미 데이터에 실제로 있던 `ACT-DEMO-...`, `NEED-TEST-1` 같은 값)는 무시하고
  건너뛴다 — 실제로 이런 값이 섞인 백업으로 복원해, 정상 형식(`ACT-0001`)만
  인식되고 채번이 그 다음 번호부터 정확히 이어지는 것을 확인했다.
- **모든 복원은 감사기록에 남는다**: `AuditAction`에 `IMPORT`를 새로 추가했다
  (마이그레이션 `20260928083505_add_import_audit_action`). `entityType:
  "Backup", entityId: "ALL", actorAccountId: null`(스크립트 실행이라 로그인한
  행위자가 없다)로 남고, 복원된 데이터 자체에 포함된 원래 감사기록도 함께
  들어오므로 `/admin/audit-log`에서 복원 이후에는 두 이력이 자연스럽게 이어진다.
- 사용법: `npx tsx prisma/restore-backup.ts <백업 JSON 파일 경로>`.

## 사람·단체 관계 화면 (`/admin/subjects/[id]`, FR-13(R2) 일부 구현)

R2(업무 연결, v1.0 §2) 중 가장 먼저 손댄 조각. `Subject`는 R1 설계 때부터
사람·법인/외부단체·내부팀·자치기구를 전부 담고 있었지만, 둘 사이의 **관계**
(양쪽 당사자·관계 유형·역할·유효기간, v1.0 §7)는 모델 자체가 없었다 —
"기여", "참여 배치"처럼 Subject를 참조하는 다른 모든 데이터와 달리, 관계는
Subject와 Subject를 직접 잇는 유일한 데이터라 새 모델 `Relationship`로
추가했다.

- **방향이 있는 관계다**: `fromSubjectId` → `toSubjectId`로 한쪽 방향만
  저장한다. "협력"처럼 대칭적인 관계도 있지만 "소속"처럼 비대칭인 관계가
  더 흔하고, 모든 관계 유형에 자동으로 반대 방향을 만들면 의미가 이상한
  경우(예: "자문"의 반대 방향)가 생긴다 — 상호 관계가 필요하면 상대쪽
  상세화면에서 한 번 더 등록하게 했다.
- **관계 유형은 `Classification`(domain=`RELATIONSHIP_TYPE`)을 그대로
  재사용한다**: 지역·전문영역·활동 서비스 분류와 같은 방식(`classification-labels.ts`)
  — `RELATIONSHIP_TYPE`을 `SUBJECT_LABEL_DOMAINS`에는 넣지 않았다(FK로만
  연결해 라벨 문자열을 어디에도 복사하지 않으므로, ACTIVITY_SERVICE와
  같은 이유로 재라벨링 로직이 필요 없다). 기존 "분류 관리" 화면
  (`/admin/classifications`)이 도메인 목록만 보고 자동으로 CRUD를
  내어주므로, 관계 유형 등록·수정·병합 전부 새 코드 없이 그대로 동작한다.
- **"복수 소속·유효기간"은 유일 제약을 두지 않는 것으로 표현한다**: 같은
  두 주체 사이에 기간이 겹치거나 끝난 관계를 여러 행 허용한다. 종료는
  삭제가 아니라 `endDate`를 채우는 것으로 처리해 "과거에 이 관계가
  있었다"는 사실 자체는 남긴다(다른 이력성 데이터와 같은 원칙).
- **주체 병합 시 관계도 함께 옮긴다**: `src/lib/subject-merge.ts`의
  `reassignSubjectReferences`가 Subject를 참조하는 모든 필드를 한 곳에
  모아두는 파일이라는 원칙대로, `Relationship.fromSubjectId`·`toSubjectId`
  둘 다 여기 추가했다. 병합으로 두 주체가 하나가 되면서 "병합된 쪽과
  남는 쪽이 서로 관계가 있던" 경우 자기 자신을 가리키는 무의미한 행이
  생기는데, 이것만 따로 정리(삭제)하도록 했다 — 실제로 트랜잭션 안에서
  재현해 확인했다(아래 검증 이력 참고). 병합 미리보기 화면(사람·기구
  병합 둘 다)에도 "관계: N건" 줄을 추가했다.
- **화면 범위**: v1.0 §6이 요구하는 "사람·단체 상세: 관계, 참여 이력,
  관련 수요·활동·결과" 중 이번에는 관계만 채웠다 — 참여 이력·관련
  수요/활동/결과는 FR-14("업무")·FR-15("회의·결정") 작업과 함께 넓힐
  자리로 남겨둔다. 사람 목록(`/admin/subjects`)과 기구 목록
  (`/admin/org-units`)에서 각 항목 이름(또는 "관계 보기" 링크)으로
  들어갈 수 있다.

## 활동 업무(Task) 관리 (`/activities/[activityId]`, FR-14(R2) 일부 구현)

R2 두 번째 조각. FR-14("수요·활동·업무")의 핵심 검수 기준인 "하나의 수요가
여러 활동으로 이어질 수 있음"은 R1의 `NeedActivityLink`(다대다)가 이미
만족하고 있었다 — 실제로 비어 있던 건 **업무**(담당자·기한·상태를 가진
독립 할 일, v1.0 §4 "의사결정: 안건 → 회의·결정 → 담당 업무 → 이행 확인")
뿐이었다. 참여 배치(`ActivityAssignment`, "누가 참여하는가")와는 다른
데이터라 새 모델 `Task`로 추가했다.

- **활동 또는 결정, 정확히 하나에 붙는다**: v1.0 §7 데이터표가 업무의 부모로
  적어 둔 "활동·결정" 중, 당시엔 결정(Decision, FR-15)이 없어 `activityId`만
  필수였다. 결정을 추가하면서(아래 "회의·결정" 절) 둘 다 선택으로 바꾸고
  `Contribution`의 활동/필요 xor 체크와 같은 원칙으로 raw SQL CHECK 제약
  (`tasks_activity_or_decision_xor`, `20261204083251_add_decision`)을 추가해
  정확히 하나만 채워지게 강제했다 — 둘 다 비거나 둘 다 채워진 생성은 DB가
  거부한다(검증 이력 참고). 기존 FK(`activityId`가 필수였을 때 만든
  RESTRICT)도 선택 필드의 Prisma 기본값인 SET NULL로 다시 맞췄다.
- **담당자는 다른 책임자류 필드와 같은 원칙으로 문자열 참조다**:
  `Activity.managerAccountId`·`approverAccountId`가 이미 Account를 Prisma
  관계가 아니라 문자열로만 참조하고 있어(권한·결재 위임 관련 필드는 전부
  이 원칙), `Task.assigneeAccountId`도 그대로 따랐다.
- **상태 전이는 필요·활동과 같은 "이름 붙은 전이표" 패턴이다**
  (`task-status.ts`): 예정→진행중→완료 또는 취소, 완료·취소에서 다시
  열기만 둔 단순한 4상태 — 필요·활동만큼 복잡한 흐름 요구사항이 없어서다.
- **관리 권한은 부모에 따라 갈리고, "시작"·"완료"만 담당자 본인에게도
  열려 있다**: 등록·배정·취소·다시 열기는 활동 소속 업무면 그 활동
  책임자(`activity.managerAccountId`)만, 결정 소속 업무면
  `DECISION_ROLES` 보유자만 할 수 있다(`/api/tasks/[id]/transition`이
  `task.activity` 존재 여부로 둘을 가른다 — 회의·결정 절 참고). 다만
  `task-status.ts`의 `SELF_SERVICE_TASK_ACTIONS`(시작·완료)만큼은
  `task.assigneeAccountId === 로그인한 계정`이면 책임자·DECISION_ROLES
  없이도 할 수 있다 — "자기 할 일을 스스로 시작·완료하는 것"과 "취소(사유가
  남는 종료 판단)·다시 열기(완료·취소를 되돌리는 판단)"는 성격이 달라서,
  뒤의 둘은 여전히 책임자류만 할 수 있게 남겨뒀다. 전이 액션에 따라
  권한이 달라지므로, 라우트에서는 `formData`를 먼저 읽어 액션을 안 다음
  권한을 가린다.
- **화면**: 활동 상세(`/activities/[activityId]`)의 "업무" 절은 이제 책임자
  에게는 전체 목록·등록 폼을, 책임자가 아니더라도 자신이 담당자로 배정된
  업무가 있으면 "내가 담당한 업무"로 그 업무들만(등록 폼 없이, 시작·완료
  버튼만) 보여준다 — 둘 다 아니면 절 자체가 보이지 않는다. 서비스 분류
  절 바로 다음, 하위 활동 절 앞에 뒀다.
- **세부 활동(할 일)에 대한 기여 작성**(세부 활동 기여 라운드): 책임자가
  Task로 적어 둔 "기여할/필요한 일" 중 어느 것을 했는지 기여(Contribution)
  에서 선택적으로 밝힐 수 있다 — 질문 받은 "책임자가 세부 활동으로
  '기여할/필요한 일'을 적을 수 있는가"는 이미 Task 모델이 거의 그대로
  답하고 있었고(제목·설명·담당자·기한이 있는 활동 하위 할 일), 빠져 있던
  건 "그 할 일에 대해 기여를 작성하는" 연결고리뿐이었다. `Contribution.
  taskId`(선택)를 추가해 메웠다 — `activityId`와 별도 필드로 둔 것은
  Task 자체가 활동 또는 결정 중 하나에 속하고(xor) 기여는 활동에만 달
  수 있어 두 상위 개념이 어긋날 수 있기 때문이다. 폼 제출 시
  `/api/contributions/save`가 "그 Task.activityId가 이 기여의 activityId
  와 같은가"를 서버에서 다시 검증한다(폼 조작으로 다른 활동의 taskId를
  끼워 넣는 것까지 막는다) — 실제로 다른 활동 소속 Task의 id를 끼워
  보내 거부됨을 확인했다(검증 이력 참고).
- **할 일 선택지는 화면이 이미 활동을 알고 있을 때만 보여준다**: 이
  코드베이스의 모든 폼은 순수 서버 렌더링이라(자바스크립트로 "활동을
  고르면 그 활동의 할 일 목록을 다시 불러오는" 동적 연동이 없다),
  "활동 또는 상담·수요" 드롭다운에서 방금 고른 값에는 반응할 수 없다.
  대신 활동 상세의 새 "이 업무로 기록하기" 링크(`?activityId=…&taskId=…`)
  나 내 참여의 "이 활동으로 기록하기" 링크(`?activityId=…`)로 들어오거나,
  이어 작성·정정처럼 이미 활동이 정해진 기록을 열 때만 그 활동의 (취소
  되지 않은) 할 일 목록을 보여준다 — 일반 드롭다운에서 활동만 고른
  경우에는 할 일 선택지가 아예 나타나지 않는, 받아들이기로 한 한계다.
- **세부 활동이 보이는 곳**: 내 기여(`/my/contributions`)·담당자 확인함
  (`/review`) 목록에 활동·상담 제목 바로 아래 "세부 활동: 〈Task 제목〉"
  한 줄을 추가했다 — 둘 다 기존에 `activity`/`need`만 `include`하던 걸
  `task`까지 넓힌 것뿐이라 새 쿼리는 없다.

## 회의·결정 (`/decisions`, FR-15(R2) 구현)

R2 세 번째 조각이자 "회의 → 결정 → 담당 업무 → 이행 확인" 흐름의 마지막
고리. 안건·결정문·결정 주체·일자를 기록하는 `Decision` 모델을 추가하고,
방금 만든 `Task`를 "담당 업무"로 그대로 재사용한다(새 상태 모델을 또
만들지 않는다).

- **"이행 확인"은 별도 필드가 아니라 연결된 Task의 상태로 본다**: `Decision`
  자체에는 진행 상태 필드가 없다 — `Task`가 이미 예정/진행중/완료/취소
  상태를 갖고 있어, 결정 상세 화면이 연결된 업무 목록을 "이행 현황"으로
  그대로 보여준다(완료 건수/전체 건수). 같은 개념을 두 곳에서 따로
  추적하지 않기 위한 선택이다.
- **결정 주체는 `Subject`를 재사용한다**: 이사회 등 결정 주체는 이미 있는
  `Subject`(PERSON이 아닌 유형 — ORG_UNIT·ORGANIZATION·TEAM)를 참조한다.
  별도 "기구" 개념을 새로 만들지 않는다.
- **활동과의 연결은 처음엔 선택이었다가 필수로 좁혀졌다**: 처음엔 활동
  운영 중 나온 결정이면 `activityId`를 채우고 조합 전체(이사회 등) 결정
  처럼 특정 활동에 속하지 않으면 비워둘 수 있었다. "모든 결정은 어떤
  회의와 반드시 연결되어 있어야 한다"는 요청으로 이 필드를 필수로 좁혔다
  — 자세한 내용은 아래 "회의 분류" 절 참고.
- **권한은 `DECISION_ROLES`(`BOARD`·`SECRETARIAT`·`SYSTEM_ADMIN`)**:
  `src/lib/auth/roles.ts`에 새로 추가했다. 결정은 활동처럼 책임자 1명이
  분명한 구조가 아니라, 의사결정 주체·운영 전반을 다루는 역할의 공동
  소관으로 봤다. 목록·상세 조회는 로그인한 누구나 가능하고(활동·상담·수요
  목록과 같은 원칙), 등록·업무 관리만 이 역할로 제한한다.
- **홈 화면 연동**: `DECISION_ROLES` 보유자에게 "운영 현황" 절에 "결정에
  딸린 미완료 업무 N건" 카드를 추가했다(기존 isAdmin 전용 절을 조건만
  넓혀 재사용).

## 회의 분류와 결정-회의 필수 연결 (`ACTIVITY_MEETING`, 회의 분류 라운드)

"활동에 '회의' 분류를 추가하고 그 분류의 활동은 회의·결정 메뉴에 나오게
해 달라, 모든 결정은 어떤 회의와 반드시 연결되어 있어야 한다"는 요청.
태그·참조 링크 라운드 때처럼 새 자유 개념을 만들지 않고, 이미 있는
`Classification`/`ActivityClassification` 메커니즘을 `ACTIVITY_MEETING`
도메인으로 확장하는 쪽을 택했다 — "회의"는 그 자체로 하나의 값이 아니라
여러 유형(운영위원회·이사회·총회 등)이 있을 수 있는 분류이고, 관리자가
`/admin/classifications`에서 그 유형들을 직접 만들고 관리할 수 있어야
하기 때문이다(이 화면은 `CLASSIFICATION_DOMAINS` 배열을 그대로 순회하는
구조라, 배열에 `ACTIVITY_MEETING` 하나 추가한 것만으로 새 화면 없이
바로 관리 가능해졌다).

- **"회의"는 domain="ACTIVITY_MEETING" 분류가 하나라도 붙은 활동이다**:
  활동 서비스 분류·태그와 같은 체크박스 UI를 활동 상세에 "회의" 절로
  추가했다(`/api/activities/[activityId]/classify`의 `ALLOWED_DOMAINS`에
  `ACTIVITY_MEETING`을 더해 범용 라우트를 그대로 재사용). 책임자만, 종료·
  취소된 활동은 불가 — 다른 분류 태깅과 같은 권한·잠금 규칙이다.
- **`Decision.activityId`를 선택에서 필수로 좁혔다**: 예전엔 "특정 활동
  없음(조합 전체 결정 등)"도 허용했지만, 이제 반드시 회의로 분류된
  활동 하나를 가리켜야 한다. 폼(`/decisions/new`)은 애초에 회의로 분류된
  활동만 선택지로 보여주고, API(`/api/decisions/create`)는 제출된
  activityId가 실제로 `ACTIVITY_MEETING` 분류를 갖고 있는지 다시
  검증한다(요청 조작으로 분류 안 된 활동을 끼워 넣는 것까지 막는다) —
  회의로 분류된 활동이 하나도 없으면 폼이 선택지 대신 "먼저 활동을
  등록하고 회의로 분류하라"는 안내와 `/activities/new` 링크를 보여준다
  (다른 "옵션 없는 선택지" 화면들과 같은 패턴).
- **기존 결정을 깨지 않는 마이그레이션**: 이 서비스는 Vercel 배포마다
  `prisma migrate deploy`가 실제 운영 DB에 그대로 적용된다("Vercel 배포"
  절 참고) — `activityId`를 다짜고짜 NOT NULL로 바꾸면 이미 활동 없이
  등록된 결정이 하나라도 있는 순간 배포 자체가 막힌다. 그래서 마이그레이션
  앞부분에 데이터 보정 `DO` 블록을 넣었다: `activityId`가 비어 있는 결정이
  하나라도 있으면 "미상 회의(소급 등록)"라는 활동을 하나 만들어
  `ACTIVITY_MEETING`(비활성 분류라 새 선택지로는 안 뜬다) 분류를 붙이고,
  비어 있던 결정을 전부 그 활동에 연결한 뒤에야 NOT NULL 제약을 건다 —
  그런 결정이 애초에 하나도 없으면 블록 전체가 아무 일도 하지 않는다.
  표시번호는 `nextDisplayId()`와 같은 "접두사별 원자적 채번" 규칙을
  `display_sequences` 테이블에 직접 반영해 맞췄다. 활동을 가리키는 외래키의
  `onDelete`도 기존 `SetNull`(필드가 선택일 때 맞던 기본값)에서
  `Restrict`로 바꿨다 — NOT NULL과 SetNull은 같이 쓸 수 없고, 회의로 쓰이는
  활동을 실수로 지우는 것 자체를 막는 쪽이 더 안전하다고 봤다.
- **회의·결정 화면 구성**: `/decisions`에 "회의" 절을 새로 추가해
  `ACTIVITY_MEETING` 분류가 붙은 활동을 목록으로 보여주고(각 회의에 딸린
  결정 수를 함께 센다), 기존 "결정" 절은 그대로 두되 "관련 활동(선택)"
  이던 표시를 "회의"로 바꿨다 — 이제 모든 결정에 항상 있는 값이라
  조건부로 보여줄 필요가 없어졌다.
- **옵션 없는 선택지 전반 점검**: "옵션이 없는 셀렉트 박스는 설정 페이지를
  만들어 등록할 수 있게 해 달라"는 요청으로 코드베이스의 모든 `<select>`를
  다시 훑었다. 열거형(enum) 기반이 아니라 DB 테이블에서 옵션을 끌어오는
  선택지는 전부 — 분류(지역·전문영역·서비스 분류·관계 유형·결과물 유형·
  활동 태그·기여 태그·이번 회의까지) `/admin/classifications`, 기구(Subject
  ORG_UNIT)는 `/admin/org-units`, 사람(Subject PERSON)은
  `/admin/subjects/new`로 — 이미 만들 수 있는 화면이 있었다. 유일한
  예외는 계정(Account)인데, 이건 빠뜨린 게 아니라 의도된 설계다: 계정은
  로그인 자격을 동반해야 해서 직접 "계정 생성" 폼이 아니라 초대
  (`/admin/invitations`) → 수락 과정으로만 생긴다. 그래서 이번 라운드는
  새 설정 화면을 추가하지 않았다 — 이미 다 있었다.

## 일정 달력 (`/calendar`, FR-04/FR-14 일부 구현)

"활동과 세부 활동의 일정을 달력 형태로 볼 수 있게 해 달라"는 요청으로
만들었다. 새 모델·새 날짜 필드는 없다 — 활동 등록·수정 때 이미 입력하는
`Activity.plannedStartDate`/`plannedEndDate`(계획)·`actualStartDate`/
`actualEndDate`(실제)와 `Task.dueDate`를 달마다 모아 격자로 다시 보여주는
읽기 전용 화면이다(사회적 자산 현황과 같은 "이미 있는 데이터를 다른
형태로 보여준다" 원칙).

- **활동 날짜는 계획을 우선하고 실제로 보완한다**: `plannedStartDate`가
  있으면 `plannedStartDate`~`plannedEndDate`(종료일 없으면 시작일 하루)
  범위를, 없으면 `actualStartDate`~`actualEndDate`로 같은 방식을 쓴다.
  둘 다 없는 활동은 달력에 올릴 날짜가 없어 제외된다.
- **달 전체를 포괄하는 일정은 조회 시점에 정확히 겹치는지로 거른다**:
  Prisma의 `OR` 조건으로 "이 달과 겹치는 범위"를 표현했는데, 종료일이
  아예 없는(`plannedEndDate: null`) 채로 전월 이전에 시작한 활동은
  겹침 판정에서 빠진다(SQL에서 `NULL >= 기준일` 비교는 항상 거짓이라서)
  — "언제 끝날지 모르는 채로 계속되는 일정"을 정확히 표현하려면 종료일
  없는 범위를 별도로 다뤄야 하는데, 이번 범위에서는 그렇게까지 하지
  않고 알려진 제한으로 남겨뒀다(대부분의 활동은 결국 종료일이나 실제
  종료일이 채워지므로 실무 영향은 작다고 판단).
- **세부 활동(업무)은 활동 상세의 "업무" 절과 같은 가시성 규칙을 따른다**:
  담당 활동의 책임자이거나 본인이 담당자인 업무, 결정에 딸린 업무는
  `DECISION_ROLES` 보유자에게만 보인다 — 활동 상세에서 이미 "책임자가
  아니고 담당자도 아니면 업무 절 자체가 안 보인다"고 정해 둔 것과
  어긋나지 않게, 담당자 확인함(`/review`)이 쓰는 것과 같은 `OR` 조건
  (담당자 본인 · 활동 책임자 · 결정 역할)으로 한 번에 가린다. 활동은
  반대로 `/activities` 목록과 같은 원칙으로 로그인한 누구에게나 열려
  있다 — 그래서 바이스탠더(책임자도 담당자도 아닌 사람) 계정으로는
  활동은 달력에 보이고 업무는 안 보이는 것을 실제로 확인했다(검증
  이력 참고).
- **취소된 업무는 더 이상 일정이 아니다**: `Task.status === "CANCELLED"`
  는 달력에서 뺀다 — 취소되지 않은 업무만 "앞으로 처리해야 할 기한"
  이라는 의미가 있다.
- **격자는 순수 서버 렌더링**: 이 코드베이스의 다른 날짜 범위 화면
  (사회적 자산 현황 등)과 같이 자바스크립트 없이 `?year=&month=` 쿼리
  파라미터로 달을 넘긴다. 한 셀에 일정이 여러 건이면 3건까지만 보여주고
  나머지는 "+N건 더"로 요약한다(칸이 좁아 전부 나열하면 깨지기 때문).
  격자 아래에 "이 달의 활동" 목록도 따로 둬서, 날짜 범위·상태를 칸보다
  자세히 확인할 수 있게 했다.
- **메뉴**: 전체 메뉴·데스크톱 사이드바(`site-menu.ts`)의 "회의·업무"
  그룹에 "일정 달력"을 추가했다 — 회의·결정과 같은 그룹에 둔 것은 업무
  (Task)가 그 둘 모두에서 나오는 공통 소재라서다.

## 활동·기여 태그·참조 링크 (`ActivityClassification`/`ContributionClassification`, `Activity.referenceUrls`/`Contribution.referenceUrls`)

"활동과 기여에 태그를 붙이고 참조 링크를 쓸 수 있게 해 달라"는 요청. 태그를
자유 문자열 배열로 만들지 않은 이유는 기획서 자체에 있다 —
`01-업무지도-사회적회계체계.md`(§5.5 근처)가 "분류와 태그를 정기 정비하고
자유 태그 남발을 제한"하라고 명시해 뒀다. 그래서 이미 활동 서비스 분류에
쓰고 있던 `Classification`/`ActivityClassification` 메커니즘(관리자가
`/admin/classifications`에서 만들고 병합·사용중지할 수 있는 분류표)을
그대로 확장했다.

- **활동 태그는 새 도메인만 추가하면 됐다**: `Activity`는 이미
  `ActivityClassification`로 여러 도메인(지금은 `ACTIVITY_SERVICE`)을 동시에
  달 수 있게 설계돼 있어, `ACTIVITY_TAG` 도메인을 추가하는 것만으로 새
  스키마 없이 태그를 표현할 수 있었다.
- **기여 태그는 새 조인 테이블이 필요했다**: `Contribution`에는 분류를 달
  매개체가 없어 `ContributionClassification`을 `ActivityClassification`과
  완전히 같은 모양(활동 서비스 분류의 원칙을 기여 쪽으로 그대로 복제)으로
  새로 추가하고, `CONTRIBUTION_TAG` 도메인을 참조하게 했다.
- **분류 태깅 라우트를 domain 매개변수로 일반화했다**:
  `/api/activities/[activityId]/classify`는 원래 `ACTIVITY_SERVICE` 하나만
  처리하던 라우트였는데, 폼에서 받은 `domain`(허용 목록: `ACTIVITY_SERVICE`,
  `ACTIVITY_TAG`)에 따라 그 도메인의 링크만 통째로 교체하도록 바꿨다 —
  체크박스 묶음을 두 번(서비스 분류·태그) 그리는 화면에서 로직을 하나만
  유지하면 됐다. 기존 서비스 분류 폼에는 되돌아가서 숨은 필드
  `domain=ACTIVITY_SERVICE`를 추가해야 했다(라우트가 더는 도메인을
  하드코딩하지 않으므로).
- **참조 링크는 분류가 아니라 사람이 적는 자유 URL이라 별도 필드로 뒀다**:
  `Activity.referenceUrls`/`Contribution.referenceUrls`(`String[]`, 기존
  `Subject.previousNames`·`expertiseTags`와 같은 원칙)에 한 줄에 하나씩
  적은 URL을 저장한다. `Activity.sourceUrl`(Notion 이전 출처, FR-12)과는
  성격이 다르다 — `sourceUrl`은 시스템이 "이 기록이 어디서 왔는지"를
  기록하는 것이고, `referenceUrls`는 사람이 "참고할 자료가 어디 있는지"를
  직접 적어 두는 것이다. `http(s)://`로 시작하지 않는 줄이 하나라도 있거나
  20개를 넘으면 전체를 거부하고(부분 저장 없음), 중복은 제거한다. 활동은
  `/api/activities/[activityId]/reference-links`라는 작은 전용 라우트로(큰
  활동 수정 폼에 끼워 넣지 않고, 분류 태깅처럼 그 자리에서 바로 저장),
  기여는 `/api/contributions/save`가 다른 필드와 같은 트랜잭션에서 함께
  저장한다 — "제출" 전에는 활동·필요 연결이 없어도 임시저장이 되는 것과
  같은 원칙으로, 참조 링크·태그도 "저장 먼저" 요구 없이 처음부터 입력할 수
  있다(첨부파일은 실제 파일을 올려야 해서 기존 기여가 먼저 있어야 하는
  것과 다르다 — 참조 링크·태그는 URL·분류 id만 있으면 되므로 메인 폼
  제출만으로 끝난다).
- **기여 태그·참조 링크 권한은 기여 자체의 권한 그대로다**: 새 권한 검사를
  추가하지 않았다 — `/api/contributions/save`는 이미 제출자 본인(또는
  처음 작성)만 쓸 수 있고 `DRAFT`/`NEEDS_REVISION` 상태만 고칠 수 있으므로,
  태그·참조 링크도 자연히 같은 제약을 받는다.
- **태그는 존재하고 활성 상태인 것만 인정한다**: 활동 쪽은 기존 서비스
  분류와 같은 검증(제출된 id 중 실제로 그 도메인에 속하고 `active: true`인
  것만 반영), 기여 쪽도 같은 방식으로 `CONTRIBUTION_TAG` 도메인이 아닌
  id(예: `ACTIVITY_TAG`의 id)를 끼워 보내면 조용히 무시된다 — 실제로 다른
  도메인의 분류 id를 보내 반영되지 않음을 확인했다(검증 이력 참고).
- **화면**: 활동 상세에 "서비스 분류" 절 바로 아래 "태그"·"참조 링크" 절을
  새로 뒀다(둘 다 책임자만 편집, 종료·취소된 활동은 잠김 — 다른 활동
  편집과 같은 원칙). 기여 작성 화면(`/my/contributions/new`)에는 메인 폼
  안에 태그 체크박스(`<fieldset>`)와 참조 링크 textarea를 추가했다. 태그·
  참조 링크는 내 기여(`/my/contributions`)·담당자 확인함(`/review`)
  목록에도 배지·링크 목록으로 표시했다. 관리자의 분류 관리 화면
  (`/admin/classifications`)은 이미 `CLASSIFICATION_DOMAINS` 배열을 순회해
  도메인별 절을 그리는 구조라, 새 도메인 두 개(`ACTIVITY_TAG`,
  `CONTRIBUTION_TAG`)를 그 배열에 추가한 것만으로 자동으로 태그 관리
  화면이 생겼다 — 이 화면 자체는 고치지 않았다.

## 자원 관리 (`/resources`, FR-21(R3) 구현)

R3의 첫 조각. 재무 정책 결정이 필요한 FR-19·20(계약·청구, 입출금)과 달리,
자원(공동 장비·물품) 관리는 그런 선행 결정 없이 바로 만들 수 있었다.
"보유·대여·수리·반납·폐기 이력 추적"(핵심 검수 기준)을 `Resource` 모델
하나와 상태 전이로 구현했다.

- **"이력 추적"에 별도 이력 테이블을 두지 않는다**: Task·Need·Activity
  상태 전이와 같은 원칙 — 전이마다 `AuditLog`를 남기고, 전체 이력은 이미
  있는 감사기록 조회 화면(`/admin/audit-log?entityType=Resource&entityId=...`)
  에서 본다. `RESOURCE_ROLES`(아래)가 그 화면의 역할 게이트와 정확히
  같아 접근 권한도 자연히 맞아떨어진다.
- **상태 전이표(`resource-status.ts`)**: 보유(`AVAILABLE`) ↔ 대여
  (`LENT`) ↔ 수리중(`IN_REPAIR`) → 폐기(`DISPOSED`, 종결 — 되돌리는 전이
  없음). 필요·활동·업무와 같은 "이름 붙은 전이표" 패턴을 그대로 따른다.
  "폐기"만 업무의 "다시 열기"와 달리 되돌릴 수 없게 뒀다 — 폐기는 물리적
  처분을 뜻해 "취소"가 운영상 의미가 없다고 봤다.
- **대여만 상대방이 필요하다**: `lend` 전이는 다른 전이와 달리
  `currentHolderSubjectId`(대여자)가 추가로 필요해, API에서 이 전이일
  때만 별도 검증을 한다(Need의 "사업화" 전이가 `activityId`를 추가로
  요구하던 것과 같은 패턴). 대여자는 다른 Subject 참조 필드와 같은 원칙
  으로 진짜 Prisma 관계다 — "책임자류" Account 필드(문자열 전용)의
  예외가 적용되는 대상이 아니다.
- **권한은 `RESOURCE_ROLES`(`SECRETARIAT`·`SYSTEM_ADMIN`)**: 기구·분류
  관리와 같은 운영 전반 권한을 그대로 썼다. 목록·상세 조회는 로그인한
  누구나 가능하고(활동·상담·수요·결정과 같은 원칙), 등록·상태 변경만
  이 역할로 제한한다.
- **홈 화면 연동**: `RESOURCE_ROLES` 보유자에게 "운영 현황" 절에 "반납
  예정일이 지난 대여 자원 N건" 카드를 추가했다.

## 계약·청구 (`/contracts`, FR-19(R3) 구현)

R3 두 번째 조각. 기획서 §14("개발 착수 전 결정할 사항")가 "재무 처리
정책(승인·원천징수·취소/환급·외부 회계 연결)을 R3 개발 전에 정해야
한다"고 못박아 둔 항목이라, 구현 전에 조합과 두 가지를 확인했다:

1. **청구서 승인 흐름**: 작성자·승인자 2단계로 정함(활동의 결재 위임과
   비슷하지만, 선택적 위임이 아니라 항상 둘로 나뉜다 — 청구를 작성한
   계정은 등록 시점부터 자신과 다른 사람을 승인자로 반드시 지정해야
   하고, 그 승인자만 승인·반려할 수 있다).
2. **원천징수(세금 공제) 처리 시점**: 다음 단계(FR-20, 입출금·배분)로
   미루기로 함 — 지금 계약·청구 금액은 전부 세전 총액이고, 실수령액·
   세금 구분은 실제 지급이 생기는 FR-20에서 다룬다.

- **계약과 청구를 분리했다**: `Contract`(계약 — 상대방·금액·기간)와
  `Invoice`(청구 — 그 계약에 딸린 개별 청구 건, 금액·기한·승인 상태)
  둘로 나눴다. "계약금액·청구금액·잔액 구별"(핵심 검수 기준)은 저장된
  필드가 아니라 **파생값**이다 — 잔액 = 계약금액 − (반려·취소를 제외한
  청구금액 합) — 로 계산해 계약·청구 목록·상세 화면에 보여준다. 계약이
  "다 썼는지"를 별도 상태로 저장하지 않고 이 집계로만 드러나게 했다.
- **자가 승인을 애플리케이션과 DB 양쪽에서 막는다**: 청구 등록 API가
  `approverAccountId === 작성자` 요청을 거부하는 것에 더해, DB에도
  `invoices_preparer_not_approver` CHECK 제약(`preparedByAccountId !=
  approverAccountId`)을 둬서 어떤 경로로 들어오는 쓰기든 구조적으로
  막는다(실제로 위반을 재현해 DB가 거부함을 확인 — 검증 이력 참고).
  승인자 선택지는 본인을 뺀 `FINANCE_ROLES` 보유 계정만 보여준다.
- **청구 상태 전이(`invoice-status.ts`)**: 작성중(`DRAFT`) → 승인
  대기(`PENDING_APPROVAL`) → 승인됨(`CONFIRMED`) 또는 반려(`REJECTED`,
  반려 후 다시 작성해 `DRAFT`로 되돌릴 수 있음), 어느 상태에서나 취소
  가능. 제출·다시작성·취소는 작성자만, 승인·반려는 승인자만 — 권한
  분기를 전이 액션별로 나눈 상수(`PREPARER_ACTIONS`/`APPROVER_ACTIONS`)
  로 표현해 라우트가 매번 다시 나열하지 않게 했다. `PAID`(수납 완료)
  상태는 아직 없다 — 입출금·배분(FR-20)이 생겨야 의미가 생기는 상태라
  미리 만들지 않았다.
- **금액은 문자열 그대로 Prisma Decimal에 넘긴다**: `Need.budgetMin/budgetMax`
  와 같은 원칙 — 폼에서 받은 금액 문자열을 `Number()`로 변환해 저장하면
  부동소수점 반올림 오차가 생길 수 있어, 유효성 검사(0 이상의 유한수인지)
  에만 `Number()`를 쓰고 저장은 원본 문자열로 한다.
- **권한은 `FINANCE_ROLES`(`FINANCE`·`SYSTEM_ADMIN`)**: 금전 정보라
  다른 R2/R3 목록(활동·상담·수요·결정·자원)과 달리 **조회 자체도**
  이 역할로 제한한다 — v1.0 §3 역할표가 계약·청구·수납·지급 확인을
  재무 담당자 소관으로 명시해 뒀다.
- **홈 화면 연동**: `FINANCE_ROLES` 보유자에게 "운영 현황" 절에 "내
  승인을 기다리는 청구 N건" 카드를 추가했다(본인이 승인자로 지정된
  PENDING_APPROVAL 청구 수).

## 입출금·배분·대사 (`/transactions`, FR-20(R3) 구현, R3 마무리)

R3 마지막 조각. FR-19에서 미뤄 둔 원천징수(세금 공제) 처리도 이번에
다룰 차례였지만, 다시 범위 밖으로 남겼다 — 공통 규칙("원천징수가 있는
지급은 수령인에게 지급할 금액과 세금 관련 의무를 구별한다 … 초기
시스템에서 처리하지 않는 세부 회계는 외부 회계 참조와 대사 상태로
관리한다")이 가리키는 그대로, 세금 세분화는 외부 회계 쪽 몫으로 보고
지금은 "받은/보낸 총액"과 외부 참조·대사 여부만 기록한다.

- **"입출금"과 "배분"을 분리했다**: `Transaction`(실제로 통장에 들어오거나
  나간 돈 자체)과 `Allocation`(그 돈을 어느 청구에 얼마나 적용했는지)
  둘로 나눴다 — 거래 하나가 여러 청구에 나뉘어 배분될 수도(다건 배분),
  청구 하나가 여러 거래로 나뉘어 수납될 수도(분할 수납) 있어서다
  (AT-12). 등록 순서도 실제 흐름과 맞췄다: 거래부터 기록하고, 그 다음
  어느 청구에 배분할지 고른다.
- **초과 배분 방지(BR-11)는 양쪽 한도를 모두 본다**: 배분 등록 시
  "이 청구가 이미 받은 금액 + 이번 배분"이 청구 금액을 넘는지, "이
  거래가 이미 배분한 금액 + 이번 배분"이 거래 금액을 넘는지 둘 다
  확인한다 — 둘 다 `$transaction` 안에서 다시 집계해 확인하므로 동시
  요청으로 한도를 넘기는 경쟁 상태를 피한다. 실제로 완납된 청구에 더
  배분을 시도해 거부됨을 확인했다(검증 이력 참고).
- **"취소·환급"은 Resource·Task와 같은 원칙(BR-12 "원거래와 연결된
  이력을 남김")**: `Allocation`을 지우지 않고 `status`를 `REVERSED`로
  바꾼다. 거래·청구 양쪽의 "남은 잔액"은 `ACTIVE` 배분만 합산해 그때
  그때 계산하는 파생값이라(Contract의 "잔액"과 같은 원칙), 취소 즉시
  잔액에 반영되고 별도 재계산 작업이 필요 없다 — 반영이 실제로 즉시
  이루어짐을 확인했다(AT-13, 검증 이력 참고).
- **대사(`reconciledAt`)는 사람이 직접 맞춰본 뒤 표시하는 수준이다**:
  외부 회계 장부와의 자동 대조 로직은 범위 밖이고, "대사 완료 처리"
  버튼 하나로 시점만 남긴다.
- **청구에 `PAID` 상태를 새로 추가하지 않았다**: FR-19 때 "입출금·배분이
  생겨야 의미가 생기는 상태"라 미뤄 뒀던 그 상태를, 막상 FR-20을
  만들고도 추가하지 않기로 했다 — 완납 여부도 Contract의 잔액과 같은
  원칙으로 파생값(그 청구에 걸린 ACTIVE 배분 합계 ≥ 청구 금액)으로
  판단한다. 별도 상태로 저장하면 배분이 취소될 때마다 상태를 다시
  맞춰야 하는 동기화 버그 여지가 생기는데, 파생값은 그 문제 자체가
  없다. 계약 상세 화면에 확정된(CONFIRMED) 청구마다 "수납 N원/M원
  (완납)" 줄을 추가해 이 파생값을 보여준다.
- **권한은 `FINANCE_ROLES`**: 계약·청구와 같은 원칙으로 조회도 제한한다.
- **홈 화면 연동**: "대사되지 않은 거래 N건" 카드를 추가했다.

## 지표·성과 (`/indicators`, FR-18(R2) 구현)

R3를 끝낸 뒤 다시 R2로 돌아와 마지막 조각을 채웠다(FR-16 교육 운영은
아직 비어 있다 — "아직 없는 것" 참고). R4의 사회적 자산(FR-23)이
참조할 "초기 지표"(v1.0 §9)들을 기록할 수 있는 기반이라, R4로 넘어가기
전에 먼저 채웠다.

- **정의(IndicatorDefinition)와 측정값(IndicatorMeasurement)을
  분리했다**: 분류 관리(Classification)와 비슷한 역할 분담이지만,
  지표는 산식·단위처럼 분류표 스키마로는 못 담는 필드가 필요해 별도
  모델로 뒀다. 정의는 재사용되는 지표 "종류"(예: "자원활동 시간"), 측정값은
  특정 기간에 대해 실제로 기록한 수치다.
- **자동 집계(이후 라운드)**: v1.0 §9가 나열한 9개 초기 지표 중 학습
  변화를 뺀 8개는 기존 데이터에서 그대로 계산할 수 있어, 정의에
  `autoMetric`(`AutoIndicatorMetric` enum, nullable)을 연결해 두면
  그 정의에 딸린 측정값은 사람이 숫자를 입력하는 대신 시스템이 직접
  계산한다(`indicator-auto-metrics.ts`). `autoMetric`이 없는 정의(기존
  정의 전부·앞으로 만들 임의의 지표)는 지금까지와 똑같이 수동 입력만
  가능하다 — 모든 지표를 자동화하는 게 아니라 "산식이 정확히 정해진
  것만" 화이트리스트로 늘려가는 설계다. 자세한 내용은 아래 "지표 자동
  집계" 절 참고.
- **"버전 명시"(FR-18 핵심 검수 기준)는 측정값에 산식·단위를 그대로
  복사해 두는 것으로 구현했다**(`formulaSnapshot`/`unitSnapshot`) — BR-14
  "확정 보고서는 지표 정의·집계 기준·생성 시점을 함께 보존"을 그대로
  따른 것이다. 나중에 정의의 산식이 바뀌어도 이미 기록된 측정값의
  snapshot은 그대로 남아, "이 수치를 어떤 기준으로 쟀는지"가 조용히
  달라지지 않는다 — 실제로 정의를 수정한 뒤 기존 측정값의 snapshot이
  그대로임을 확인했다(검증 이력 참고).
- **증거 수준은 Contribution과 다른 전용 4단계 enum을 새로 만들었다**:
  v1.0 §9가 사회적 회계 전체에 요구하는 "외부 자료·객관 기록, 담당자
  확인, 참여자 자기보고, 추정" 그대로다. Contribution의
  `ContributionEvidenceLevel`은 3단계(자기보고·참여자확인·문서화)로
  "추정"이 아예 없어 재사용할 수 없었다 — 지표는 "추정치는 확정 실적과
  분리한다"(AT-11)가 핵심 검수 기준이라 추정 수준이 꼭 있어야 한다.
  측정값을 등록할 때 추정치도 그대로 저장되고(막지 않는다), 화면에서
  "추정" 배지로 구분해서 보여주는 쪽으로 분리를 구현했다 — 실제로 확정
  기록과 추정 기록을 섞어 등록한 뒤 필터링이 정확히 갈림을 확인했다.
- **측정값은 직접 고치지 않고 정정 이력으로 남긴다**(측정값 수정·정정
  라운드): Activity의 정정 이력(`revisionOfId`/`supersededByActivityId`)
  과 같은 패턴을 그대로 가져왔다 — 자세한 내용은 아래 "측정값 정정" 절
  참고.
- **권한은 `INDICATOR_ROLES`(`SECRETARIAT`·`SYSTEM_ADMIN`)**: 자원
  관리와 같은 운영 전반 권한. 조회(목록·상세)는 금전 정보가 아니라
  활동·결정처럼 로그인한 누구나 볼 수 있다.

## 지표 자동 집계 (`indicator-auto-metrics.ts`, FR-18(R2) 일부 구현)

"지표·성과"를 처음 채울 때는 자동 집계를 범위 밖으로 남겨뒀는데("아직
없는 것" 참고), 이번 라운드에서 실제로 채웠다. v1.0 §9 "초기 지표" 9개
중 "집계 기준"이 정확히 정해진 8개(학습 변화는 제외 — 사전·사후 응답을
짝지어야 하는 별도 로직이 필요해 또 다른 라운드로 남긴다)를 자동 계산
할 수 있게 했다.

- **정의에 `autoMetric`을 연결하면 그 정의의 측정값 전부가 자동 계산
  대상이 된다**: `IndicatorDefinition.autoMetric`(nullable
  `AutoIndicatorMetric` enum)이 그 표시다. 등록(`/indicators/new`)
  시점에만 고를 수 있고 나중에 바꾸는 기능은 없다 — 정의 자체를 수정하는
  기능이 애초에 없어서, 자연히 "한 번 정하면 그대로"가 됐다.
- **8개 산식은 사회적 자산 현황(`/social-assets`)이 이미 쓰는 것과
  똑같다**: `VOLUNTEER_PARTICIPANTS`(자원활동 참여자 수)·
  `VOLUNTEER_MINUTES`(자원활동 시간)·`MEMBER_PARTICIPATION_RATE`
  (조합원 참여율)·`EXPERTISE_CONTRIBUTION_COUNT`/`_MINUTES`(전문역량
  기여 건수·시간)·`PARTNER_ORGANIZATION_COUNT`(협력단체 수)·
  `DELIVERABLE_REUSE_COUNT`(지식 재사용)·`AVAILABLE_RESOURCE_COUNT`
  (자원 가용성)·`CONTRIBUTION_CONCENTRATION_RATE`(운영 집중도 — v1.0
  §9의 "입력·확인·담당 업무 집중도" 전체가 아니라, 이미 구현돼 검증된
  "기여시간 집중도"로 범위를 좁혔다). "전문역량 기여"는 v1.0 §9에서
  건수·시간 두 숫자인데 `IndicatorMeasurement.value`는 하나뿐이라, 두
  개의 별도 `autoMetric`으로 쪼갰다 — "역량 유형별" 세부는 이 자동 지표
  범위 밖이고, 필요하면 `/social-assets`의 역량 유형별 집계를 본다.
  같은 산식을 두 화면이 각자 다시 짜지 않도록, 사회적 자산 현황 쪽
  쿼리를 그대로 옮겨 썼다(완전히 공유 함수로 뽑아내지는 않았다 — 두
  화면이 기간 처리 디테일이 조금씩 달라서, 억지로 합치면 오히려 더
  읽기 어려워질 것 같았다).
- **기간과 무관하게 "지금" 기준으로 계산하는 지표가 둘 있다**
  (`PERIOD_INDEPENDENT_AUTO_METRICS`): `AVAILABLE_RESOURCE_COUNT`(자원
  상태는 과거 스냅샷을 저장하지 않는 라이브 필드라 지금 값만 알 수
  있다)와 `CONTRIBUTION_CONCENTRATION_RATE`(사회적 자산 현황도 이
  지표를 항상 "최근 12개월" 고정창으로 본다 — 자산은 흐름이 아니라
  잔액이라는 설계). 측정값의 `periodStart`/`periodEnd`는 그래도 받는다
  — "언제 쟀는지" 기록용일 뿐 값 계산에는 쓰이지 않는다는 걸 화면
  안내 문구로 명시했다.
- **"분모 0이면 미산출"(v0.1 §2.5)은 저장을 막는 것으로 구현했다**:
  `AutoMetricUnavailableError`를 던지면 라우트가 `error=
  auto_metric_unavailable`로 되돌리고 측정값을 아예 만들지 않는다 —
  0이나 `NaN`을 조용히 저장해 나중에 "진짜 0명 참여"와 "애초에 계산이
  안 됐음"을 구별 못 하게 되는 상황을 피하려는 것이다(`MEMBER_
  PARTICIPATION_RATE`의 분모인 자격 유효 조합원이 하나도 없는 기간,
  `CONTRIBUTION_CONCENTRATION_RATE`의 분모인 최근 12개월 확인된
  기여시간이 전혀 없는 경우 둘 다 실제로 재현해 거부됨을 확인했다 —
  검증 이력 참고).
- **증거 수준은 `EXTERNAL_RECORD`로 강제한다**: 시스템이 DB에서 직접
  계산한 값이라 "직접 측정·로그"(v0.1 §2.4 근거 등급 A)에 정확히
  해당한다. 자동 지표의 측정값 등록 폼에는 값·증거 수준 입력란 자체가
  없다(수동 지표와 다른 분기) — 폼에 있어도 어차피 서버가 무시할
  것이므로, 처음부터 안 보여주는 쪽을 택했다.
- **화면**: 지표 상세(`/indicators/[id]`)에 "자동 집계: 〈산식 이름〉"
  배지를 추가했고, 측정값 등록 폼은 자동 지표면 기간 입력란만 남기고
  안내 문구("이 지표는 자동 계산됩니다…")를 보여준 뒤 제출 버튼 문구도
  "자동 계산해서 등록"으로 바꾼다.

## 측정값 정정 (`/indicators/measurements/[measurementId]/revise`, FR-18(R2) 일부 구현)

"측정값은 등록 후 고치지 않는다"고 선을 그었던 걸 이번 라운드에서
풀었다. 다만 "수정"이 아니라 Activity의 정정 이력과 똑같은 모양이다 —
`IndicatorMeasurement`가 "확정 실적류" 기록이라 원본을 건드리지 않고
새 행을 만든다.

- **스키마는 Activity 정정 이력을 그대로 복사했다**: `revisionOfId`
  (어떤 측정값을 대체하는지)·`revisions`(이 측정값을 대체한 것들, 거의
  항상 최대 1개)·`supersededById`(`@unique`, 지금 나를 대체한 측정값)
  세 필드를 Activity의 `revisionOfId`/`revisions`/
  `supersededByActivityId`와 한 글자도 다르지 않은 구조로 추가했다
  (`20261208060000_add_indicator_measurement_revision`). Contribution의
  정정(수정본을 "확인"해야 현재 기록이 되는 2단계 흐름)이 아니라
  Activity의 정정(만드는 즉시 현재 기록이 되는 1단계 흐름)을 따른
  이유도 같다 — `IndicatorMeasurement`에는 "확인자"라는 개념이 없고
  `INDICATOR_ROLES` 보유자 본인이 그대로 기록하는 성격이라, 본인이
  정정하는데 남이 또 확인해 줄 대상이 없다.
- **정정 가능 대상은 "아직 대체되지 않은 측정값"뿐이다**:
  `supersededById`가 이미 찬 측정값(과거 버전)을 정정하려 하면
  `error=already_revised`로 거부하고 지표 상세로 돌려보낸다 — 체인을
  건너뛰고 과거 버전에서 다시 갈라지는 걸 막아, 정정 이력이 항상 일직선
  으로만 이어지게 한다. 실제로 이미 정정된 원본을 다시 정정하려는
  시도가 거부됨을 확인했다(검증 이력 참고).
- **자동 지표의 정정도 측정값 등록과 완전히 같은 분기를 탄다**:
  `/api/indicators/measurements/[measurementId]/revise`가
  `/api/indicators/[id]/measurements/create`와 똑같이
  `definition.autoMetric`을 확인해, 있으면 새로 고른 기간으로 값을
  다시 계산하고(`computeAutoIndicatorValue`) `evidenceLevel`을
  `EXTERNAL_RECORD`로 강제한다 — "정정이라고 다른 경로를 타지 않는다."
  실제로 기간을 한 달에서 두 달로 넓혀 정정한 뒤, 새 측정값이 넓어진
  기간의 기여를 모두 반영해 값이 정확히 바뀜을 확인했다(검증 이력
  참고).
- **화면은 Activity의 `/activities/[id]/revise`와 같은 전용 페이지다**:
  등록 폼과 같은 필드를 원본 값으로 미리 채워 보여준다(`defaultValue`).
  별도 토글 없이 전용 페이지로 둔 것도 Activity와 같은 이유다 — 측정값
  목록의 각 항목마다 전체 폼을 매번 펼쳐 두면 화면이 번잡해진다.
  지표 상세(`/indicators/[id]`)의 측정값 목록에는 대체되지 않은
  측정값에만 "정정 →" 링크를 보여주고, 정정된 측정값에는 "정정됨"
  배지와 "→ IND-00xx(으)로 대체됨"을, 정정본에는 "정정 이력: IND-00xx를
  대체"를 보여준다 — 같은 정의 안에서 이미 불러온 목록으로 서로의
  displayId를 찾으므로 추가 쿼리가 없다.
- **감사기록은 Activity 정정과 같은 모양으로 둘 다 남긴다**: 원본에는
  `UPDATE`("정정 이력: IND-00xx로 대체됨"), 새 행에는 `CREATE`("정정
  이력: IND-00xx를 대체하며 생성됨") — 실제로 둘 다 정확한 내용으로
  남는 것을 확인했다(검증 이력 참고).

## 결과물·지식 (`/deliverables`, FR-17(R2) 구현)

v1.0 §4 "지식 축적:
결과물 등록 → 검토 → 공개범위 결정 → 재사용"을 그대로 모델링했다.
사회적 자산(FR-23)의 "지식·콘텐츠" 영역(문서·교안·코드·사례 생산 →
재사용 가능한 결과물)이 바로 이 모델을 참조하게 된다.

- **공개범위 기본값이 `PENDING_REVIEW`다**: 다른 모델(Activity·Need·
  Subject)의 `visibility`는 기본값이 `TEAM`인데, `Deliverable`만
  `PENDING_REVIEW`로 뒀다 — "등록"과 "공개범위 결정"이 분리된 단계라는
  업무 흐름을 스키마 기본값에 그대로 드러낸 것이다. 기존
  `VISIBILITY_LABELS`(activity-labels.ts)를 그대로 재사용했다(이미
  "공개 검토 대기"라는 라벨이 준비돼 있었다 — R1 스키마 설계 때부터
  이 흐름을 염두에 뒀던 것으로 보인다).
- **유형은 관계 유형(RELATIONSHIP_TYPE)과 같은 원칙으로 `Classification`
  을 재사용한다**(`DELIVERABLE_TYPE` 도메인 추가) — "분류 관리" 화면이
  등록·병합을 그대로 내어준다.
- **"버전"은 새 행으로 표현하고, `previousVersionId`로 이전 버전을
  가리킨다**: Activity·Contribution의 정정 이력과 같은 원칙이지만, 그
  둘과 달리 "이전 버전은 잠금" 같은 제약은 두지 않았다 — 결과물은 여러
  버전이 동시에 참고될 수 있어서다(예: 옛 교안도 그대로 유효할 수 있음).
- **"재사용 활동 연결"은 별도 조인 테이블(`DeliverableReuse`)이다**:
  원 활동(`Deliverable.activityId`, 최초 생산처)과 재사용 사례
  (`DeliverableReuse`, 나중에 다른 활동에서 가져다 쓴 기록)를 구분했다
  — 같은 결과물·활동 조합은 유일 제약으로 중복 등록을 막는다(실제로
  중복 등록을 시도해 거부됨을 확인했다 — 검증 이력 참고).
- **공개범위는 저장·표시만 한다**: Need·Subject와 같은 한계 — 실제 접근
  차단(예: RESTRICTED를 누가 못 보게 막는 것)은 이번에도 새로 만들지
  않았다(Activity는 이후 "가시성 필터 적용 — Activity(FR-25 1단계)"
  절에서 따로 적용했다 — Deliverable은 그 범위 밖). 아래 "결과물 실제
  파일 첨부"의 다운로드 권한도 그래서 visibility를 보지 않고 활동·상담
  첨부와 같은 "담당 권한" 기준으로만 가린다.
- **권한은 `DELIVERABLE_ROLES`(`SECRETARIAT`·`SYSTEM_ADMIN`)**: 자원·
  지표와 같은 운영 전반 권한. 조회는 로그인한 누구나 가능하다.
- **결과물 실제 파일 첨부**: 활동·상담·기여 첨부(ADR-0004)와 같은 저장
  방식을 결과물에도 적용했다 — `AttachmentEntityType`에 `DELIVERABLE`을
  추가(`20261207040000_add_deliverable_attachment_entity_type`, `ALTER
  TYPE ... ADD VALUE`)하고, `entityType`/`entityId`로 참조하는 기존
  방식(Activity·Need와 같은 원칙 — Contribution처럼 전용 FK를 추가로
  두지는 않았다)을 그대로 따랐다. **담당 권한은 `DELIVERABLE_ROLES`**다
  — 활동·상담과 달리 결과물에는 "담당자 1명" 필드(managerAccountId 등)가
  없어서, 업로드·다운로드·삭제 모두 역할 보유자 기준으로 가린다(삭제는
  기존 원칙 그대로 업로더 본인만, 보관(`archivedAt`)된 결과물에는 추가할
  수 없음). **허용 파일 형식을 공유 허용 목록 자체에 넓혔다**
  (`attachment-storage.ts`의 `ATTACHMENT_ALLOWED_MIME_TYPES`에 docx·
  xlsx·pptx·zip·markdown/일반 텍스트를 추가) — 기획서가 결과물 예시로
  "가이드·코드·템플릿"을 드는데 기존 허용 목록(이미지·PDF)만으로는
  부족했기 때문이다. entityType별로 다른 허용 목록을 두지 않고 기여·
  활동·상담 첨부에도 똑같이 넓어지게 했다(ADR-0001 — 쪼갤 필요가
  확인되기 전에는 하나로 둔다). `<input accept>` 속성에 반복해서 나열
  하던 걸 `ATTACHMENT_ACCEPT_ATTR` 상수로 묶어, 허용 목록이 또 바뀌어도
  업로드 폼 네 곳을 따로 고칠 필요가 없게 했다.

## 교육 운영 (`/activities/[activityId]`, FR-16(R2) 구현, R2 완료)

R2의 마지막 조각. v1.0 §1 통합 규칙 "활동 구조: 사업·교육·컨설팅·
조합활동은 공통 활동에 연결하고 유형별 상세정보 추가"를 그대로
따른다 — 교육은 새 최상위 엔티티가 아니라 **활동(서비스 분류 "교육"
태그)에 딸린 출석·평가**다. "신청"은 이미 있는 `ActivityAssignment`를
그대로 쓰고(v1.0 §4 "신청 → 참여"), 이번엔 "출석 → 평가"(→ 후속활용
확인)만 `Attendance`·`Evaluation` 두 모델로 새로 채웠다.

- **참여자는 두 축 중 하나로 식별한다**: "참여자 또는 과정 내 식별자"
  (v1.0 §7) — 계정·주체 등록을 거치지 않고 참여한 사람(외부 특강
  참석자 등)도 다룰 수 있어야 해서, `participantSubjectId`(등록된
  Subject) 또는 `courseIdentifier`(이름+연락처 등 자유 입력) 중 정확히
  하나만 받는다. `Contribution`의 활동/필요 xor와 같은 원칙으로 raw
  SQL CHECK를 뒀다.
- **"과정 내 중복 방지"(FR-16 핵심 검수, 익명 참여자 포함)는 부분 유일
  인덱스로 구현했다**: 일반 `@@unique`는 Postgres에서 NULL을 서로
  다르다고 취급해 "둘 중 하나만 채워지는 필드 쌍"에는 쓸모가 없다 —
  (activityId, participantSubjectId) WHERE participantSubjectId IS NOT
  NULL과, (activityId, courseIdentifier) WHERE courseIdentifier IS NOT
  NULL 두 개의 부분 유일 인덱스를 따로 둬야 등록된 참여자·익명 참여자
  양쪽 모두에서 중복을 막을 수 있다(Prisma 스키마 DSL로는 WHERE 절이
  있는 인덱스를 표현할 수 없어 raw SQL로 추가했다). 실제로 등록된
  참여자·익명 참여자 양쪽 다 같은 활동 안에서 중복 등록을 시도해
  거부됨을 확인했고, **다른 활동에서는 같은 사람·같은 식별자로 다시
  출석할 수 있음**(범위가 활동 단위라는 것)도 함께 확인했다(검증
  이력 참고).
- **평가도 같은 식별 원칙에 "시점"(PRE/POST)을 더했다**: v1.0 §9 초기
  지표 "학습 변화: 사전·사후 모두 응답한 사람의 변화와 응답률"이
  참여자당 사전 1건·사후 1건을 전제로 짝짓기 때문에, 평가에도 같은
  부분 유일 인덱스를 (activityId, 참여자축, timing) 기준으로 뒀다 —
  같은 참여자가 같은 시점에 두 번 응답하는 것만 막고, 사전·사후는
  각각 따로 허용한다. 실제로 사전 60점·사후 85점을 등록해 변화량(25)을
  계산할 수 있음과, 같은 시점 중복 등록이 거부됨을 확인했다.
- **BR-09·AT-10 "교육 출석을 자원활동 시간으로 자동 전환하지 않음"은
  코드를 안 짜는 것으로 지킨다**: `Attendance`·`Evaluation` 어디에도
  `Contribution`을 자동 생성하는 로직이 없다 — 자원활동 기여를 남기고
  싶다면 교육 담당자가 평소처럼 기여 작성 화면에서 직접 입력해야 한다.
- **화면은 활동 상세의 새 절이다**: 업무(Task)와 같은 자리에 "출석"·
  "평가" 절을 추가했다(책임자에게만 보임) — 목록·등록 폼. 별도
  "교육 운영" 전용 화면을 새로 만들지 않고 기존 활동 상세에 얹은 것도
  "공통 활동에 유형별 상세정보 추가"라는 원칙을 그대로 따른 것이다.
- **학습 변화 집계 화면은 없다**: 사전·사후 점수 차이를 자동으로
  계산·표시하는 리포트는 만들지 않았다 — 지금은 개별 기록을 남기는
  데까지만이다. 지표·성과(FR-18, `/indicators`)는 다른 8개 초기 지표를
  자동 계산하지만(아래 "지표 자동 집계" 절), 학습 변화만은 사전·사후
  응답을 먼저 짝지어야 하는 매칭 로직이 따로 필요해 자동 집계에서도
  제외했다 — 집계가 필요하면 조합이 직접 계산해 수동 등록하는 식으로
  연결하면 된다.

## 사회적 자산 현황 (`/social-assets`, FR-23(R4) 1~3단계 구현)

R2·R3를 끝낸 뒤 R4로 넘어간 조각. FR-23 핵심 검수 기준("활동 실적과
현재 활용 가능한 자산 구별")을 영역별로 나눠 구현하기로 하고, 1단계에서
데이터가 가장 풍부한 세 영역(자원활동·전문역량·공동자원)을, 2단계에서
협력관계·지식·콘텐츠 두 영역을, 3단계에서 조합원 참여 영역을 추가했다 —
이걸로 v1.0 §9가 초기 지표로 든 영역을 모두 다뤘다("권장 7대 자산" 중
관계·지식·공유자원·역량·참여 다섯은 이 화면에, 나머지 둘인 거버넌스·
미션성과는 결정(`/decisions`)·필요(`/needs`) 같은 다른 화면이 이미
다루고 있거나 더 긴 시계열이 필요해 범위 밖이다).

- **"조합원 참여"는 기획서가 "조합원 참여"와 "참여자 성장"으로 나눠
  부르던 걸 하나로 합친 것이다**: 01-업무지도 §6.1 "참여 자산" 행이
  핵심 지표("활동 참여자·시간, 신규/재참여율, 역할 분산도")와 증가
  사건("첫 참여, 정기 참여, 책임 수행")을 한 행에 같이 두고 있어 —
  이미 화면 전체가 쓰는 "실적/자산" 틀에 그대로 들어맞는다. 실적이
  "조합원 참여"(참여율·참여시간), 자산이 "참여자 성장"(신규 참여자가
  이탈하지 않고 반복·지속 참여로 옮겨가는지)을 보여주는 셈이다.

- **새 쓰기(write) 모델이 없다** — 이번 라운드까지의 다른 모든 FR과
  다른 점이다. `Contribution`·`Resource`에 이미 쌓인 데이터를 그때그때
  다시 집계해 보여주는 **읽기 전용** 화면이라, 마이그레이션도 없다.
  "사회적 회계는 활동 기록을 집계하는 체계"(v1.0 §9)라는 설계를 그대로
  반영한 것이다.
- **"활동 실적"(보고기간)과 "축적된 자산"(지금 시점)은 서로 다른 기간
  창을 쓴다**: 실적은 화면에서 고른 보고기간(기본값 최근 90일)을
  그대로 쓰지만, 자산은 보고기간과 무관하게 "지금 기준"으로 고정한다
  — 예를 들어 "지속적으로 참여 가능한 기반"(자원활동 자산)은 최근
  12개월 내 확인된 무급 기여가 있는 사람 수로, 보고기간을 1주일로
  좁혀도 달라지지 않는다. 기획서가 자산을 "그 활동을 통해 형성되어
  이후에도 활용할 수 있는" 것으로 정의해 뒀기 때문이다.
- **"무급 기여시간의 합계"(v1.0 §9)는 기여 유형을 가리지 않는다**: 자원
  활동 실적(시간)은 `contributionType`과 무관하게 `compensationBasis
  = UNPAID_CONSENT`인 확인된 기여를 전부 더한다 — 전문역량 기여(예:
  무급으로 재능기부한 웹개발)도 동시에 "자원활동 시간"에 들어간다.
  전문역량 영역의 "역량 유형별" 집계와 겹치는 게 아니라, 각자 다른
  질문("총 무급 시간이 얼마인가" vs "이 역량을 가진 사람이 몇 명인가")
  에 답하는 것이라 의도적으로 겹치게 뒀다 — 실제로 역량 기여 하나가
  두 집계 모두에 반영됨을 확인했다(검증 이력 참고).
- **전문역량 "축적된 자산"은 전체 기간 기준 역량별 보유 인원(중복
  제거)이다**: "활용 가능한 역량과 경험"(v1.0 §9)을 "지금까지 확인된
  기여로 봤을 때 이 역량을 가진 사람이 몇 명인가"로 옮긴 것 — 보고기간
  제한 없이 전체 기간을 본다(실적 집계와 다른 창).
- **공동자원 실적에 "수리"는 빠졌다**: v1.0 §9는 "장비 확보·수리·재사용"
  을 실적으로 들지만, `Resource`는 확보일(`acquiredAt`)·폐기일
  (`disposedAt`)만 시점을 저장하고 수리는 상태(`IN_REPAIR`)만 가질 뿐
  "언제 수리했는지"를 별도로 기록하지 않는다 — 그래서 실적 집계에는
  확보·폐기 건수만 넣었다. 개별 수리 이력은 감사기록
  (`/admin/audit-log?entityType=Resource`)에서 건별로는 볼 수 있다.
- **권한은 열어 뒀다**: 금전 정보가 아니라 지표·결정처럼 로그인한
  누구나 볼 수 있다. 홈 화면에 조건 없는 링크를 하나 추가했다 — 다른
  R2/R3 화면들과 달리 "운영 현황" 절의 역할별 조건부 카드가 아니라,
  보고용 화면이라 누구나 바로 찾을 수 있어야 한다고 판단했다.
- **협력관계 "활동 실적"은 보고기간 내 새로 맺어진 관계의 상대 단체
  수(중복 제거)다**: v1.0 §9 "협력단체 수: 실제 공동 활동이 확인된
  단체의 중복 제거 수"를 "보고기간 내 `Relationship.startDate`가 속한
  관계에 등장하는 단체(ORGANIZATION·ORG_UNIT·TEAM — `PERSON`은 제외)"로
  옮겼다. `Relationship`은 `fromSubject`→`toSubject` 방향이 있어 양쪽을
  모두 확인해야 어느 쪽에 단체가 왔는지 놓치지 않는다 — 실제로 "단체→
  사람" 방향과 "사람→단체" 방향 둘 다 만들어 양쪽 모두 집계에 들어가는
  것을 확인했다(검증 이력 참고).
- **협력관계 "축적된 자산"은 지금 이 순간 종료되지 않은 관계의 상대
  단체 수다**: "지속 중인 협력 관계"(v1.0 §9)를 `endDate IS NULL OR
  endDate >= now`로 옮기고, 관계 유형(`Classification`, 도메인
  `RELATIONSHIP_TYPE`)별로도 나눠 보여준다 — 종료일이 지난 관계는
  실적(보고기간에 시작됐다면)에는 들어가되 자산에는 빠지는 것을
  실제로 만들어 확인했다(검증 이력 참고).
- **지식·콘텐츠 "활동 실적"은 신규 결과물 등록 건수 + 재사용 사례
  등록 건수다**: v1.0 §9 "지식 재사용: 기존 결과물을 다른 활동에서
  사용한 사례"를 `DeliverableReuse` 테이블(FR-17에서 이미 만들어 둠)의
  보고기간 내 등록 건수로, 신규 결과물은 `Deliverable.createdAt`이
  보고기간에 속하는 건수로 옮겼다.
- **지식·콘텐츠 "축적된 자산"은 공개범위가 결정된 결과물 수다**:
  "재사용 가능한 결과물"을 `visibility != PENDING_REVIEW`(검토 대기가
  아닌, 즉 공개범위가 정해진)이고 보관되지 않은(`archivedAt IS NULL`)
  결과물 수로 옮겼다 — 검토 대기 결과물은 아직 누가 볼 수 있는지조차
  정해지지 않아 "재사용 가능"하다고 볼 수 없기 때문이다. 실제로 검토
  대기 결과물 하나를 만들어 자산 집계에서 빠지는 것을 확인했다(검증
  이력 참고).
- **조합원 참여 실적은 모든 기여 유형을 센다**: 자원활동 영역과 달리
  `compensationBasis`로 거르지 않는다 — "참여 실인원·시간"은 유급·무급을
  가리지 않고, 보상 기준별로는 나눠서 보여준다(v0.1 §2.5 "유급·무급·
  혼합 기여시간"). "반복 참여율"(v0.1 §2.5)은 활동/필요 중 있는 쪽
  (`activityId ?? needId`)으로 "실행 기록"을 식별해, 같은 활동 안에서
  여러 건을 올려도 1회로 센다("동일 회의에서 두 역할 수행은 1회").
- **"조합원 참여율"의 분모는 계정 상태 변경 시점을 정확히 재구성하지
  못해 근사했다**: v0.1 §2.5는 분모를 "기간 중 자격 유효 인원"으로
  정의하고 "탈퇴 전 참여 인정"이라고 못박지만, `Account`에는 상태가
  바뀐 시점(예: 탈퇴 처리 시각)을 따로 기록하는 필드가 없다(ADR-0001
  원칙대로, 수리 이력과 같은 이유로 세분화해 쌓아두지 않았다). 그래서
  분모를 "지금 기준 계정 상태가 PENDING이 아니고, 그 계정이 보고기간
  종료일 이전에 만들어진 사람"으로 근사했다 — PENDING(초대만 받고
  가입을 완료하지 않은 상태)은 제외하지만 WITHDRAWN(탈퇴)은 분모에
  남겨 두어, "이미 탈퇴했어도 탈퇴 전 기여가 있으면 분자에도 반영된다"
  는 조건이 자연히 성립하게 했다. 실제로 탈퇴(WITHDRAWN) 계정 하나에
  보고기간 내 기여 기록을 하나 달아, 분모에는 남고 분자에도 반영되는
  것을 확인했다(검증 이력 참고).
- **계정이 없는 참여자는 참여 실인원에는 들어가지만 조합원 참여율
  분모에는 들어가지 않는다**: `Account`가 아예 없는 `Subject`(로그인
  없이 활동에만 참여한 사람)는 "조합원"이 아니므로 참여율 계산에서는
  제외한다 — 실제로 계정 없는 참여자 하나를 만들어 참여 실인원에는
  포함되고 조합원 참여율 분모·분자에는 포함되지 않는 것을 확인했다
  (검증 이력 참고).
- **"참여자 성장" 자산은 "기여 집중도"와 "3개월 이상 미참여자" 두
  숫자로 좁혔다**: v1.0 §6.1·v0.1 §2.5가 "참여 자산"에 나열한 지표 중
  "신규/정기 참여" 구분·"역할 분산도" 전체를 다 구현하지 않고, 가장
  명확히 정의된 두 개만 옮겼다. 기여 집중도(최근 12개월 상위 3인의
  시간 ÷ 전체 확인된 개인 시간)는 "공개 순위 아님; 담당자 과부하
  점검"(v0.1 §2.5 주석)이라 누구인지는 보여주지 않고 비율만 보여준다.
  3개월 이상 미참여자(자격 유효 조합원 중 최근 3개월간 확인된 기여가
  없는 사람 수)는 v1.0 §6.1 "참여 자산"의 감소·위험 사건("이탈")을
  조기에 포착하기 위한 신호다. "신규/반복 참여자" 구분은 반복 참여율
  (실적)이 이미 다루고 있어 자산 쪽에서 똑같이 다시 만들지 않았다.
- **FR-24는 범위 밖이다**: 기획서가 명시한 선행조건("핵심 전환 완료"
  — 실제 Notion 이전 실행)이 아직 충족되지 않아 이번 R4 작업 범위에서
  아예 제외했다 — 옮길 실제 자료 없이 틀만 만드는 것은 ADR-0001이
  경계하는 일이다.

## 화면과 요구사항 번호의 연결

`src/app` 폴더 구조는 v1.0 §6(화면 구성)의 R1 화면과 §5(FR 번호)에 맞춰 배치했다.
아직 로직이 없는 화면은 `ScreenPlaceholder` 컴포넌트로 표시해, 어떤 화면이 "존재하지만
비어 있는지"와 "아직 라우트조차 없는지"를 구분할 수 있게 했다. `activities/`와 인증
흐름 전체는 실제로 DB에 붙여 스택이 동작하는지 확인했고, 나머지 화면의 데이터 연동은
이후 작업이다.

## 가시성 필터 적용 — Activity (FR-25 1단계, "공동체IT 조합원 활동공유·참여 시스템
개발계획서 v1.1" 대응)

v1.1 개발계획서가 조합원 열람 확대 전 선행 조건(FR-25, "출시 관문")으로
못박은 문제: `Activity.visibility`(공개검토대기/조합원공개/담당팀만/제한)는
저장·표시만 되고 실제 조회 차단이 없었다 — `DELIVERABLE_ROLES` 주석·
`/activities` 목록의 "인증·권한이 붙기 전까지는 임시로 전부 보여준다"는
기존 스켈레톤 주석이 이를 그대로 인정하고 있었다. 실제로 코드를 다시
읽어 확인한 구체적 공백: `/activities`·`/needs`·`/deliverables` 목록과
`/calendar`의 활동 조회 모두 `archivedAt`만 거르고 `visibility`는 전혀
보지 않았다.

이번 라운드는 그중 **Activity 하나만** 공통 서버 가시성 함수로 메운다
(v1.1이 직접 권고한 "소식/달력/댓글/검색에 공통 서버 가시성 함수를
쓴다" 원칙). Need·Deliverable·Subject는 같은 문제가 남아 있고 다음
라운드 범위다(아래 "아직 없는 것"에도 남겨 둠).

- **하나의 WHERE 조각을 목록·상세·달력이 전부 재사용한다**
  (`src/lib/visibility.ts`의 `activityVisibilityWhere(accountId)`):
  목록 조회는 그 조각을 기존 `where`에 그대로 끼워 넣고, 상세 조회는
  `findUnique`를 `findFirst({ where: { id, ...그 조각 } })`로 바꿔 같은
  조각에 `id`만 더한다 — 허용되지 않으면 결과가 없어 존재 자체를 드러내지
  않는다(무단 조회와 404를 구분할 수 없게). 목록·상세가 서로 다른 로직을
  쓰면 한쪽만 고치고 잊어버리는 어긋남이 생기기 쉬워, 아예 로직을 한 곳
  에만 두는 쪽을 택했다.
- **등급별 허용 범위**: `MEMBER`(조합원 공개)는 로그인한 조합원 누구나.
  `PENDING_REVIEW`(공개 검토 대기)·`RESTRICTED`(제한)는 그 활동의
  책임자·결재 위임자·운영 역할(`ACTIVITY_OPERATIONS_ROLES`)·그 활동에
  범위가 지정된 권한 부여(`PermissionGrant` `scopeType=ACTIVITY`)만.
  `TEAM`(담당팀만)은 위 전부에 더해 수락되었거나 진행 중인 참여
  배정자(`ActivityAssignment.status`)까지. 운영 역할 보유자는
  `/review` 등 기존 화면과 같은 원칙으로 전체를 본다(빈 `{}` WHERE).
- **적용한 네 읽기 경로**: `/activities` 목록, `/activities/[activityId]`
  상세, `/calendar`의 활동 조회(날짜 범위 조건이 이미 최상위 `OR`을 쓰고
  있어 가시성 조건과는 `AND`로 감싸 합쳤다 — 같은 객체에 `OR` 키 두 개를
  못 쓰므로), `/my/contributions/new`의 "기록 대상" 드롭다운(역할 제한
  없이 로그인한 조합원 누구나 여는 화면이라 제목이 새는 걸 막아야 했다)과
  `/decisions`의 "회의" 목록(같은 이유). `/decisions/new`는 손대지
  않았다 — `DECISION_ROLES` 자체가 이미 `ACTIVITY_OPERATIONS_ROLES`의
  부분집합이라 들어오는 사람은 항상 전체를 보는 쪽이라 고칠 게 없었다.
- **남겨 둔 범위**: `Decision` 자체에는 `visibility` 필드가 없어, `/decisions`
  목록의 "결정" 절이 보여주는 `decision.activity`(연결된 회의 제목)는
  이번에 다루지 않았다 — 결정에도 공개범위 개념이 필요한지는 별도 설계
  질문으로 남긴다. Need·Deliverable의 visibility는 바로 다음 절에서
  이어서 메웠다. Subject는 그 절의 "남겨 둔 범위"에 이유를 적어 뒀다.

## 가시성 필터 적용 — Need·Deliverable (FR-25 2단계)

"Need·Deliverable·Subject도 같은 가시성 필터로 마저 메워 달라"는 요청으로
FR-25 1단계(Activity)를 이어간다. 같은 `src/lib/visibility.ts`에
`needVisibilityWhere`·`deliverableVisibilityWhere`를 추가했고, 적용
방식(목록·상세가 같은 WHERE 조각 재사용, 허용 안 되면 404)은 Activity와
동일하다.

- **Need는 참여 배정 개념이 없어 TEAM과 RESTRICTED가 같은 허용 범위를
  쓴다**: 담당자(`assigneeAccountId`)·접수자 본인(`raisedBySubjectId`)·
  대상자 본인(`beneficiarySubjectId`)·운영 역할(`ACTIVITY_OPERATIONS_ROLES`)
  만 — Activity처럼 "참여 배정자에게는 TEAM까지 더 열어준다"는 단계가
  없다. 있지도 않은 개념을 억지로 만들어 넣기보다, 실제 데이터 모양 그대로
  반영했다. `scopeType=ACTIVITY` 같은 전용 권한 부여 범위도 Need에는
  없어 그 조건은 아예 뺐다.
- **Deliverable은 연결된 활동(선택)이 있으면 그 활동의 팀을 그대로
  물려받는다**: 작성자(`authorSubjectId`) 본인·운영 역할
  (`DELIVERABLE_ROLES`)은 항상 보고, `activityId`가 채워져 있으면 그
  활동의 책임자·결재 위임자는 전 등급을, 수락·진행 중인 참여 배정자는
  TEAM 등급을 본다 — Activity의 TEAM 허용 범위를 그대로 재사용한
  셈이다. 활동이 없는 결과물(조합 차원에서 직접 등록한 자료 등)은
  작성자 본인·운영 역할로만 좁아진다. `Deliverable.visibility` 기본값이
  `PENDING_REVIEW`라 이 필터가 없으면 대부분의 결과물이 원래는 숨어
  있어야 할 데이터였다.
- **Subject는 이번에 다루지 않았다 — 같은 종류의 노출 경로가 없다**:
  Activity·Need·Deliverable은 모두 "로그인한 조합원 누구나 보는"
  목록·상세 화면이 있어 그 화면이 그대로 공백이었다. Subject는 다시
  확인해 보니 목록(`/admin/subjects`)과 상세(`/admin/subjects/[id]`)
  모두 처음부터 `SECRETARIAT`/`SYSTEM_ADMIN` 전용이라, 일반 조합원이
  직접 열람할 화면 자체가 없다 — 지금 남은 위험은 Activity·Need·
  Deliverable·Decision·Resource 같은 다른 레코드의 표시에 사람 이름이
  끼워져 나오는 간접 노출뿐이고, 이건 "목록·상세에 WHERE 한 줄 추가"로
  풀리는 문제가 아니라 그 각각의 표시 로직을 따로 들여다봐야 하는
  별개의 작업이라 이번 라운드 범위 밖으로 남겼다.

## 조합원 화면 와이어프레임 반영 + 샘플 데이터 시드 스크립트

사용자가 와이어프레임 시안(홈/공유글/활동단위/열람 참여를 짙은 숲색 +
라임 포인트 + 따뜻한 크림 배경, 두 칼럼 레이아웃, 색 배지로 구분된
활동단위 "알약" 표시, 읽음/새 소식 점, 참여 포인트 카드로 그린 정적
HTML)을 주고 "조합원들이 보는 화면을 이런 모양으로, 가상의 데이터를
실제로 DB에 넣어서"를 요청했다. 기존 디자인 토큰(`globals.css`의
`--color-*`/`--badge-*`)이 이미 와이어프레임과 같은 팔레트였어서(이전
라운드의 "짙은 숲색 + 라임 포인트 + 따뜻한 크림 배경" 컨셉), 새 테마를
만들지 않고 그 위에 와이어프레임 특유의 부품만 공통 클래스로 얹었다.

- **새 공통 CSS 부품**(`globals.css`): `.two-col`/`.stack`(본문·보조
  정보 두 칼럼, 좁은 화면은 1칼럼), `.post-row`(공유글 한 줄 — 메타·
  제목·요약 2줄 말줄임·읽음/댓글 수), `.unread-dot`/`.read-dot`,
  `.event-row`/`.event-date-box`(일정 한 줄 — 날짜 박스), `.unit-row`/
  `.unit-icon`/`.unit-grid`/`.unit-card`(활동단위 목록), `.point-card`/
  `.point-value`(열람 참여 포인트 — 큰 숫자 하나만), `.read-banner`.
- **활동단위 색 배지**(`src/lib/org-unit-tone.ts`): 와이어프레임은
  활동단위 4개를 고정된 4색으로 칠했지만, 이 앱은 운영자가 단위를
  자유롭게 늘릴 수 있어 고정 팔레트를 쓸 수 없다. 대신 `Subject.id`를
  4색 중 하나로 해시 배정한다(같은 단위는 항상 같은 색, 의미 없는 순수
  구분용) — 기존 `--badge-green/blue/yellow/gray` 변수를 그대로
  재사용한다.
- **홈**(`/`): "최근 조합 소식"·"이번 주 조합 일정"을 `.two-col`로
  나란히 두고, 오른쪽에 "활동단위"(최근 소식 날짜 포함 4개 미리보기)와
  "나의 참여"(열람 참여 포인트 카드)를 새로 추가했다. 최신 공지
  (`kind=NOTICE`, 게시됨, 조합원 공개) 1건은 맨 위 배너로 뺐다. "최근
  조합 소식" 목록의 공유글 항목에는 이 계정의 `ParticipationPoint`
  존재 여부로 읽음/새 소식을 표시한다(활동·회의·결정 항목은 읽음
  개념이 없어 표시하지 않는다).
- **공유글 목록**(`/posts`): 카드 목록(`card-list`)에서 와이어프레임의
  `post-row` 스타일로 바꿨다 — 활동단위 색 배지, 종류, 날짜, 제목,
  본문 앞부분(2줄 말줄임), 읽음/새 소식 점, 댓글 수(`archivedAt: null`
  기준 필터링된 개수).
  게시 상태 배지는 PUBLISHED일 때는 굳이 또 보여줄 게 없어 DRAFT/
  WITHDRAWN일 때만 띄운다.
- **공유글 상세**(`/posts/[id]`): 활동단위 이름을 배지로도 보여주고,
  `recordPostView`로 포인트가 실제로 기록된 경우(PUBLISHED +
  본인 글 아님) `.read-banner`로 "이 소식을 읽은 참여가
  기록되었습니다"를 보여준다 — 와이어프레임의 read-banner를 그대로
  가져온 것으로, FR-34가 조용히 기록만 하고 끝나지 않고 그 자리에서
  바로 확인되게 한다.
- **활동단위**(`/org-units`, `/org-units/[id]`): 목록은 2열 카드
  그리드(`unit-grid`/`unit-card`), 상세는 `.two-col`로 "소식"(post-row)
  과 "최근 활동"(event-row, 날짜 박스는 일(day)+월)을 나눴다.
- **내 참여**(`/my/participation`): 기존 "지금까지 읽은 공유글 N건"
  문장형 카드를 `.point-card`의 큰 숫자로 바꾸고, `ParticipationPoint`
  를 post와 조인해 "읽은 소식" 이력 목록(각 줄 "+1")을 새로 추가했다.
  subjectId 없는 계정의 조기 반환 분기에도 같은 절을 공유 변수
  (`readHistorySection`)로 넣어 FR-26 라운드에서 확립한 "공통 기능은
  subjectId 유무로 막지 않는다" 원칙을 유지했다.
  와이어프레임에 있던 "읽기 참여 기록 켜기/끄기" 토글(옵트아웃)은
  새 기능이라 이번에는 옮기지 않았다 — 시각 정리 요청 범위를 넘어서는
  결정이라 다음에 필요하면 별도로 설계한다.
- **뒤이은 색상 전면 적용**: "화면 구성만이 아니라 색깔을 포함해 전체
  스타일을 바로 전에 첨부한 html처럼 바꿔달라"는 요청으로, 처음에
  "기존 팔레트가 이미 같은 컨셉이라 그대로 썼다"고 판단한 것을 다시
  봤다 — 실제로는 사이드바·바텀 내비게이션이 **어두운 숲색 패널**
  (흰 글자)이었는데, 와이어프레임은 그 둘도 포함해 전체가 **밝은
  크림/흰색 패널**(짙은 초록 글자)이었다. 짙은 패널은 이전 라운드
  ("UI 개선")에서 이 와이어프레임과 무관하게 골랐던 선택이라, 이번
  요청이 그것까지 덮어쓴다. `:root` 토큰을 와이어프레임 실제 값으로
  맞췄다(`--color-bg:#f4f5f0`, `--color-primary:#226548` — 이전의
  짙은 초록 `#1c2e22` 대체, `--color-accent`는 라임에서 옅은 초록
  강조 배경 `#e7f1e9`로 용도 전환). `DesktopSidebar`·
  `DesktopSidebarNav`·`BottomNav`의 인라인 색(`rgba(255,255,255,*)`
  흰 글자, 라임 강조)을 모두 밝은 패널 기준(짙은 잉크 글자, 옅은
  초록 활성 배경)으로 바꿨다 — 이 세 파일 밖에서는 `--color-accent`
  를 쓰는 곳이 없어 영향 범위가 좁았다. 배지 5색 hex도 와이어프레임의
  실제 알약 색(회색연두/파랑/호박/보라)에 맞춰 조정하고
  `badge-purple`을 새로 추가했다 — `org-unit-tone.ts`의 순환도
  녹색을 빼고 이 4색만 쓰도록 바꿨다(녹색은 이제 브랜드 강조색
  하나로 고정). 마감 임박 등 기존 의미의 `.notice-banner`(호박색
  경고)는 이 앱 전역의 다른 화면에서 쓰는 별개의 관용구라 그대로
  두고, 홈의 공지 배너만 와이어프레임의 차분한 초록 배너
  (`.notice-info`, 새로 추가)로 바꿨다.
- **샘플 데이터 시드 스크립트**(`prisma/seed-social-feed.ts`,
  `npm run seed-social-feed -- <작성자 계정 이메일>`): 기존
  `seed-sample-data.ts`(활동·상담 샘플)와 같은 관례 — 가짜 계정을
  새로 만들지 않고, 이미 초대를 수락한 실제 계정 이메일을 인자로 받아
  그 계정을 작성자·활동단위 책임자로 써서 활동단위 4개(이사회·임원/
  사무국/하드웨어 분과/집중협력사업, 모두 조합원 공개)와 공유글 10건
  (소식 5 + 일정형(`kind=EVENT`) 5, 모두 게시됨·조합원 공개)을
  만든다. 단위는 이름으로, 글은 (활동단위, 제목)으로 존재를 먼저
  확인해 두 번 실행해도 안전하다. 이 세션은 이 컨테이너의 로컬 개발
  DB에만 연결돼 있어 운영(Vercel+Supabase) DB 자격 증명이 없다 —
  운영 DB에 샘플을 넣으려면 조합 쪽에서 `DATABASE_URL`을 운영 DB로
  맞추고 이 스크립트를 직접 실행해야 한다(실제 조합원이 보는 화면에
  가짜 데이터가 섞이는 일이라 자동으로 하지 않았다).

## 아직 없는 것 (의도적으로 비워둠)

- **Subject의 가시성 필터는 ORG_UNIT만 메워져 있다**: FR-29에서
  `orgUnitVisibilityWhere`를 만들며 `type=ORG_UNIT`인 Subject는 이제
  걸러진다("활동단위(`/org-units`) — FR-29" 절 참고). PERSON·
  ORGANIZATION·TEAM 타입 Subject를 직접 열람하는 일반 조합원용 화면은
  여전히 없어(`/admin/subjects`만 있고 운영 역할 전용) 급하지 않지만,
  다른 레코드에 사람 이름이 끼워져 나오는 간접 노출은 아직 남아 있다.
  `Decision` 자체는 `visibility` 필드가 아예 없어, 필요하다면 필드
  추가부터 시작해야 한다.
- **공유글 일정 진행 상태(`PostEventStatus`)를 바꾸는 화면**: 등록 시
  항상 `SCHEDULED`로 시작하고, 예정/진행 중/완료/변경·취소로 바꾸는
  화면은 아직 없다.
- **역할별 홈 화면의 나머지**: 홈 화면에 담당자·운영 역할용 요약 카드는 이제
  있다("홈 화면" 절 참고). v0.1 §4.5(사업 책임자 화면의 예산·청구·성과
  탭)·§4.2(사무국 홈의 마감·지연 청구 등)가 그리는 전체 구성은 계약·청구·
  성과 지표 같은 R2 데이터 모델이 없어 옮기지 못했다 — 지금은 이미 있는
  화면(`/review`, `/admin/invitations`, `/needs`)으로 이어주는 요약뿐이다.
- **지급 확인**: '준비 승인'의 결재 권한자를 책임자와 분리하는 위임 규정은
  이제 있다("활동 결재 위임" 절 참고). v0.1이 요구하는 "열린 청구·지급 확인"도
  이제 있다 — 계약·청구(`/contracts`)·입출금(`/transactions`) 테이블이
  R3에서 생겼다("계약·청구", "입출금·배분·대사" 절 참고).
- **첨부파일 실제 파일의 백업 이관**: S3/MinIO로 옮기는 코드 경로는 이제
  있다("첨부파일 저장소 — S3/MinIO 지원" 절 참고). 다만 지금까지 로컬 디스크에
  쌓인 기존 첨부파일들을 실제로 새 버킷에 옮겨주는 일회성 이관 스크립트는
  없다 — 조합이 실제로 버킷을 정하고 켜는 시점에, 그때 쌓인 파일 개수만큼만
  한 번 처리하면 되는 일이라 미리 만들지 않았다.
- **백그라운드 작업 큐(BullMQ/Redis)**: 앱 내 알림(FR-10, `/my/notifications`)은
  이제 있지만, 이메일 등 외부 채널로 재시도·지연 발송하는 실제 작업 큐는 없다 —
  지금은 이메일도 요청 안에서 동기로 바로 보낸다(ADR-0003). Redis를 새 필수
  의존성으로 들이는 결정이라 실제 필요(재시도 실패가 잦아진다거나, 대량
  발송이 요청을 느리게 만든다거나)가 확인되기 전에는 미룬다.
- **Docker 이미지 레지스트리 배포**: GitHub Actions CI는 이제 있다(아래 "CI
  (GitHub Actions)" 참고). 다만 이미지를 레지스트리(Docker Hub 등)에 올리고
  실제 서버 여러 대에 배포하는 절차는 없다 — 어느 레지스트리·어느 서버를 쓸지
  조합이 아직 정하지 않았고, 그 결정 없이 배포 자동화부터 만드는 것은
  ADR-0001이 경계하는 "확정되지 않은 요구사항을 먼저 만드는" 일이라 미룬다.
- **첨부파일 실제 바이트를 포함한 백업**: 내보내기·가져오기(복원) 모두 이제
  있다("데이터 백업·내보내기", "백업 가져오기(복원) 스크립트" 참고). 다만
  첨부파일은 메타데이터(파일명·크기·업로더 등)만 오가고 실제 파일 바이트는
  포함하지 않는다 — 로컬 디스크(또는 S3/MinIO)에 있는 파일 자체를 백업에
  같이 싸서 옮기는 것은 별도 작업으로 남겨둔다.
- **학습 변화 자동 집계**: 교육 운영(`Attendance`/`Evaluation`)은 이제
  있고, 지표 자동 집계(`indicator-auto-metrics.ts`)도 v1.0 §9의 초기
  지표 8개를 자동 계산한다("지표 자동 집계" 절 참고). 다만 "학습
  변화"(사전·사후 평가 점수 차이)만은 자동 집계에서 의도적으로 뺐다 —
  다른 8개와 달리 "누구의 사전 응답과 누구의 사후 응답이 짝인지"부터
  먼저 맞춰야 하는 매칭 로직이 필요해서다(동일 등록 참여자는
  `participantSubjectId`로, 익명 참여자는 `courseIdentifier`로 짝지어야
  하고, 사전·사후 중 한쪽만 응답한 사람은 빼야 하는 등 다른 7개보다
  한 단계 더 복잡하다). 지금은 개별 기록 조회까지만 되고, 집계가
  필요하면 지표·성과(`/indicators`)에 조합이 직접 계산한 값을 수동
  등록하는 흐름으로 연결한다.
- **사회적 자산 현황의 "신규/정기 참여" 구분과 역할 분산도**: 사회적
  자산 현황(`/social-assets`)은 이제 자원활동·전문역량·공동자원·
  협력관계·지식·콘텐츠·조합원 참여 여섯 영역을 모두 다룬다("사회적
  자산 현황" 절 참고). 다만 조합원 참여 자산 쪽은 기여 집중도·3개월
  미참여자 두 숫자로만 좁혔고, "신규 참여자가 정기 참여자로 옮겨가는
  속도"나 "역할이 특정인에게 쏠리는 정도"(v1.0 §6.1 "역할 분산도")는
  아직 없다 — 한 시점의 집계가 아니라 사람별 참여 이력을 시간순으로
  비교해야 해서, 다음 라운드로 남겼다.
- **FR-24 과거 자료 아카이브**: 기획서가 명시한 선행조건(핵심 전환
  완료 — 실제 Notion 이전 실행)이 충족되지 않아 손대지 않았다. 실제
  이전이 시작되면 그때 원본 출처·첨부·접근권한·연결 관계 보존 요구사항
  (FR-24 핵심 검수)에 맞춰 설계해야 한다.

## 로컬 실행

```bash
npm install
cp .env.example .env        # DATABASE_URL, APP_BASE_URL, TOTP_ENCRYPTION_KEY 등을 채운다
                             # TOTP_ENCRYPTION_KEY 생성: openssl rand -base64 32
npx prisma migrate dev
npx tsx prisma/bootstrap-admin.ts you@example.org   # 최초 관리자 초대
npm run dev                  # http://localhost:3000
```

`RESEND_API_KEY`를 비워두면 실제 발송 없이 콘솔에 로그인·초대 링크가 출력된다.

기존 조합 데이터를 새 배포로 옮기는 경우(다른 운영자로 이전)에는
`bootstrap-admin.ts` 대신, 마이그레이션만 적용한 빈 DB에
`npx tsx prisma/restore-backup.ts <백업 JSON 경로>`로 예전 백업을 복원한다 —
원래 관리자 계정이 백업에 이미 들어 있으므로 그 계정 이메일로 바로 로그인하면
된다("백업 가져오기(복원) 스크립트" 절 참고).

## 검증 이력

- `npm run build`, `npm run lint` 통과
- 로컬 PostgreSQL 16을 대상으로 `next start` 실행 후 다음을 실제로 확인:
  - 비로그인 상태로 `/` 접근 시 `/login`으로 리다이렉트
  - 초대 수락 → 계정 생성 → TOTP 강제 등록 → 복구코드 발급까지 전체 플로우
  - 재로그인(매직링크) 시 이미 등록된 TOTP는 코드 입력 화면으로 감
  - 잘못된 TOTP 코드 거부, 올바른 코드 통과
  - 매직링크 토큰 재사용 거부(1회용)
  - 복구코드로 로그인 성공 후 같은 코드 재사용 시 거부(1회용)
  - 로그아웃 후 보호된 화면 재접근 시 `/login`으로 리다이렉트
  - **계정을 정지(SUSPENDED)로 바꾸면, 만료되지 않은 기존 세션 쿠키로도 즉시 접근이
    막힘**(FR-01의 핵심 요건)
  - 서로 다른 두 계정(조합원 1명·활동 책임자 1명 — 후자는 SYSTEM_ADMIN 역할이라 TOTP도
    함께 확인)으로 다음을 실제로 확인:
    - 활동/필요 모두 선택하지 않은 임시저장 성공(BR-01), 그 상태로 제출 시도하면 거부
    - 활동 연결 후 제출 → 상태가 SUBMITTED로 바뀜
    - 작성자 본인이 자신의 기여를 확인하려 하면 거부(self_confirm), 담당 범위 밖의
      기여를 확인하려 하면 거부(forbidden)
    - 담당자가 보완을 요청하면 NEEDS_REVISION으로 바뀌고, 같은 화면에서 고쳐 재제출하면
      같은 레코드(같은 displayId)가 다시 SUBMITTED로 바뀜 — 중복 레코드 생성 없음
    - 확인된 기여에 "정정 요청"을 하면 새 레코드(revisionOfId로 연결)가 생기고, 원본은
      확인 전까지 그대로 유지됨(BR-04). 새 레코드가 확인되면 원본이 SUPERSEDED로 바뀌고
      새 레코드를 가리킴(BR-05)
    - 같은 제출 키로 요청을 3개 동시에 보내도 레코드가 1건만 생성됨(BR-06/AT-04) —
      DB 유일 제약 위반을 잡아 조용히 넘어가도록 처리해 검증함
  - 역할 기반 접근 제어: SYSTEM_ADMIN 계정은 `/admin`·`/review` 모두 접근 가능; 역할도
    없고 담당 활동·수요도 없는 일반 계정은 둘 다 `/forbidden`으로 밀려남; 그 계정을
    역할 없이 어떤 활동의 담당자로만 지정하면 `/review`는 통과하되 `/admin`은 여전히
    막힘(소유권이 다른 화면 권한까지 주지 않음); 만료된 역할 부여(`endDate`가 과거)는
    무효로 취급되고, 유효한 부여로 바꾸면 즉시 통과됨
  - 역할 관리 화면(`/admin/roles`): 관리자가 다른 계정에 전체(GLOBAL) 역할 부여 성공;
    부여한 역할을 종료하면 `endDate`가 채워지고 목록에서 사라짐; 관리자가 자신의
    마지막 관리자 역할을 스스로 종료하려 하면 차단되고 역할은 그대로 유지됨; 역할이
    없는 일반 계정은 이 화면과 grant/revoke API 양쪽 모두에서 `/forbidden`으로
    밀려남(직접 API를 호출해도 막힘)
  - 역할 관리 화면의 활동·기구 선택형 범위: "활동" 필드는 실제 활동 목록이 드롭다운에
    그대로 뜨는 것을 확인; "기구" 필드는 `Subject`(type=ORG_UNIT)가 하나도 없을 때는
    텍스트 입력으로, 하나라도 만든 뒤에는 드롭다운으로 자동 전환됨을 확인; 활동과
    기구를 동시에 선택해 제출하면 `scope_ambiguous`로 거부; 존재하지 않는 활동
    ID·기구 ID(타입이 ORG_UNIT이 아닌 Subject 포함)로 시도하면 `invalid_scope`로
    거부; 활동으로 범위를 좁힌 부여와 기구로 범위를 좁힌 부여 모두 성공한 뒤, 계정별
    역할 목록에 raw ID가 아니라 "특정 활동: ACT-0001 · 신규 테스트 활동", "특정 기구:
    SUB-ORGTEST-1 · 테스트 분과위원회"처럼 사람이 읽는 이름으로 표시됨을 확인
  - 초대 관리 화면(`/admin/invitations`): 역할을 지정한 초대 발급 성공, 콘솔에 초대
    링크 출력(dev 이메일 폴백) 확인; 같은 이메일로 중복 초대 시도 거부(already_invited),
    이미 가입된 이메일 초대 시도 거부(already_registered), 형식이 틀린 이메일 거부;
    재발송하면 새 토큰이 발급되고 옛 토큰은 즉시 무효화됨(실제로 옛 토큰 접속이
    거부되는 것을 확인); 초대를 수락하면 지정한 역할이 실제로 부여됨(TOTP 비대상
    역할은 TOTP 없이 바로 홈 진입); 취소한 초대는 상태가 REVOKED로 바뀌고 그 토큰으로
    접속 시 거부됨; SECRETARIAT/SYSTEM_ADMIN이 아닌 역할(DOMAIN_OPERATOR로 테스트)은
    이 화면과 초대 발급 API 양쪽 모두에서 차단됨
  - 참여 신청·배치 흐름(`/activities/[id]`, `/my/participation`): 신청(PROPOSED) 생성
    성공; 같은 활동에 열려 있는 신청·배정이 있으면 중복 신청 거부; 활동 책임자가
    아닌 계정의 수락·거절 시도는 차단; 책임자가 수락하면 ACCEPTED로 바뀌고
    startDate가 채워짐; 책임자가 거절하면 CANCELLED로 바뀌고, 거절된 뒤에는 같은
    사람이 같은 활동에 다시 신청할 수 있음(재확인함); 본인이 아직 PROPOSED인 신청을
    스스로 철회하면 CANCELLED로 바뀜; 다른 사람의 신청을 철회하려는 시도와 이미
    ACCEPTED인 신청을 본인이 철회하려는 시도는 모두 차단됨(수락 후에는 책임자만
    종료 가능); 책임자가 종료 처리하면 ENDED로 바뀌고 endDate가 채워짐
  - 배정 IN_PROGRESS 전환(`/api/activity-assignments/[id]/start`): 아직 PROPOSED인
    신청에 대해 시도하면 상태가 안 바뀌고 조용히 무시됨(no-op); 수락(ACCEPTED)한
    뒤 배정 당사자가 아닌 계정(활동 책임자 포함)이 시도하면 `forbidden`으로 차단;
    배정 당사자가 시도하면 정확히 IN_PROGRESS로 바뀌고, `/my/participation`의
    "진행 시작" 버튼이 사라짐과 활동 상세 화면의 책임자용 참여 중 목록에 "진행
    중"으로 표시됨을 확인; 이미 IN_PROGRESS인 배정에 다시 시도해도 안전하게
    무시됨(no-op)을 확인
  - 활동 등록 화면(`/activities/new`): 활동 운영 역할이 없는 일반 계정은 화면 접근 자체가
    `/forbidden`으로 막힘; SYSTEM_ADMIN 계정은 접근 가능하고 목록 화면에도 등록 링크가
    보임(일반 계정에는 링크 자체가 없음을 확인); 미션을 하나도 선택하지 않으면
    `error=invalid`로 거부; 종료 예정일을 시작 예정일보다 이르게 넣으면
    `error=invalid_dates`로 거부; 두 미션을 선택해 등록하면 `ACT-0001` 표시번호가
    채번되고 상태가 항상 `PLANNING`으로 시작하며 작성자가 `createdBy`에 기록됨; 새로
    만든 활동의 상세 화면에 한글 라벨(기획/소비자의 성장/공유 자원 확대 등)이 정상
    출력됨; 그렇게 만든 활동에 다른 계정이 실제로 참여 신청(PROPOSED)까지 성공해,
    활동 등록이 기존 참여 신청·배치 기능과 끊김 없이 이어짐을 확인
  - 활동 상태 전이(`/api/activities/[activityId]/transition`): 책임자가 아닌 계정의
    전이 시도는 `forbidden`으로 차단; 현재 상태에서 허용되지 않은 동작(예: 기획 상태에서
    `approve`)은 `invalid_transition`으로 거부; 시작·종료 예정일이 없는 활동은
    승인 요청 시 `missing_planned_dates`로 거부; 반려·보류·취소·종료를 사유 없이
    시도하면 `reason_required`로 거부; 기획→승인대기→반려(사유 입력)→기획, 다시
    승인대기→승인→준비→진행 시작(actualStartDate 자동 채워짐 확인)까지 정상 전이;
    진행 중 보류(사유+재검토일 입력)→재개 시 정확히 보류 직전 상태(`IN_PROGRESS`)로
    복귀함을 `AuditLog`에서 확인; 수행완료 처리→종료(평가 사유 입력) 시
    `closeEvaluationNote`·`closedAt`·`actualEndDate`가 모두 채워지고, 종료 후에는
    상태 관리 UI 자체가 사라지며 어떤 전이도 `invalid_transition`으로 거부됨; 별도
    활동으로 취소(사유 입력)까지 확인, 취소 후에도 추가 전이가 모두 거부됨; 모든
    전이가 `AuditLog`(entityType `"Activity"`, action `STATUS_CHANGE`)에
    beforeData/afterData/reason으로 정확히 남는 것을 직접 조회해 확인
  - 활동 수정 화면(`/activities/[activityId]/edit`): 책임자가 아닌 계정은 수정 화면
    접근·직접 API 호출 모두 `forbidden`으로 차단; 미션 미선택은 `error=invalid`,
    종료일<시작일은 `error=invalid_dates`로 거부; 활동명·유형·목적·미션·공개범위·
    예정기간을 한 번에 바꾼 뒤 DB에서 실제로 반영됨과 `AuditLog`(action `UPDATE`)에
    변경 전·후 값이 정확히 남는 것을 확인; 수정 화면에서 책임자를 다른 계정으로
    바꾸면 그 즉시 이전 책임자는 수정·상태 전이 양쪽에서 `forbidden`으로 막히고
    새 책임자만 성공함을 확인; 활동을 실제로 종료(CLOSED)까지 전이시킨 뒤에는
    수정 화면 접근이 `error=locked`로 막히고, 직접 API를 호출해도 같은 이유로
    거부되며, 활동 상세 화면의 "활동 정보 수정" 링크 자체가 사라짐을 확인
  - 내 정보 화면(`/my/profile`): 이름을 비워서 제출하면 `error=invalid`로 거부;
    이름·지역·전문영역(쉼표 목록, 중복 제거)·연락처·수신 동의를 한 번에 저장한 뒤
    DB에 정확히 반영됨을 확인; 이름을 바꾸면 옛 이름이 `previousNames`에 자동으로
    쌓이고 화면에도 "이전 이름: ..."으로 표시됨을 확인; 저장 즉시 `confirmedAt`이
    채워지고, 저장 전 `NEEDS_CONFIRMATION`이던 활동 상태가 저장 후 `ACTIVE`로
    자동 전환됨을 확인; 연락처를 빈 값으로 다시 저장하면 `contactInfo`가 `null`로
    지워지고, 수신 동의 체크박스를 해제하고 저장하면 `promotionalOptIn: false`로
    명시적으로 저장됨(필드 자체가 사라지지 않음)을 확인; 모든 변경이
    `AuditLog`(entityType `"Subject"`, action `UPDATE`)에 변경 전·후 값으로 남는
    것을 직접 조회해 확인
  - 우리 조합 = 상담·수요 화면(`/needs`): 활동 운영 역할이 없는 계정은 `/needs/new`
    접근이 `/forbidden`으로 막히고 목록에도 접수 링크가 안 보임(역할이 있으면 둘 다
    보임)을 확인; 필수 필드 누락 시 `error=invalid`로 접수 거부; 담당자가 아닌 계정의
    상태 전이 시도는 `forbidden`으로 차단; 접수(RECEIVED) 상태에서 다음 행동일 없이
    확인 시작을 시도하면 `missing_next_action_date`로 거부, 채우면 확인중(REVIEWING)
    으로 전이; 확인중에서 대상·다음 행동 없이 제안 전환을 시도하면
    `missing_proposal_fields`로 거부(존재하지 않는 대상 ID는 `invalid_beneficiary`로
    별도 거부), 채우면 제안중(PROPOSING)으로 전이하고 한 번 채워진 값은 이후
    보류→재개로 되돌아와 다시 거쳐도 재입력을 요구하지 않음을 확인; 제안중에서
    활동을 선택해 사업화(convert)하면 `NeedActivityLink`(PRIMARY)가 생성되고 상태가
    사업화(CONVERTED)로 바뀌며, 사업화 이후에는 상태 관리 UI 자체가 사라지고 어떤
    전이도 거부됨을 확인; 제안중에서 사유·재검토일을 채워 보류(ON_HOLD)한 뒤
    재개(resume)하면 다이어그램대로 정확히 확인중(REVIEWING)으로 돌아옴을 확인;
    확인중·제안중·보류 각 상태에서 종결유형·사유 없이 종결을 시도하면 `reason_required`
    로 거부, 채우면 종결(CLOSED)로 바뀌고 `closeType`·`closeReason`이 채워짐을 확인;
    사유가 필요한 전이(보류·종결)와 상태 전이 전체가 `AuditLog`(entityType `"Need"`,
    action `STATUS_CHANGE`)에 beforeData/afterData/reason으로 정확히 남는 것을
    직접 조회해 확인
  - 기여 증빙 첨부파일: 새로 작성 화면(`id` 없음)에는 첨부 UI가 없고, 먼저
    임시저장한 뒤 "이어 작성"으로 들어가야 나타남을 확인; 허용되지 않는 파일
    형식(.exe)은 `attachment_type`으로, 10MB를 넘는 파일은 `attachment_too_large`로
    거부; 정상 이미지 파일을 첨부하면 `Attachment` 레코드가 생기고 파일이 로컬
    디스크에 저장되며, 자가신고(SELF_REPORTED)였던 `evidenceLevel`이 증빙
    첨부됨(DOCUMENTED)으로 자동 승격됨을 확인; 업로더가 아닌 계정의 다운로드·삭제
    시도는 각각 `/forbidden`·`error=forbidden`으로 차단; 업로더 본인의 다운로드는
    원본과 바이트 단위로 동일한 파일을 받음을 확인; 기여를 그 활동의 책임자에게
    제출한 뒤에는 그 책임자도(=`/review`에서 볼 수 있는 사람) 같은 첨부를 내려받을
    수 있고 `/review` 화면에도 증빙 링크가 표시됨을 확인; 제출(SUBMITTED)된 뒤에는
    첨부 추가·삭제 API를 직접 호출해도 `error=locked`로 거부됨을 확인; 마지막 남은
    첨부를 삭제하면 `evidenceLevel`이 다시 SELF_REPORTED로 되돌아가고, 삭제된
    첨부는 DB에서 `deletedAt`만 채워질 뿐 실제 파일은 디스크에 남으며 다운로드는
    `/forbidden`으로 막힘을 확인
  - 기구 관리 화면(`/admin/org-units`): SECRETARIAT/SYSTEM_ADMIN이 아닌 계정(DOMAIN_
    OPERATOR로 테스트)은 화면 접근이 `/forbidden`으로 막힘; 이름 없이 제출하면
    `error=invalid`, 존재하지 않는 책임 담당자 계정 ID는 `error=invalid_responsible`로
    거부; 이름·지역·중복된 전문영역 태그·책임 담당자·공개범위를 채워 등록하면
    `SUB-0005` 표시번호가 채번되고 태그 중복이 제거된 채 저장됨을 확인; 등록 직후
    역할 관리 화면(`/admin/roles`)의 "기구" 드롭다운에 곧바로 나타나 선택 가능함을
    확인(그 전까지 텍스트 입력이던 필드가 자동으로 선택형으로 바뀜)
  - 기구 정보 수정·보관·복원(`/admin/org-units/[id]/edit`, `.../archive`,
    `.../restore`): 역할 없는 계정은 수정 화면 접근·수정/보관/복원 API 호출 모두
    `/forbidden`으로 차단; 이름 없이 제출하면 `error=invalid`, 존재하지 않는 책임
    담당자 ID는 `error=invalid_responsible`로 거부; 이름·지역·전문영역·공개범위를
    한 번에 바꾼 뒤 DB 반영과 이름 변경 시 `previousNames`에 옛 이름이 쌓임을
    확인; 잘못된 열거형 값(존재하지 않는 `visibility`)은 조용히 기본값(TEAM)으로
    대체됨을 확인; 보관하면 그 기구가 목록의 "등록된 기구"에서 "보관된 기구"로
    옮겨가고 역할 관리 화면의 "기구" 드롭다운에서 즉시 사라짐을 확인; 복원하면
    반대로 두 곳 모두에 즉시 다시 나타남을 확인; 이미 활성인 기구를 다시
    복원하거나 존재하지 않는 ID로 보관을 시도해도 오류 없이 안전하게 무시됨을
    확인; 수정 2건·보관 1건·복원 1건 모두 `AuditLog`(entityType `"Subject"`,
    action `UPDATE`/`ARCHIVE`)에 정확한 전·후 값으로 남고 `/admin/audit-log`에서
    필터링해 확인됨
  - 상태 이력 조회 화면(`/admin/audit-log`): SECRETARIAT/SYSTEM_ADMIN이 아닌 계정은
    `/forbidden`으로 차단; 활동을 승인 요청→반려(사유 입력)까지 실제로 전이시킨 뒤
    이 화면에서 `상태 변경`·`수정` 각 로그가 시각·행위자(이메일)·"status:
    PENDING_APPROVAL → PLANNING" 형태의 변경분·사유와 함께 정확히 표시됨을 확인;
    entityType 드롭다운이 실제 `AuditLog`에 쓰인 값(Activity 등)만 보여주고, 그
    값으로 필터링하면 해당 종류만, 존재하지 않는 종류(Need)로 필터링하면 "이력이
    없습니다"가 뜸을 확인; entityId로 필터링하면 그 활동의 로그만 정확히 좁혀짐을
    확인; Activity 로그의 대상 ID가 실제 활동 상세 화면으로 가는 링크로 렌더링됨을
    확인
  - 화면 디자인 시스템(1차 개선): `npm run build`·`npx eslint .` 통과 확인에 더해,
    로컬 서버(`next start`)를 실제로 띄우고 Playwright로 모바일 뷰포트
    (390×844) 스크린샷을 찍어 육안으로 확인했다 — 로그인, 내 홈(자리표시자),
    활동 목록(상태 배지 색 3종: 기획=회색, 진행=초록), 우리 조합 목록(확인중=
    파랑 배지), 활동 상세(상태 배지 + 카드 + 참여 신청 폼), 기록하기 폼(카드로
    감싼 입력·버튼, 증빙 첨부 안내), 내 정보(저장은 주 버튼, 로그아웃은 아웃라인
    버튼으로 구분), 관리자 허브(카드형 도구 목록). 이번에 직접 카드·배지로
    고치지 않은 `/admin/roles`도 스크린샷으로 확인해, 배경·폰트·버튼·인풋 모양이
    전역 스타일만으로 자동으로 새 디자인을 따르는 것을 확인했다.
  - 내 홈 화면(`/`): 활동 책임자 1명·참여자 1명 계정으로 활동을 만들고 참여 신청을
    수락시킨 뒤 홈 화면에서 "참여 중인 활동 (1)"에 활동명·표시번호·상태 배지·역할이
    정확히 표시되고 "이 활동으로 기록하기" 링크가 그 활동을 가리킴을 확인; 그
    활동에 대해 작성한 기여 하나를 담당자가 보완 요청(사유 입력)하면 "보완 요청
    (1)"에 표시번호·활동명·사유(빨간 글자)·재제출 링크가 뜸을 확인; 다른 기여
    하나를 담당자가 확인(CONFIRMED)하면 "최근 확인 결과"에 표시번호·확인일·활동명·
    내용이 뜸을 확인; 참여 중인 활동·보완 요청 각각이 0건일 때는 안내 문구와
    대체 링크("참여할 일 둘러보기")가 대신 표시됨을 확인
  - 상담·수요 수정 화면(`/needs/[needId]/edit`): 담당자가 아닌 계정의 화면 접근과
    직접 API 호출 모두 `error=forbidden`으로 차단; 필수 필드(내용) 누락은
    `error=invalid`, 예산 상한이 하한보다 작으면 `error=invalid_budget`으로 거부;
    제목·내용·접수 경로·접수일·담당자·긴급도·예산 상하한·공개범위를 한 번에 바꾼 뒤
    DB에 정확히 반영됨과 `AuditLog`(entityType `"Need"`, action `UPDATE`)에 변경
    전·후 값이 정확히 남는 것을 직접 조회해 확인; 상담·수요를 실제로 종결(CLOSED)까지
    전이시킨 뒤에는 수정 화면 접근이 `error=locked`로 막히고 상세 화면의 "상담·수요
    정보 수정" 링크 자체가 사라짐을 확인
  - 활동 상위 구조·예산(등록·수정 화면, 상세 화면): 상위 활동을 지정해 활동을
    등록하면 상세 화면에 "상위 활동" 링크가, 그 상위 활동의 상세 화면에는 "하위
    활동" 목록에 방금 만든 활동이 뜸을 확인; 존재하지 않는 상위 활동 ID는
    `error=invalid_parent`, 음수 예산은 `error=invalid_budget`으로 거부; 정상 등록한
    예산이 상세 화면에 "1,500,000원"처럼 천 단위 구분 기호와 함께 표시됨을 확인;
    수정 화면에서 그 상위 활동 자신을 새로 만든 자식의 하위 활동으로(순환) 지정하려
    하면, 자식의 상위 활동 드롭다운에는 그 상위 활동이 애초에 후보로 나타나지
    않음을 확인했고, 직접 API로 그 상위 활동의 부모를 자기 자식으로 지정하거나
    자기 자신으로 지정하는 시도 모두 `error=invalid_parent_cycle`로 거부됨을 확인;
    예산을 다른 값으로 수정하면 `AuditLog`(entityType `"Activity"`, action
    `UPDATE`)에 전·후 값이 정확히 남는 것을 확인
  - 역할 부여 이력 조회(`/admin/roles`): 역할 없는 계정은 화면 접근이 `/forbidden`으로
    차단; 종료일이 지난 역할 부여(직접 종료일을 과거로 지정해 부여한 것, 그리고
    이전에 "종료" 버튼으로 끝낸 부여 모두)가 "지난 역할 부여 이력" 목록에
    `endDate` 내림차순으로 나타나고, 계정 이메일·연결된 주체 이름·역할·범위
    (예: "특정 활동: ACT-0001 · ...")·시작~종료일이 정확히 표시됨을 확인; 아직
    끝나지 않은(현재 유효한) 부여는 이 목록에 나타나지 않고 위 "계정별 현재 역할"
    목록에만 남아 있음을 확인
  - 활동·상담·수요 첨부파일(`/api/activities/[activityId]/attachments`,
    `/api/needs/[needId]/attachments`, 공용 `/api/attachments/[id]/{download,delete}`):
    활동은 책임자가 아닌 계정, 상담·수요는 담당자가 아닌 계정의 업로드 시도가
    각각 `error=forbidden`으로 차단됨을 확인; 허용되지 않는 형식(.exe)은
    `error=attachment_type`으로 거부; 정상 업로드 후 담당자의 상세 화면에 파일명·
    다운로드 링크·삭제 버튼이 나타나고, 담당자가 아닌 계정에게는 "첨부파일" 구획
    자체가 렌더링되지 않음을 확인; 담당자가 아닌 계정의 다운로드·삭제 시도는
    `/forbidden`으로 차단, 담당자 본인의 다운로드는 업로드한 파일과 바이트 단위로
    동일함을 확인; 활동을 실제로 종료(CLOSED)까지, 상담·수요를 종결(CLOSED)까지
    전이시킨 뒤에는 업로드 시도가 `error=locked`로 막히고 화면에서 첨부·삭제
    버튼이 사라지지만, 잠기기 전에 올려둔 파일은 목록에 그대로 남아 계속
    다운로드됨을 확인; 다운로드·삭제 라우트를 세 entityType 공용으로 바꾼 뒤에도
    기존 기여 증빙 흐름(업로드 시 SELF_REPORTED→DOCUMENTED 자동 승격, 마지막 첨부
    삭제 시 되돌림, 바이트 단위 동일성)이 그대로 동작함을 다시 확인해 회귀가
    없음을 검증
  - 분류 관리 화면(`/admin/classifications`)과 지역·전문영역 선택형 전환(`/my/
    profile`, `/admin/org-units` 등록·수정): 역할 없는 계정은 분류 관리 화면
    접근이 `/forbidden`으로 차단; 코드·라벨 누락은 `error=invalid`, 존재하지
    않는 도메인은 `error=invalid_domain`으로 거부; 대소문자·공백만 다른 코드
    (" Seoul "과 "seoul")를 연달아 등록하면 정규화(`SEOUL`) 후 유일 제약에
    걸려 `error=duplicate`로 거부됨을 확인; 등록한 분류가 내 정보·기구 등록
    화면의 선택지에 즉시 나타남을 확인; 분류를 사용 중지하면 그 즉시 두 화면의
    선택지에서 빠지고, 다시 사용으로 켜면 즉시 돌아옴을 확인(레코드 자체는
    지워지지 않음); 기구 등록 시 분류표에 없는 지역·전문영역 값은
    `error=invalid_region`/`error=invalid_expertise_tag`로 거부됨을 확인(등록은
    레거시 예외가 없다); 이미 레거시 자유 텍스트 값을 가진 기구를 수정 화면에서
    열면 그 값이 "(목록에 없음)"으로 표시된 채 선택지에 남아 있고, 그 값을
    그대로 다시 제출하면 성공하며, 완전히 새로운(분류표에도 레거시 값에도 없는)
    값을 제출하면 거부되고, 체크박스에서 레거시 태그를 빼고 저장하면 실제로
    빠짐을 확인; `/my/profile`에서도 같은 세 가지(레거시 유지·새 값 거부·정상
    선택 저장)를 동일하게 확인했고, 저장 성공 시 `AuditLog`(entityType
    `"Subject"`, action `UPDATE`)에 전·후 값이 정확히 남는 것을 확인
  - 기구 병합 화면(`/admin/org-units/merge`): 역할 없는 계정은 화면 접근·API
    호출 모두 차단됨을 확인; 같은 기구를 두 필드에 고르면 `error=same_subject`로
    거부; 없앨 기구(source)에 상담·수요(제기·대상 각 1건)·주최한 활동·참여
    배정·기여·권한 범위(역할 부여)까지 여섯 종류 참조를 모두 만들어 둔 뒤
    미리보기 화면에서 정확히 "1건"씩 표시됨을 확인; "병합 확정" 후 여섯 참조가
    전부 실제로 남길 기구(target)를 가리키도록 바뀌고 source에는 하나도 남지
    않음을 직접 조회해 확인; source가 그 직후 `archivedAt`이 채워져 보관 처리되고
    병합 화면의 선택지에서도 사라짐을 확인; 이미 보관된 기구를 다시 source로
    지정하면 `error=archived`, 존재하지 않는 ID는 `error=not_found`로 거부;
    source·target 양쪽 모두에 로그인 계정이 연결된 경우 `error=account_conflict`로
    거부되고, source에만 계정이 연결된 경우에는 병합 성공과 함께 그 계정의
    `subjectId`가 target으로 옮겨감을 확인; 병합 후 source의 `AuditLog`(action
    `ARCHIVE`)에 `afterData.mergedIntoSubjectId`와 `reason`으로 어디로
    합쳐졌는지 남는 것을 확인
  - 사람 미리 등록(`/admin/subjects/new`)과 초대 시 주체 미리 연결(`/admin/
    invitations`): 역할 없는 계정은 등록 화면 접근이 `/forbidden`으로 차단;
    이름 누락은 `error=invalid`, 분류표에 없는 지역은 `error=invalid_region`으로
    거부; 정상 등록하면 `SUB-0010` 표시번호로 상태 `NEEDS_CONFIRMATION`인 사람
    주체가 만들어지고, 초대 관리 화면으로 그 사람이 이미 선택된 채(`?prelinked=`)
    이동함을 확인; 그 사람을 "미리 연결할 사람"으로 골라 초대를 보내고 실제로
    수락하면, accept-invitation이 새 주체를 만들지 않고 그 계정의 `subjectId`가
    미리 등록해 둔 주체를 정확히 가리키며 이름도 이메일에서 자동 생성되지 않고
    미리 등록한 이름 그대로 유지됨을 확인; 같은 사람을 두 번째 대기 중인 초대에
    또 연결하려 하면 화면 선택지에서부터 빠지고 API도 `error=subject_already_
    invited`로 거부함을 확인; 존재하지 않는 사람 ID·이미 계정이 연결된 사람
    ID는 `error=invalid_subject`로 거부; 화면의 검증을 우회해(직접 DB로 같은
    주체를 가리키는 PENDING 초대 두 건을 만들어) 경쟁 상황을 재현한 결과, 첫
    번째 수락은 성공하고 두 번째 수락은 `Account.subjectId` 유일 제약에 걸려
    `/login?error=prelink_conflict`로 안전하게 되돌아가며 계정이 생기지도, 두
    번째 초대 상태가 깨지지도 않음을 확인(트랜잭션 롤백 검증)
  - 활동 정정 이력(`/activities/[id]/revise`): 책임자가 아닌 계정은 화면 접근·
    API 호출 모두 `error=forbidden`으로 차단; 진행 중(PLANNING)인 활동에 시도하면
    `error=not_locked`으로 거부(정정은 종료·취소된 활동 전용); 하위 활동 1건·
    참여 배정 1건·기여 1건·연결된 상담·수요(사업화) 1건·첨부파일 1건·권한 범위
    (역할 부여) 1건까지 원본을 가리키는 참조 여섯 종류를 모두 만들어 둔 뒤 실제로
    종료(CLOSED)시키고 정정을 실행한 결과, 여섯 참조가 전부 새 활동으로 옮겨가고
    원본에는 하나도 남지 않음을 직접 조회해 확인; 새 활동이 원본의 상태·
    실제시작일·종료일을 그대로 승계하면서 정정한 제목·목적·예산은 새 값으로
    반영됨을 확인; 필수 필드 누락·종료일<시작일·음수 예산은 각각 기존 수정
    화면과 같은 오류 코드로 거부; 원본의 자기 자신이나 하위 활동(방금 옮겨온
    것 포함)을 새 활동의 상위 활동으로 지정하려는 시도는 `error=invalid_parent_
    cycle`로 거부; 정정 후 원본 상세 화면에는 "정정되었습니다" 배너와 최신 버전
    링크가, 새 활동 상세 화면에는 "정정본입니다" 배너와 원본 링크가 뜨고,
    원본에서는 참여 신청·기여 작성·첨부 추가 UI가 모두 사라짐을 확인; 활동
    목록·상위 활동 선택지·역할 관리의 활동 범위 선택지·필요 사업화 선택지
    네 곳 모두에서 원본이 사라지고 새 활동만 남음을 확인; 이미 정정된 원본에
    다시 정정을 시도하면(화면 진입·API 직접 호출 모두) `error=already_revised`와
    함께 최신 버전으로 리다이렉트됨을 확인; 원본의 `AuditLog`(action `UPDATE`,
    reason에 새 활동 표시번호 포함)와 새 활동의 `AuditLog`(action `CREATE`,
    reason에 원본 표시번호 포함)가 각각 정확히 남는 것을 확인
  - 내 담당 이력(`/my/audit-log`): 역할 없이 로그인만 한 계정도 화면 접근이
    가능하지만, 아무 것도 담당하지 않으면 "조건에 맞는 이력이 없습니다"만
    보임을 확인; 어떤 계정이 책임자인 활동을 수정하고 담당자인 상담·수요를
    상태 전이시킨 뒤 그 계정으로 조회하면 두 로그(활동 `UPDATE`의 변경분,
    상담·수요 `STATUS_CHANGE`)가 모두 정확히 표시됨을 확인; 그 활동·상담을
    전혀 담당하지 않는 다른 계정으로 조회하면 같은 로그가 전혀 보이지 않고
    빈 상태만 뜸을 확인(직접 `entityId`를 URL에 넣어도 결과 없음); `entityType`·
    `entityId` 필터가 관리자 화면과 동일하게 동작함을 확인; 활동·상담 상세
    화면의 "이 활동/상담·수요 변경 이력 →" 링크가 해당 `entityId`로 이미
    좁혀진 채 이 화면으로 연결됨을 확인; 로그 렌더링을 `AuditLogEntries`
    컴포넌트로 공유 리팩터링한 뒤에도 `/admin/audit-log`가 SYSTEM_ADMIN 계정
    에게는 그대로 보이고 역할 없는 계정에게는 여전히 `/forbidden`으로 막히는
    것을 재확인해 회귀가 없음을 검증
  - 알림(`/my/notifications`): 참여 신청 수락·거절·종료, 기여 보완 요청·확인,
    상담·수요 접수 시 다른 사람을 담당자로 지정 — 다섯 가지 이벤트를 실제로
    일으킨 뒤 받는 사람 계정으로 조회하면 각각 정확한 제목·타입(`ASSIGNMENT_
    CHANGED`·`REVISION_REQUESTED`·`CONTRIBUTION_CONFIRMED`·`NEED_ASSIGNED`)의
    알림 6건(참여 3건+기여 2건+배정 1건)이 모두 `status=SENT`로 만들어짐을
    확인; 홈 화면 배너("새 알림이 N건 있습니다")와 알림 목록 화면의 "모두
    읽음으로 표시 (N)" 버튼에 정확한 안 읽은 개수가 표시됨을 확인; 낱개 읽음
    처리 시 그 알림만 `status=READ`로 바뀌고 개수가 정확히 줄어듦을 확인;
    받는 사람이 아닌 다른 계정이 그 알림의 읽음 처리 API를 직접 호출해도
    조용히 무시되고(`status`가 안 바뀜) 소유권 없는 알림은 건드릴 수 없음을
    확인; "모두 읽음" 처리 후 홈 화면 배너가 사라짐을 확인; 알림 목록의
    관련 항목 링크가 활동·상담·기여 각각 실제 상세/이어 작성 화면으로 정확히
    연결됨을 확인; 담당자를 자기 자신으로 지정한 상담·수요 접수는 알림이
    생기지 않음을 확인(자기 자신에게 알릴 필요가 없다는 조건)
  - Docker Compose 배포 설정: `output: "standalone"` 추가 후 `npx next build`가
    성공하고 `.next/standalone/server.js`·`.next/static`이 `runner` 스테이지가
    기대하는 경로 그대로 생성됨을 확인(standalone `node_modules` 142MB, 전체
    814MB 대비 대폭 축소); `docker compose config`로 `docker-compose.yml`
    문법과 `.env` 값 치환(테스트용 실제 `TOTP_ENCRYPTION_KEY` 포함)이 정확함을
    확인; `npx eslint .` 통과 확인. 이 샌드박스의 네트워크 정책이 Docker Hub
    이미지 레이어 저장소로의 접근을 막고 있어(`docker pull node:22-slim`이
    `403 Forbidden`) `docker compose up --build`로 컨테이너가 실제로 뜨는 것
    자체는 이 세션에서 확인하지 못했다 — 위 "Docker Compose 배포 설정" 절의
    "정직하게 남겨둔 것" 참고
  - 데이터 백업·내보내기: 역할 없는 계정과 DOMAIN_OPERATOR만 있는 계정 모두
    `/admin/backup` 화면 접근과 `POST /api/admin/backup/export` 직접 호출이
    `/forbidden`으로 차단됨을 확인; SECRETARIAT 계정으로 전체 내보내기를
    실행하면 실제 DB의 테이블별 건수와 정확히 일치하는 JSON이 `Content-
    Disposition: attachment` 헤더와 함께 내려오고, `Account` 배열에
    `totpSecretCiphertext`가, `Invitation` 배열에 `tokenHash`가 전혀 없음을
    (TOTP가 실제로 활성화된 계정 포함) 직접 확인; 내보내기 직후
    `AuditLog`(entityType `"Backup"`, action `EXPORT`, afterData에 테이블별
    건수)가 남고 `/admin/backup` 화면의 "내보내기 이력"에 시각·행위자·총
    건수로 곧바로 나타남을 확인; `/admin/audit-log`의 종류 드롭다운에도
    `Backup`이 새로 나타남을 확인. 본인 데이터 내보내기는 로그인만 되어
    있으면 역할 없이도 호출 가능함을 확인했고, 받은 JSON에 본인 계정·사람
    정보·본인 기여만 담기고 다른 계정 데이터가 섞이지 않음을 확인; 계정에
    연결된 사람(Subject)이 없는 경우(`subjectId: null`)에도 오류 없이
    `subject: null`과 빈 배열들로 정상 응답함을 확인; 두 경우 모두
    `AuditLog`(entityType `"Account"`, entityId=본인 계정 ID, action
    `EXPORT`)가 정확히 남는 것을 확인; 비로그인 상태로 두 화면·두 API 모두
    호출하면 `/login`으로 리다이렉트됨을 확인
  - 정정 계보 전체 보기(`/activities/[activityId]/lineage`): 원본→1차 정정→
    2차 정정까지 두 단계 정정 체인을 실제로 만든 뒤, 세 버전 중 어느 id로
    들어가도 같은 3개짜리 계보가 원본→1차→2차(최신) 순서로 정확히 표시됨을
    확인; 지금 보고 있는 버전에는 "지금 보는 버전" 표시가 붙고 그 항목만
    링크가 아닌 일반 텍스트로 렌더링됨(자기 자신 링크 없음)을 확인; 활동
    상세 화면에서 세 버전 모두 "정정 계보 전체 보기" 링크가 각자의 id로
    정확히 연결됨을 확인; 정정 이력이 전혀 없는 일반 활동은 상세 화면에
    그 링크 자체가 나타나지 않지만, `/lineage` 경로에 직접 접근하면 자기
    자신 1개짜리 계보로 정상 표시됨(오류 아님)을 확인; 존재하지 않는
    활동 ID로 접근하면 404, 비로그인 상태로 접근하면 `/login`으로
    리다이렉트됨을 확인
  - 로그인 요청·2단계 인증 속도 제한: 같은 이메일로 로그인 링크를 5회 연속
    요청하면 처음 5번은 정상 처리되고 6번째부터 `/login?error=rate_limited`로
    막힘을 확인; 동시에 다른 이메일로 요청하면 전혀 영향받지 않고 정상
    처리됨을 확인(이메일별로 독립된 제한); SYSTEM_ADMIN 계정(TOTP 활성)의
    2단계 인증 코드를 10회 연속 틀리면 그때까지는 매번 "코드가 올바르지
    않습니다"로 정상 실패하다가, 11번째 시도부터는 `rate_limited`로 막히고
    이후에는 **실제로 올바른 코드를 넣어도** 통과되지 않음을 실제 TOTP
    비밀키로 생성한 정확한 코드로 확인(제한이 진짜로 계정을 잠근다는 뜻);
    `RateLimitAttempt` 표에 허용된 시도 수만큼만 행이 쌓이고(차단된 시도는
    행을 남기지 않음) 다음 확인 때 창 밖으로 나간 오래된 행이 실제로
    지워짐을 직접 확인(표가 무한정 커지지 않음)
  - 사람 목록·병합(`/admin/subjects`, `/admin/subjects/merge`): 역할 없는
    계정은 목록·병합 화면 접근과 `POST /api/admin/subjects/merge` 직접 호출
    모두 `/forbidden`으로 차단됨을 확인; 같은 이름("김철수")으로 중복 등록한
    두 사람을 목록 검색으로 실제로 찾아낸 뒤 병합하면 참조가 없는 쪽이
    보관 처리됨을 확인; 계정이 있는 사람(A)을 계정 없는 사람(B)에 병합하면
    미리보기에 두 사람의 계정 상태(이메일/"없음")가 정확히 표시되고, 확정
    후 `Account.subjectId`가 실제로 B로 옮겨가며 A는 더 이상 어떤 계정과도
    연결되지 않음을 확인; 이름이 다른 두 사람을 합치면 target의
    `previousNames`에 source 이름이 추가되고, 이름이 완전히 같으면 아무것도
    추가되지 않음을 확인; 상담·수요의 `raisedBySubjectId`·`beneficiarySubjectId`가
    실제로 target으로 옮겨감을 확인; 둘 다 로그인 계정이 있는 두 사람을
    합치려 하면 `error=account_conflict`로 거부되고 어느 쪽도 보관되지
    않음(부분 실패 없음)을 확인; 같은 사람 선택·보관된 사람 선택·필수값
    누락 각각 `same_subject`/`archived`/`invalid`로 거부됨을 확인; 병합된
    사람은 상담·수요 접수 화면의 주체 선택지와 초대의 "미리 연결할 사람"
    선택지에서 즉시 사라짐을 확인. 같은 코드를 공유하도록 리팩터링한
    기구 병합 화면도 권한 부여(PermissionGrant) 참조 이전과 source 보관까지
    회귀 없이 그대로 동작함을 재확인
  - 분류 이름 수정·병합(`/admin/classifications`, `.../merge`): 역할 없는
    계정은 병합 화면 접근과 두 API(`.../update`, `.../merge`) 직접 호출 모두
    `/forbidden`으로 차단됨을 확인; 지역 분류 라벨을 실제로 고치면 그 라벨을
    쓰던 `Subject.region`도 함께 새 라벨로 바뀌고 `AuditLog`(action `UPDATE`)에
    전·후 라벨과 영향받은 건수가 남음을 확인; 같은 종류에 이미 있는 이름으로
    고치려 하면 `error=duplicate_label`로 거부되고 원래 라벨이 그대로 유지됨을
    확인; 지역 분류 두 건("부산"→"부산광역시") 병합 시 그 라벨을 쓰던 사람의
    지역이 실제로 바뀌고, 그 분류가 붙은 두 활동 중 target에만 이미 연결돼
    있던 활동은 중복 연결 없이 하나로 합쳐지고(유일 제약 위반 없음) 나머지
    활동은 정상적으로 target으로 재연결됨을 확인; 전문영역(배열 필드) 병합
    시 태그 하나만 가진 사람과 신구 라벨을 동시에 가진 사람 모두 정확히
    처리됨(후자는 중복 제거되어 하나만 남음)을 확인; 병합 후 source는
    삭제되지 않고 사용 중지되며 `AuditLog`(action `ARCHIVE`)에
    `mergedIntoClassificationId`가 남음을 확인; 서로 다른 종류끼리 합치기·
    같은 항목 선택·사용 중지된 항목을 합칠 대상으로 선택 각각
    `domain_mismatch`/`same_classification`/`target_inactive`로 거부됨을 확인
  - CI(`.github/workflows/ci.yml`): 완전히 새로 만든 PostgreSQL 데이터베이스에
    이 저장소의 마이그레이션 7개를 처음부터 순서대로 적용하면 전부 성공하고,
    `prisma migrate diff`로 그 결과가 현재 `prisma/schema.prisma`와 한 글자도
    다르지 않음(빈 diff)을 확인 — `app` 잡의 핵심 단계를 그대로 재현한 것.
    `npm ci`(락파일 그대로 설치) 후 `eslint`·`next build`도 다시 통과함을
    확인. 워크플로 YAML은 `yaml.safe_load`로 직접 파싱해 문법 오류가 없고
    `on:` 키가 (YAML의 유명한 함정대로) 불리언 `true`로 잘못 해석되지 않고
    문자열 키로 남아 있음을 확인(처음 작성했을 때 실제로 이 문제가 있어
    `"on":`으로 고쳤다). **후속 업데이트**: 이 저장소를 실제 PR(#2)로 올려
    GitHub Actions에서 두 잡을 처음 돌려본 결과, `docker` 잡이 곧바로 실패를
    잡아냈다 — `runner` 스테이지의 `COPY --from=builder /app/public
    ./public`이 이 저장소에 없는 `public/` 디렉터리를 복사하려 해 빌드
    자체가 깨졌다(이 샌드박스는 Docker Hub 접근이 막혀 있어 로컬에서는 끝내
    발견하지 못했던 버그). 그 COPY 줄을 지우고 다시 푸시하자 `app`·`docker`
    두 잡 모두 성공했다 — Docker Compose 스택이 실제로 빌드·기동·헬스체크를
    통과하는 것을 GitHub Actions에서 처음으로 확인했다.
  - 상담·수요 후속 필요 생성: 활동 운영 역할이 없는 계정은 종결된 상담·수요
    상세 화면에서 "후속 상담·수요 만들기" 링크 자체가 보이지 않고, 역할이
    있는 계정에게는 보임을 확인; 그 링크로 들어간 `/needs/new?
    followsUpOnNeedId=...`에서 선택형이 그 종결 건으로 미리 채워짐을 확인;
    실제로 후속 상담·수요를 접수하면 새 레코드의 상세 화면에 "이 상담·수요는
    [원본]의 후속입니다" 배너가, 원본(종결 건) 상세 화면에는 "후속 상담·수요"
    목록에 상태 배지와 함께 방금 만든 건이 나타남을 확인; 아직 종결되지 않은
    상담·수요를 `followsUpOnNeedId`로 직접 API에 넘기면(화면 선택지에는 애초에
    나타나지 않는 값을 URL로 직접 시도) `error=invalid_follow_up`으로 거부되고
    레코드가 전혀 생성되지 않음을 확인; 존재하지 않는 ID로도 같은 방식으로
    거부됨을 확인; 활동 운영 역할이 없는 계정은 상담·수요 접수 API 자체가
    여전히 `/forbidden`으로 막힘을 확인(회귀 없음)
  - 역할별 홈 화면 요약: 역할도 없고 담당하는 활동·상담도 없는 계정은 "담당자로서
    처리할 일"·"운영 현황" 두 섹션 모두 홈 화면에 나타나지 않음을 확인; 활동을
    관리하고 상담을 담당하는 계정(ACTIVITY_MANAGER+SECRETARIAT)으로 그 활동에
    참여 신청(PROPOSED)·확인 대기 기여(SUBMITTED)를 만들고 그 계정이 담당하는
    상담·수요를 RECEIVED 상태로 두면, "담당자로서 처리할 일"에 세 건수가 정확히
    표시되고 각각 `/review`·`/activities`·`/needs`로 연결됨을 확인; 같은 계정에
    PENDING 초대와 조합 전체의 RECEIVED 상담·수요가 있으면 "운영 현황"에도
    정확한 건수가 표시됨을 확인; SYSTEM_ADMIN 역할만 있고 특정 항목을 직접
    담당하지는 않는 계정도, 실제로 자신이 담당자로 지정된 상담·수요가 있으면
    "담당자로서 처리할 일"이 그 항목만 정확히 반영해 나타남을 확인(역할이
    아니라 실제 담당 여부로 정확히 좁혀짐) — 처리할 항목이 전혀 없으면 역할이
    있어도 그 섹션 자체가 뜨지 않음을 확인
  - 활동 결재 위임: 수정 화면에서 위임 대상을 책임자 자신으로 지정하면
    `error=approver_same_as_manager`, 존재하지 않는 계정 ID를 지정하면
    `error=invalid_approver`로 거부됨을 확인; 정상적으로 위임을 설정한 뒤
    책임자가 승인 요청까지 마치고 그 활동을 스스로 승인·반려하려 하면
    `error=forbidden`으로 차단되고 상태가 그대로 `PENDING_APPROVAL`에
    머무름을 확인; 위임받은 계정은 같은 활동에서 승인·반려 버튼이 실제로
    보이고, 승인을 실행하면 상태가 `PREPARING`으로 바뀌며 `AuditLog`의
    `actorAccountId`가 위임받은 계정으로 정확히 남음을 확인; 위임받은
    계정이 "진행 시작" 같은 승인·반려가 아닌 다른 전이를 시도하면
    `error=forbidden`으로 거부되고 상태가 바뀌지 않음을 확인(위임이 승인·
    반려 두 가지에만 좁게 적용됨); 위임을 걸지 않은 별도 활동에서는 책임자가
    스스로 승인해도 정상적으로 `PREPARING`이 됨을 확인(회귀 없음); 상세
    화면에서 책임자에게는 승인·반려 버튼 대신 "OOO에게 결재를 위임했습니다"
    안내문이, 위임받은 계정에게는 실제 버튼이 보이는 것을 양쪽 계정으로
    직접 확인
  - 계정 상태 관리 화면(`/admin/accounts`, FR-01): 역할 없는 계정은 화면·API
    모두 `/forbidden`으로 막힘을 확인; SECRETARIAT 계정으로 정상 계정을
    정지(사유 없이 시도하면 `error=reason_required`로 거부, 사유를 넣으면
    성공)한 뒤 `AuditLog`에 행위자·이전/이후 상태(`ACTIVE`→`SUSPENDED`)·
    사유가 정확히 남음을 확인; **정지 조치 이전에 이미 발급돼 있던(만료되지
    않은) 그 계정의 세션 쿠키로 보호된 화면에 접근하면 그 즉시 `/login`으로
    막히고, 같은 계정을 재활성화(`reactivate`)하면 같은 쿠키로 다시 접근이
    풀림을 확인**(세션을 따로 폐기하는 코드 없이 `Account.status`만 바꿔도
    되는 이유 — FR-01의 핵심 요건을 이번에 실제 관리자 화면·API 경로로 처음
    검증함, 이전 검증은 DB를 직접 조작한 것이었음); 관리자가 자기 자신의
    계정 상태를 바꾸려 하면 역할과 무관하게 `error=cannot_change_self`로
    거부되고 DB가 바뀌지 않음을 확인; 현재 상태에서 불가능한 전이(예: ACTIVE
    상태에 `reactivate`, WITHDRAWN 상태에 `suspend`)를 시도하면
    `error=invalid_transition`으로 거부됨을 확인; `withdraw`(사유 필수) →
    `rejoin`(사유 불필요) 순환을 실제로 실행해 각 단계의 상태 전이와
    `AuditLog` 기록이 모두 올바름을 확인
  - 백업 가져오기(복원) 스크립트(`prisma/restore-backup.ts`): 로컬 개발 DB의
    실제 데이터(사람·계정·활동·상담·기여·권한·초대 등, 정정으로 만들어진 기여
    revisionOfId/supersededByContributionId 쌍 포함)를 `/admin/backup/export`로
    내보낸 뒤, 별도로 새로 만든 빈 PostgreSQL DB에 마이그레이션만 적용하고
    이 스크립트로 복원해 다음을 확인: 14개 테이블의 행 수가 내보낸 수와
    정확히 일치; TOTP를 등록해 뒀던 계정도 포함해 복원된 모든 계정의
    `totpEnabledAt`이 예외 없이 `null`로 들어감; 기여 정정 쌍의
    `revisionOfId`/`supersededByContributionId`가 서로를 정확히 가리킴;
    `DisplaySequence`가 실제 최대 표시번호로 맞춰지고, 정규식에 맞지 않는
    예전 더미 표시번호(`ACT-DEMO-...`, `NEED-TEST-1` 등)는 무시됨; 복원 후
    `nextDisplayId`를 호출하면 충돌 없이 바로 다음 번호가 나옴; 초대의
    `tokenHash`가 무작위 값으로 채워지고 서로 겹치지 않음; `AuditLog`에
    `entityType: "Backup", action: "IMPORT"`가 행위자 없이 정확한 건수와
    함께 남음. 자기 참조 필드(Activity의 parentActivityId, Need의
    followsUpOnNeedId, Attachment의 replacesAttachmentId — 실제 개발 DB에는
    없어서 위 검증만으로는 못 본 경우)는 합성 백업 JSON을 직접 만들어 또 다른
    빈 DB에 복원해 봄으로써 세 필드 모두 2단계 복원 후 정확히 연결됨을 추가로
    확인함. 이미 데이터가 있는 DB(방금 복원을 마친 DB)에 같은 백업을 한 번 더
    복원하려 하면 "대상 DB가 비어 있지 않습니다"로 거부되고 행 수·`IMPORT`
    로그 건수 모두 그대로임을 확인(중복 삽입 없음); `data` 필드가 없는 파일,
    `data.subjects`가 배열이 아닌 파일, JSON 문법 자체가 잘못된 파일, 파일
    경로를 아예 안 준 경우 모두 각각 적절한 오류 메시지로 거부되고 DB에는
    아무 변화도 없음을 확인. 검증에 쓴 두 임시 DB(memberp_restore_test,
    memberp_restore_test2)는 검증 후 삭제함
  - 활동 서비스 분류 태깅: `/admin/classifications`에서 ACTIVITY_SERVICE
    도메인으로 분류 3건을 등록하면 기존 "분류 관리" 화면에 새 절로 자동으로
    나타남을 확인; 활동 책임자로 활동 상세 화면에 들어가면 체크박스 태깅
    폼이 보이고, 두 개를 선택해 저장하면 `ActivityClassification`에 정확히
    반영되고 배지로도 바로 보임을 확인; 하나만 남기고 저장하면 나머지 연결이
    삭제됨을, 전부 해제하고 저장하면(실제 브라우저 폼처럼
    `application/x-www-form-urlencoded`로, 필드를 아예 안 보낸 게 아니라)
    전부 삭제됨을 확인; 그 활동의 책임자가 아닌 계정이 태깅을 시도하면
    `error=forbidden`으로 거부되고 변화 없음을 확인; 활동을 CLOSED로 바꾸면
    태깅 API가 `error=locked`로 거부하고, 상세 화면에서도 편집 폼이 사라지고
    읽기 전용 배지만 남음을(정보 수정과 같은 잠금 규칙) 확인; 다른 domain
    (REGION)의 분류 ID를 섞어 제출하면 조용히 무시되고 같은 domain의 유효한
    선택만 반영됨을 확인; 이미 태깅된 분류를 사용 중지해도 상세 화면
    체크박스 목록에 "(사용 중지됨)"과 함께 계속 나타나 해제할 수 있음을 확인;
    ACTIVITY_SERVICE 분류의 라벨을 수정하면 `affectedSubjects: 0`으로 남아
    (REGION/EXPERTISE와 달리) Subject 재라벨링이 전혀 실행되지 않음을 확인;
    서로 다른 활동에 태깅된 두 ACTIVITY_SERVICE 분류를 병합하면
    `ActivityClassification` 연결이 정확히 대상 분류로 옮겨지고 원본은 사용
    중지됨을 확인. 검증용으로 만든 분류·태그·감사기록·세션은 모두 삭제하고
    활동 상태는 원래대로 되돌림
  - 감사기록 조회 페이지네이션: 활동 하나에 130건, 다른 활동에 10건, 총 140건의
    `AuditLog`를 만들어 `/admin/audit-log`에서 1페이지(1–50/총 140건, 1/3페이지,
    이전 비활성·다음 활성) → 2페이지(51–100) → 3페이지(101–140, 다음 비활성)로
    정확히 나뉨을 확인; 요청한 페이지가 실제 마지막 페이지보다 큰 경우(`page=999`)
    조용히 마지막 페이지로 맞춰짐을 확인; `entityId`로 10건짜리 활동만 필터링하면
    1페이지(총 10건)로, 130건짜리 활동으로 필터링하면 3페이지로 정확히
    나뉨을 확인; 필터를 건 채로 다음 페이지 링크를 누르면 그 필터가 querystring에
    그대로 유지됨을 확인; 조건에 맞는 결과가 없을 때는 페이지네이션 UI 자체가
    나타나지 않음을 확인. `/my/audit-log`도 같은 방식으로 활동 책임자 계정에
    130건(자기 담당 활동)만 보이고 다른 사람 담당 활동의 10건은 총 건수에서
    아예 빠짐(조회 범위 자체가 좁혀져 있어 페이지네이션도 그 범위 안에서만
    계산됨)을 확인. 검증용 `AuditLog` 140건과 세션은 모두 삭제함
  - 병합 후보 자동 추천: 단위 검증으로 `textSimilarity`가 완전히 같은 문자열
    (1.0), 공백만 다른 문자열(1.0, 정규화 후 동일), 접미사만 다른 문자열
    ("서울"/"서울시", 0.67), 전혀 다른 문자열(0)을 올바른 점수로 구분함을
    확인; 실제 앱에서 기구 두 곳("은평지역아동센터"/"은평 지역아동센터"),
    사람 두 명("김민수"/"김 민수"), REGION 분류 두 개("서울"/"서울시")를
    각각 만들고, 세 병합 화면 모두에서 "이름이 비슷한 후보" 카드가 정확히
    그 쌍만 집어 보여줌을 확인; 그 카드의 "이 둘 병합하기 →" 링크를 따라가면
    해당 쌍이 이미 채워진 미리보기 화면(건수 확인·확정 버튼 포함)으로 정확히
    이동함을 확인; 서로 완전히 다른 이름("완전히다른기구" 등)은 후보로 전혀
    나타나지 않음을 확인; 후보가 전혀 없는 도메인(EXPERTISE, 등록된 분류
    없음)에서는 카드 자체가 나타나지 않음을 확인. 검증용 기구·사람·분류·
    세션은 모두 삭제함
  - CSRF 방어(Origin/Referer 검증): GET 요청은 Origin/Referer 유무와 무관하게
    그대로 통과함을 확인; 올바른 Origin 헤더를 실어 보낸 로그인·관리자 등록
    (urlencoded)·첨부파일 업로드(multipart) POST가 모두 정상적으로 실제
    라우트까지 도달함(CSRF 계층에서 막히지 않음)을 확인; 같은 요청에서
    Origin 대신 같은 출처의 Referer만 보내도 통과함을 확인; Origin을 다른
    출처(`http://evil.example.com`)로 바꾸면 403으로 거부됨을 확인; Origin·
    Referer를 둘 다 안 보내면 403으로 거부됨을 확인; **유효한 로그인 세션
    쿠키를 그대로 쓰더라도** Origin/Referer가 없으면 403으로 거부되고 실제로
    DB에 아무 것도 생성되지 않음을 확인(세션 쿠키 하나만으로는 더 이상 통과할
    수 없다는 것이 이 방어의 핵심) — 반대로 올바른 Origin과 함께 보내면
    정상적으로 레코드가 생성됨을 같은 세션으로 비교 확인했다. 검증용으로
    만든 기구·첨부파일(로컬 디스크 파일 포함)·세션은 모두 정리함
  - TOTP 재설정: 이번 라운드는 샌드박스 컨테이너가 재시작되어 `node_modules`·
    `.env`·로컬 PostgreSQL이 전부 사라진 상태에서 시작했다 — `npm install`·
    `npx prisma generate`·역할·DB 재생성(`CREATE ROLE`/`CREATE DATABASE`)·
    `npx prisma migrate deploy`로 처음부터 다시 띄운 뒤 검증했다. TOTP가
    등록된 계정(복구 코드 2개·세션 1개 포함)으로 재설정을 실행해
    `totpEnabledAt`·`totpSecretCiphertext`가 모두 null로 바뀜, 남아 있던
    복구 코드 2개가 전부 삭제됨, 기존 세션이 `revokedAt`으로 즉시 폐기됨,
    `AuditLog`에 지워진 복구코드 수까지 정확히 남음을 확인; 재설정 후 그
    계정으로 실제 로그인 토큰을 발급해 `/api/auth/verify`를 호출하면
    `/login/totp/setup`(재등록 화면)으로 보내짐을 실제 HTTP 요청으로 확인—
    "복구 수단을 완전히 잃은 계정이 다시 로그인할 수 있게 됐는지"까지 끝까지
    따라갔다. TOTP가 등록되지 않은 계정에는 `error=totp_not_enrolled`로
    거부됨, 관리자가 자기 자신에게 실행하면 `error=cannot_reset_own_totp`로
    거부됨, 사유 없이 제출하면 `error=reason_required`로 거부됨(둘 다 DB
    변화 없음)을 확인. 검증 후 전체 테이블을 비워 마이그레이션만 적용된
    빈 DB 상태로 되돌려 뒀다
  - 공지사항 발송: ACTIVE 계정 4개(관리자·무역할 계정·역할 유효한
    DOMAIN_OPERATOR·역할 만료된 DOMAIN_OPERATOR)와 SUSPENDED 계정 1개를
    만들어 "전체 활성 계정"으로 발송하면 정확히 ACTIVE 4명에게만 가고
    SUSPENDED 계정은 빠짐을 확인; 받은 계정의 `/my/notifications`에 실제로
    그 공지가 GENERIC("알림") 배지와 함께 나타남을 확인; "특정 역할"로
    DOMAIN_OPERATOR를 고르면 역할이 유효한 1명에게만 가고 임기가 끝난
    역할 부여를 가진 계정은 빠짐을 확인; 아무도 갖지 않은 역할(BOARD)을
    고르면 `error=no_recipients`로 거부되고 알림이 전혀 생성되지 않음을
    확인; 제목 없음·역할 선택 없이 "특정 역할" 범위를 고른 경우 각각
    `error=invalid`/`error=invalid_roles`로 거부되고 DB 변화가 없음을
    확인; 관리자 권한이 없는 계정은 `/forbidden`으로 막힘, Origin 헤더
    없이 보내면 (CSRF 미들웨어에 의해) 403으로 막힘도 함께 확인(회귀
    없음). 발송 이력이 `/admin/notices` 화면에 대상 범위·받은 사람 수와
    함께 정확히 나타남을 확인. 검증 후 전체 테이블을 비워 원상복구함
  - 본인 탈퇴 신청: 사유를 적어 신청하면 `/my/profile`이 바로 "관리자가
    확인 중입니다"로 바뀌고 사유가 표시됨, 같은 계정이 또 신청하면
    `error=already_requested`로 거부됨을 확인; 신청과 동시에 SECRETARIAT
    계정에게 제목·사유가 담긴 GENERIC 알림이 실제로 만들어지고
    `Notification`·`AuditLog` 테이블 양쪽에 정확히 반영됨을 확인;
    `/admin/accounts`에 "탈퇴 신청됨(날짜)" 배지와 사유가 나타나고, "탈퇴 처리" 액션의 사유 칸에 그 사유가 미리 채워져
    있음(같은 화면의 "정지" 액션 칸은 비어 있어 withdraw에만 적용됐음)을
    확인; 그 상태에서 관리자가 "탈퇴 처리"를 확정하면 상태가 WITHDRAWN으로
    바뀌면서 신청 기록(날짜·사유) 두 필드가 같은 트랜잭션에서 함께
    null로 지워짐을 확인; 사유 없이 신청(선택 항목이라 허용됨) →
    관리자가 "탈퇴 신청 처리 안 함"으로 처리 → 상태는 ACTIVE 그대로,
    신청 기록만 지워짐을 확인; 사유를 적어 신청한 뒤 본인이 직접 "탈퇴
    신청 취소"를 눌러도 같은 방식으로 지워짐을 확인; 비관리자 계정이
    관리자용 처리 안 함 라우트를 호출하면 `/forbidden`, 로그인하지 않은
    상태로 신청 라우트를 호출하면 `/login`, Origin 헤더 없이 보내면
    CSRF 미들웨어가 403으로 막음(새 라우트 세 개 모두 기존 보호가 자동
    적용됨, 회귀 없음)도 확인. 검증 후 전체 테이블을 비워 원상복구함
  - 사람·단체 관계(`Relationship`): 빈 로컬 DB에 `prisma migrate deploy`
    전체 적용 확인; 사람 1명·기구 1곳·관계 유형 분류 1개를 만들어 관계를
    실제로 생성하고, `Subject.relationshipsFrom` 관계 포함 조회로 상대
    주체·분류 라벨이 정확히 따라옴을 확인; `reassignSubjectReferences`로
    "관계가 있던 두 주체" 병합을 직접 재현해, 병합 후 자기 자신을
    가리키는 관계 행이 자동으로 정리(0건)됨을 확인; `npm run lint`,
    `next build` 통과(새 화면 `/admin/subjects/[id]`, API 라우트 2개
    포함). 검증 후 테스트 데이터 삭제
  - 활동 업무(`Task`): 빈 로컬 DB에 `prisma migrate deploy` 전체 적용
    확인; 활동 1건에 업무를 만들고 `displayId`가 TASK-0001로 채번됨을
    확인; 상태 전이표대로 예정→진행중(시작)→완료(완료) 실제 업데이트,
    각 단계에서 `availableTaskTransitions`가 반환하는 선택지가 화면
    버튼과 일치함을 확인; `Activity.tasks` 관계 포함 조회로 생성한
    업무가 정확히 따라옴을 확인; `npm run lint`, `next build` 통과(활동
    상세 화면의 새 "업무" 절, API 라우트 2개 포함). 검증 후 테스트
    데이터 삭제
  - 회의·결정(`Decision`): 빈 로컬 DB에 `prisma migrate deploy` 전체 적용
    확인(기존 `tasks.activityId` FK를 RESTRICT→SET NULL로 바꾸는 `DROP
    CONSTRAINT`/재생성 포함); 결정 1건을 등록하고 `displayId`가 DEC-0001로
    채번됨, 결정 주체(Subject)가 관계 포함 조회로 정확히 따라옴을 확인;
    그 결정에 딸린 업무를 만들어 `decisionId`만으로(activityId 없이)
    생성됨을 확인; **xor 제약을 실제로 위반시켜** activityId·decisionId가
    둘 다 비거나 둘 다 채워진 Task 생성이 DB 수준에서 거부됨을 직접
    확인(`tasks_activity_or_decision_xor`); `npm run lint`, `next build`
    통과(`/decisions`, `/decisions/new`, `/decisions/[id]` 새 화면과 API
    라우트 2개, `/api/tasks/[id]/transition` 권한 분기 포함). 검증 후
    테스트 데이터 삭제
  - 자원 관리(`Resource`): 빈 로컬 DB·CI와 동일한 빈 DB 양쪽에
    `prisma migrate deploy` 전체 적용 확인; 자원 1건을 등록하고 `displayId`가
    RES-0001로 채번됨을 확인; 상태 전이표 전체(보유→대여→반납→수리→수리
    완료→폐기)를 실제로 순서대로 실행해 매 단계 상태·대여자·반납예정일·
    폐기사유 필드가 정확히 바뀜을 확인; `availableResourceTransitions`가
    각 상태에서 반환하는 선택지가 화면 버튼과 일치함을 확인, 특히 폐기
    상태에서는 선택지가 0개임(되돌리는 전이 없음)을 확인; `npm run lint`,
    `next build` 통과(`/resources`, `/resources/new`, `/resources/[id]`
    새 화면, API 라우트 2개 포함). 검증 후 테스트 데이터 삭제
  - 계약·청구(`Contract`/`Invoice`): 빈 로컬 DB·CI와 동일한 빈 DB 양쪽에
    `prisma migrate deploy` 전체 적용 확인; 계약·청구를 등록하고
    `displayId`가 CTR-0001/INV-0001로 채번됨을 확인; **자가 승인(작성자=
    승인자) 생성을 실제로 시도해 DB CHECK(`invoices_preparer_not_approver`)
    가 거부함을 확인**; **음수 금액 생성도 실제로 시도해 CHECK가 거부함을
    확인**; 상태 전이표대로 작성중→승인대기(제출)→승인됨(승인) 실제
    업데이트, 각 단계에서 `availableInvoiceTransitions` 선택지 확인;
    계약금액·청구 누계·잔액 계산이 정확함(1,000,000 − 300,000 =
    700,000)을 확인; `npm run lint`, `next build` 통과(`/contracts`,
    `/contracts/new`, `/contracts/[id]` 새 화면, API 라우트 3개 포함).
    검증 후 테스트 데이터 삭제
  - 입출금·배분(`Transaction`/`Allocation`): 빈 로컬 DB·CI와 동일한 빈
    DB 양쪽에 `prisma migrate deploy` 전체 적용 확인; 청구 10만 원에
    6만 원·4만 원 두 거래로 나눠 배분한 뒤(AT-12) 잔액이 정확히 0원이
    됨을 확인; 음수 배분 금액 생성을 실제로 시도해 DB CHECK가 거부함을
    확인; 그중 6만 원 배분을 취소(환급)한 뒤 잔액이 6만 원으로 즉시
    재계산되고 원래 배분 행은 삭제되지 않고 `REVERSED` 상태로 남아
    있음을 확인(AT-13, BR-12 "원거래 보존"); `npm run lint`, `next build`
    통과(`/transactions`, `/transactions/new`, `/transactions/[id]` 새
    화면, API 라우트 4개, `/contracts/[id]`의 청구별 수납 현황 표시
    포함). 검증 후 테스트 데이터 삭제. **R3(핵심 이전: 계약·청구·자원·
    입출금)가 이것으로 모두 끝났다.**
  - 지표·성과(`IndicatorDefinition`/`IndicatorMeasurement`): 빈 로컬
    DB·CI와 동일한 빈 DB 양쪽에 `prisma migrate deploy` 전체 적용 확인;
    지표 정의 1건을 등록하고 확정(`STAFF_CONFIRMED`) 측정값과 추정
    (`ESTIMATED`) 측정값을 각각 등록해 **`evidenceLevel`로 실제로
    분리·필터링됨을 확인(AT-11)**; 그 뒤 정의의 산식을 수정해도 이미
    등록된 측정값의 `formulaSnapshot`은 바뀌지 않고 그대로 남음을
    확인(BR-14 "지표 정의… 함께 보존"); 종료일이 시작일보다 빠른 측정값
    생성을 실제로 시도해 DB CHECK(`indicator_measurements_period_order`)
    가 거부함을 확인; `npm run lint`, `next build` 통과(`/indicators`,
    `/indicators/new`, `/indicators/[id]` 새 화면, API 라우트 2개 포함).
    검증 후 테스트 데이터 삭제. 이것으로 R2(업무 연결: 관계·업무·결정·
    지표)가 FR-16(교육 운영)·FR-17(결과물·지식)을 뺀 나머지는 모두
    끝났다.
  - 결과물·지식(`Deliverable`/`DeliverableReuse`): 빈 로컬 DB·CI와
    동일한 빈 DB 양쪽에 `prisma migrate deploy` 전체 적용 확인; 결과물을
    등록하면 공개범위 기본값이 `PENDING_REVIEW`로 채번(DLV-0001)됨을
    확인, 공개범위 결정(`MEMBER`로 변경) 실제 반영 확인; `previousVersionId`
    로 새 버전을 연결하고 `nextVersions` 역방향 조회로 정확히 따라옴을
    확인; 재사용 사례를 등록해 관계 포함 조회로 대상 활동이 정확히
    따라옴을 확인, **같은 결과물·활동 조합을 다시 등록해 유일 제약이
    실제로 거부함을 확인**; `npm run lint`, `next build` 통과
    (`/deliverables`, `/deliverables/new`, `/deliverables/[id]` 새 화면,
    API 라우트 3개 포함). 검증 후 테스트 데이터 삭제. R2는 이제 FR-16
    (교육 운영)만 남았다.
  - 교육 운영(`Attendance`/`Evaluation`): 빈 로컬 DB·CI와 동일한 빈 DB
    양쪽에 `prisma migrate deploy` 전체 적용 확인; 등록된 참여자(Subject)
    출석과 익명 참여자(과정 내 식별자) 출석을 각각 등록해 둘 다 성공함을
    확인; participantSubjectId·courseIdentifier를 둘 다 채우거나 둘 다
    비운 생성을 실제로 시도해 xor CHECK가 거부함을 확인; **같은 활동
    안에서 등록된 참여자·익명 참여자 각각 중복 출석을 시도해 부분 유일
    인덱스가 둘 다 거부함을 확인**하고, **같은 사람이 다른 활동에는
    문제없이 출석할 수 있음(범위가 활동 단위)**도 확인; 같은 참여자의
    사전(60점)·사후(85점) 평가를 등록해 학습 변화(25)를 계산할 수
    있음과, 같은 시점(사전) 중복 응답이 거부됨을 확인; `npm run lint`,
    `next build` 통과(활동 상세 화면의 새 "출석"·"평가" 절, API 라우트
    2개 포함). 검증 후 테스트 데이터 삭제. **이것으로 R2(업무 연결:
    관계·업무·결정·지표·결과물·교육)가 모두 끝났다.**
  - 사회적 자산 현황(`/social-assets`): 새 스키마 변경 없음(마이그레이션
    불필요 — 읽기 전용 집계 화면). 테스트 기여 4건(무급 기여 2건, 유급
    기여 1건, 무급 전문역량 기여 1건)과 자원 2건(보유 1건, 대여중 1건)을
    만들어 화면 쿼리 로직을 직접 재현: 무급 기여자 수가 정확히 2명(유급
    건 제외)으로 집계됨, 무급 기여시간 합계가 기여 유형과 무관하게
    270분(120+60+90, 전문역량 기여도 포함)으로 집계됨 — **의도한 동작임
    을 확인**(자원활동 "시간" 집계는 유형을 가리지 않는다는 설계대로);
    역량 유형별 집계에서 웹개발 1건·90분이 정확히 나타남; 자원 상태별
    집계·보고기간 내 확보 건수가 정확함을 확인; `npm run lint`,
    `next build` 통과(`/social-assets` 새 화면, 홈 화면 링크 추가 포함).
  - 사회적 자산 현황 2단계(`/social-assets`, 협력관계·지식·콘텐츠): 새
    스키마 변경 없음. 관계(`Relationship`) 테스트 데이터로 "단체→사람"
    방향 1건(보고기간 내 시작, 현재도 진행 중)과 "사람→단체" 방향 1건
    (과거 시작·이미 종료)을 만들어 화면 쿼리 로직을 직접 재현: 보고기간
    내 상대 단체 수가 정확히 2곳(양방향 모두 인식)으로, 지금 지속 중인
    상대 단체 수는 1곳(종료된 쪽 제외)으로 집계됨을 확인; 결과물
    (`Deliverable`) 2건(공개범위 결정 1건·검토 대기 1건)과 재사용
    사례(`DeliverableReuse`) 1건을 만들어, 보고기간 내 신규 결과물
    수가 정확히 2건(공개범위 무관하게 모두 집계)으로, 재사용 가능한
    결과물(자산) 수는 1건(검토 대기 제외)으로, 재사용 사례 수가 1건으로
    집계됨을 확인; `npm run lint`, `next build` 통과(`/social-assets`
    화면 확장, 새 API 호출 없음). 검증 후 테스트 데이터 삭제.
  - 사회적 자산 현황 3단계(`/social-assets`, 조합원 참여): 새 스키마
    변경 없음. 계정 상태가 서로 다른 테스트 주체 6명(활성·반복참여 1명,
    활성·단일참여 1명, 탈퇴(WITHDRAWN)·보고기간 내 참여기록 있는 1명,
    활성·미참여 1명, 가입대기(PENDING) 1명, 계정 없음 1명)을 만들어
    화면 쿼리 로직을 직접 재현: 참여 실인원이 계정 유무·상태와 무관하게
    기여 기록이 있는 5명으로 집계됨(가입대기자도 포함); 보상 기준별
    기여시간이 무급·유급 각각 정확히 합산됨; 반복 참여율 분자(서로 다른
    활동 2건 이상 참여)가 정확히 1명으로 집계됨; 조합원 참여율의 분모
    (가입대기·계정없음 제외)가 정확히 4명, 분자(그중 보고기간 내
    참여자 — **탈퇴한 사람도 분모에 남아 분자에 포함됨을 확인, "탈퇴 전
    참여 인정"**)가 정확히 3명으로 집계됨; 미참여자 1명이 "3개월 이상
    미참여 조합원" 수에 정확히 반영됨을 확인; `npm run lint`,
    `next build` 통과(`/social-assets` 화면 확장, 새 API 호출 없음).
    검증 후 테스트 데이터 삭제. **이것으로 FR-23(R4) 사회적 자산 현황
    6개 영역(자원활동·전문역량·공동자원·협력관계·지식콘텐츠·조합원
    참여)이 모두 끝났다** — 남은 건 신규/정기 참여 전환·역할 분산도
    (아래 "아직 없는 것" 참고)와 선행조건 미충족으로 범위 밖인 FR-24뿐
    이다.
  - 업무 담당자 자가 처리(`/api/tasks/[id]/transition`, `/activities/[activityId]`):
    새 스키마 변경 없음. 책임자 1명·담당자 1명·제3자(책임자도 담당자도
    아님) 1명의 실제 계정과 세션을 만들고(`npm run dev`로 띄운 실제
    서버에 `curl`로 세션 쿠키·Origin 헤더를 실어 요청 — 미들웨어의 CSRF
    Origin 검사까지 그대로 통과시켜 검증) 업무 하나를 담당자에게 배정해
    실제로 확인: 제3자의 "시작" 요청이 `error=forbidden`으로 거부되고
    상태가 그대로임; 담당자의 "취소" 요청도 거부됨(취소는 자가 처리
    대상이 아님); 담당자의 "시작"→"완료"가 차례로 성공해 상태가
    OPEN→IN_PROGRESS→DONE으로 바뀌고 `completedAt`이 채워짐(감사기록에도
    담당자 계정이 행위자로 정확히 남음); 담당자의 "다시 열기" 요청은
    거부되지만(다시 열기는 자가 처리 대상이 아님) 책임자의 "다시 열기"
    요청은 성공해 OPEN으로 돌아감을 확인; `npm run lint`, `next build`
    통과. 검증 후 테스트 데이터 삭제.
  - 결과물 실제 파일 첨부(`/api/deliverables/[id]/attachments`,
    `/api/attachments/[id]/{download,delete}`): 빈 로컬 DB·CI와 똑같이
    `prisma migrate deploy`로 새 마이그레이션(`AttachmentEntityType`에
    `DELIVERABLE` 추가)이 깨끗하게 적용됨을 확인. `npm run dev`로 띄운
    실제 서버에 `curl`로 세션 쿠키·Origin 헤더를 실어 `DELIVERABLE_ROLES`
    보유자 1명·제3자 1명으로 확인: 제3자의 업로드 시도가 거부됨; 역할
    보유자가 마크다운 파일(`text/markdown`, 넓힌 허용 목록에 새로 들어간
    형식)을 올려 성공하고 DB에 정확한 MIME 타입으로 기록됨; 제3자의
    다운로드·삭제 시도가 각각 `/forbidden`·`error=forbidden`으로 거부됨;
    업로더 본인의 다운로드는 실제 파일 내용(바이트 그대로)을 성공적으로
    받아옴; 업로더 본인의 삭제는 성공(소프트 삭제); 결과물을 보관
    (`archivedAt` 설정)한 뒤 업로드를 시도하면 `error=locked`로 거부됨을
    확인; `npm run lint`, `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 내비게이션 개선(`/menu`, `AppHeader`, `BottomNav`, 내 홈): 새 스키마
    변경 없음. `npm run dev`로 띄운 실제 서버에 `curl`로 세션 쿠키를 실어
    확인: 역할이 전혀 없고 활동 이력도 없는 신규 계정으로 홈("/")에
    접속하면 "공동체IT 운영허브에 오신 것을 환영합니다" 안내 카드와
    "전체 메뉴" 링크가 뜨고, `/menu`에는 참여하기·상담·필요·회의·업무·
    자원·재무(공유 자원만)·결과물·성과·사회적 자산·내 정보 그룹만 보이고
    "운영 관리"·"담당자 확인함"·"계약·청구"·"입출금·배분"은 전부 빠짐을
    확인; `SECRETARIAT`+`FINANCE` 역할을 가진 계정으로는 같은 화면에
    "운영 관리"·"관리자 설정"·"계약·청구"·"입출금·배분"이 모두 나타남을
    확인; 로고(`<a href="/">`)가 모든 화면 HTML에 실제로 홈 링크로
    렌더링됨을 확인; `BottomNav`에 "메뉴" 탭이 추가되고 `/menu`에서
    활성 표시(라임색·굵게)가 정확히 적용됨을 확인. Playwright로 360px·
    390px(모바일)·1280px(데스크톱) 뷰포트 스크린샷을 찍어, 6개 탭이
    좁은 화면에서도 깨지지 않고, 넓은 화면에서는 내비게이션 항목들이
    본문과 같은 폭(720px)으로 가운데 정렬됨을 육안으로 확인. `npm run
    lint`, `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 데스크톱 사이드바(`DesktopSidebar`, `DesktopSidebarNav`, `site-menu.ts`):
    새 스키마 변경 없음. `npm run dev`로 띄운 실제 서버에 Playwright로
    1280px·860px·390px 세 뷰포트를 확인: 1280px에서는 왼쪽에 사이드바가
    보이고(SECRETARIAT+FINANCE 역할 계정으로 계약·청구·입출금·운영 관리
    까지 모두 나타남을 확인) 기존 상단 헤더·바텀 내비게이션은 사라지며,
    `/needs` 방문 시 사이드바의 "상담·수요" 링크가 정확히 활성 표시됨을
    확인; 처음에는 `.app-header:has(~ .desktop-sidebar){display:none}`
    (`!important` 없이)로는 실제로 숨겨지지 않는 버그를 `getComputedStyle`
    로 직접 확인(인라인 `style={{display:"flex"}}`가 우선 적용되고 있었다)
    했고, `!important`를 추가해 고친 뒤 다시 확인해 `display: none`이
    실제로 적용됨을 확인; 860px(900px 미만)에서는 기존 헤더+바텀
    내비게이션으로 정확히 돌아감을 확인; 390px(모바일)은 이번 변경으로
    전혀 달라지지 않았음을 스크린샷으로 재확인. `npm run lint`,
    `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 지표 자동 집계(`indicator-auto-metrics.ts`, `/api/indicators/create`,
    `/api/indicators/[id]/measurements/create`): 빈 로컬 DB·CI와 똑같이
    `prisma migrate deploy`로 새 마이그레이션(`AutoIndicatorMetric` enum
    + `IndicatorDefinition.autoMetric` 컬럼)이 깨끗하게 적용됨을 확인.
    8개 자동 지표 전부를 `npx tsx`로 직접 호출해 확인: 무급 기여 2건
    (60분·40분)과 무급 전문역량 기여 1건(30분, 웹개발)을 만들어
    `VOLUNTEER_PARTICIPANTS`=2명, `VOLUNTEER_MINUTES`=130분,
    `EXPERTISE_CONTRIBUTION_COUNT`=1건, `EXPERTISE_CONTRIBUTION_MINUTES`
    =30분이 정확히 계산됨을 확인; 관계 1건·결과물 재사용 1건으로
    `PARTNER_ORGANIZATION_COUNT`=1곳, `DELIVERABLE_REUSE_COUNT`=1건을
    확인; `AVAILABLE_RESOURCE_COUNT`·`CONTRIBUTION_CONCENTRATION_RATE`
    (둘 다 기간 무관 "지금"/"최근 12개월" 기준)가 에러 없이 계산됨을
    확인; 두 계정을 자격 유효 조합원으로 만들어 둘 다 참여한 경우
    `MEMBER_PARTICIPATION_RATE`=100%가 정확히 나옴을 확인; 자격 유효
    조합원이 전혀 없는 먼 과거 기간으로는 `AutoMetricUnavailableError`
    (분모 0)가 실제로 던져짐을 확인. 실제 `npm run dev` 서버에 `curl`로
    세션 쿠키·Origin 헤더를 실어 전체 흐름을 재현: `autoMetric=
    VOLUNTEER_MINUTES`로 정의를 등록하고 측정값을 등록하니 값이 실제
    확인된 기여(75분)와 정확히 일치하고 `evidenceLevel`이
    `EXTERNAL_RECORD`로 강제됨을 확인; 상세 화면에 "자동 집계" 배지와
    "자동 계산해서 등록" 버튼이 뜨고 값·증거 수준 입력란이 보이지
    않음을 HTML에서 확인; `MEMBER_PARTICIPATION_RATE` 정의에 분모 0인
    기간으로 측정값 등록을 시도하니 `error=auto_metric_unavailable`로
    거부되고 측정값이 실제로 생성되지 않음을 확인. `npm run lint`,
    `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 측정값 정정(`/api/indicators/measurements/[measurementId]/revise`,
    `/indicators/measurements/[measurementId]/revise`): 빈 로컬 DB·CI와
    똑같이 `prisma migrate deploy`로 새 마이그레이션(`revisionOfId`·
    `supersededById` 컬럼)이 깨끗하게 적용됨을 확인. 실제 `npm run dev`
    서버에 `curl`로 세션 쿠키·Origin 헤더를 실어 `INDICATOR_ROLES`
    보유자 1명·제3자 1명으로 확인: 수동 지표의 측정값(값 10)을 등록한
    뒤, 제3자의 정정 페이지 접근·정정 POST가 각각 `/forbidden`으로
    거부됨; 역할 보유자가 값을 15로 정정하면 원본(IND-0005)은
    `supersededById`가 새 측정값(IND-0006)으로 채워지고 새 측정값은
    `revisionOfId`로 원본을 가리킴을 확인, 감사기록에도 원본 쪽 `UPDATE`
    ·새 행 쪽 `CREATE`가 정확한 사유 문구로 남음을 확인, 지표 상세
    화면에 "정정됨"·"→ IND-0006(으)로 대체됨"·"정정 이력: IND-0005를
    대체"가 정확히 표시됨을 HTML에서 확인; 이미 정정된 원본(IND-0005)을
    다시 정정하려는 GET·POST 요청이 각각 지표 상세로
    `error=already_revised`와 함께 리다이렉트되고 측정값이 추가로
    생성되지 않음을 확인; 자동 지표(`VOLUNTEER_MINUTES`)에 1월분
    기여만 반영한 측정값(50분)을 등록한 뒤 기간을 2월까지 넓혀 정정하니
    새 측정값이 두 달치 기여를 모두 반영해 70분으로 정확히 재계산되고
    `evidenceLevel`이 여전히 `EXTERNAL_RECORD`로 유지됨을 확인. `npm run
    lint`, `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 세부 활동(할 일)에 대한 기여(`Contribution.taskId`,
    `/api/contributions/save`): 빈 로컬 DB·CI와 똑같이 `prisma migrate
    deploy`로 새 마이그레이션(`contributions.taskId` 컬럼)이 깨끗하게
    적용됨을 확인. 실제 `npm run dev` 서버에 `curl`로 세션 쿠키·Origin
    헤더를 실어 확인: `?activityId=…&taskId=…`로 들어온 기록하기 화면에
    할 일 선택지가 미리 선택된 채로 뜸; 그 상태로 제출하면 생성된
    기여의 `taskId`가 정확히 저장되고 활동·할 일 제목이 함께 조회됨;
    선택한 활동과 다른 활동 소속 Task의 id를 끼워 보내면
    `error=invalid_task`로 거부되고 기여가 생성되지 않음; 활동을 아예
    고르지 않은 채 taskId만 보내도 같은 이유로 거부됨; 활동 상세
    화면(책임자 권한)에 "이 업무로 기록하기" 링크가 뜨고, 내 기여·
    담당자 확인함 목록에 "세부 활동: …" 줄이 정확히 표시됨을 HTML에서
    확인. `npm run lint`, `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 일정 달력(`/calendar`): 새 스키마 변경 없음. `plannedStartDate`
    2026-12-10·`plannedEndDate` 2026-12-13인 활동 1건과 그 활동에 속한
    `dueDate` 2026-12-20 업무 1건(담당자=활동 책임자 본인)을 만들어
    실제 `npm run dev` 서버로 확인: 책임자 계정으로 `/calendar?year=
    2026&month=12`에 접속하면 10~13일 칸 4개에 활동이, 20일 칸에
    "할일 · …" 업무가 정확히 나타나고(Playwright로 그리드 안 링크
    개수를 세어 활동 4개·업무 1개로 정확함을 확인), 오늘(실행 시점
    기준 12월 14일) 칸에 강조 배경이 들어감을 스크린샷으로 확인;
    책임자도 담당자도 아닌 제3자 계정으로는 같은 달에서 활동은 그대로
    보이고 업무는 전혀 보이지 않음을 확인(활동은 `/activities`처럼
    열려 있고 업무는 활동 상세의 "업무" 절과 같은 가시성 규칙을 따름);
    "이전 달"·"다음 달" 링크의 연도·월이 각각 2026년 11월·2027년
    1월로 정확히 계산됨(연도 경계 포함)을 확인. `npm run lint`,
    `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 활동·기여 태그·참조 링크(`ActivityClassification`/
    `ContributionClassification`, `referenceUrls`): 빈 로컬 DB와 똑같이
    `prisma migrate deploy`로 새 마이그레이션(`activities`/`contributions`
    의 `referenceUrls` 컬럼, `contribution_classifications` 테이블)이
    깨끗하게 적용됨을 확인(26/26). 실제 `npm run dev` 서버에 `fetch`로
    세션 쿠키·Origin 헤더를 실어 확인: 활동 책임자가 `ACTIVITY_TAG`
    체크박스 2개를 올리면 링크 2건이 생기고, 하나만 남기고 다시 제출하면
    정확히 1건으로 줄어듦; 같은 활동에 `ACTIVITY_SERVICE` 도메인을 함께
    저장해도 서로 다른 도메인의 링크가 섞이지 않고 각자 유지됨(일반화한
    `classify` 라우트의 도메인 분리가 정확함); 책임자가 아닌 계정의 같은
    요청은 `error=forbidden`으로 거부되고 태그가 바뀌지 않음; 활동 참조
    링크는 `http(s)://`로 시작하는 줄만 저장되고, `not-a-url` 같은 줄이
    섞이면 `error=invalid_url`로 전체가 거부되며 기존 값이 그대로
    유지됨(부분 저장 없음)을 확인. 기여 쪽은 `/api/contributions/save`
    한 번의 POST로 태그 2개·참조 링크 2개가 생성과 동시에 저장됨을 확인;
    이어서 수정 제출로 태그 1개·참조 링크 1개로 줄이면 정확히 그만큼만
    남음(추가분 생성·제거분 삭제가 모두 정확함); `ACTIVITY_TAG` 도메인의
    분류 id를 기여의 `tagIds`로 끼워 보내면 조용히 무시되어 태그가 0건
    유지됨(도메인 검증이 교차 적용되지 않음); 잘못된 참조 링크로 제출하면
    `error=invalid_url`로 거부되고 직전 설명·참조 링크가 변경되지 않음을
    확인. Playwright로 활동 상세·기여 작성 화면을 스크린샷해 태그
    체크박스·선택 상태, 참조 링크 목록·textarea가 정확히 표시됨을 확인.
    `npm run lint`, `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 회의 분류·결정-회의 필수 연결(`ACTIVITY_MEETING`,
    `Decision.activityId` NOT NULL): 빈 로컬 DB에 `prisma migrate deploy`로
    새 마이그레이션이 깨끗하게 적용됨을 확인(27/27, 보정할 기존 결정이
    없어 데이터 보정 `DO` 블록은 아무 일도 하지 않음). 보정 블록 자체는
    별도로, 같은 DB에서 트랜잭션을 열어 `activityId` NOT NULL을 일시적으로
    풀고 활동 없는 결정 1건을 끼워 넣은 뒤 마이그레이션의 `DO` 블록만
    그대로 실행해 확인: 비어 있던 결정이 자동 생성된 "미상 회의(소급
    등록)" 활동(표시번호 `display_sequences`의 'ACT' 채번 규칙을 그대로
    따름)에 정확히 연결되고 그 활동에 `ACTIVITY_MEETING` 분류(비활성)가
    붙은 뒤 NOT NULL 제약이 실제로 걸림을 확인 — 검증 후 트랜잭션을
    롤백해 실제 데이터는 전혀 남기지 않음. 실제 `npm run dev` 서버에
    `fetch`로 세션 쿠키·Origin 헤더를 실어 확인: 회의로 분류되지 않은
    일반 활동의 id로 결정 등록을 시도하면 `error=invalid_activity`로
    거부되고 결정이 생성되지 않음; activityId를 아예 안 보내면
    `error=meeting_required`로 거부됨; 활동 상세의 "회의" 절에서 체크박스로
    분류를 붙이면 그 활동이 `/decisions/new`의 회의 선택지에 바로
    나타남; 그 활동으로 결정을 등록하면 정상 생성됨; `/decisions` 목록에
    "회의" 절(딸린 결정 수 포함)과 "결정" 절(회의 링크로 표시)이 모두
    정확히 나타남을 HTML에서 확인. Playwright로 활동 상세의 "회의" 체크박스
    절과 `/decisions` 목록 화면을 스크린샷해 확인. `npm run lint`,
    `next build`(`prisma generate` 재실행 포함 — 관계가 선택에서 필수로
    바뀌어 생성된 타입도 다시 받아야 TS가 통과함) 통과. 검증 후 테스트
    데이터 삭제.
  - 가시성 필터 적용 — Activity(FR-25 1단계, `src/lib/visibility.ts`):
    스키마 변경 없음. 실제 `npm run dev` 서버에 `fetch`로 세션 쿠키를
    실어 네 계정 유형(운영 역할 없는 일반 계정·`SECRETARIAT` 역할 보유
    계정·`TEAM` 활동에 수락 상태로 배정된 참여자·그 활동의 책임자 본인)과
    네 등급(`PENDING_REVIEW`·`MEMBER`·`TEAM`·`RESTRICTED`)의 활동을 만들어
    확인: 일반 계정은 `/activities` 목록에서 `MEMBER`만 보이고 나머지
    세 등급은 전혀 보이지 않음; 같은 계정이 `RESTRICTED` 활동 상세를
    직접 URL로 열면 403이 아니라 404(존재 자체를 드러내지 않음)로
    막힘; 그 활동의 책임자 본인은 같은 URL로 정상 접근됨; `TEAM` 활동에
    수락 상태로 배정된 참여자는 그 활동을 목록에서 볼 수 있지만
    `RESTRICTED` 활동은 여전히 못 봄; `SECRETARIAT` 역할 보유 계정은
    네 등급 모두를 봄(운영 역할은 무제한 원칙); `/calendar`에 계획일정을
    넣은 `RESTRICTED` 활동이 일반 계정의 달력에는 나타나지 않음;
    `/my/contributions/new`의 "기록 대상" 드롭다운과 `/decisions`의
    "회의" 목록 모두 `RESTRICTED` 활동 제목이 전혀 새지 않으면서 `MEMBER`
    활동은 그대로 나타남을 확인. `npm run lint`, `next build` 통과.
    검증 후 테스트 데이터 삭제.
  - 가시성 필터 적용 — Need·Deliverable(FR-25 2단계,
    `needVisibilityWhere`·`deliverableVisibilityWhere`): 스키마 변경
    없음. 실제 `npm run dev` 서버에 세션 쿠키를 실어 확인 — Need: 일반
    계정은 `/needs` 목록에서 `MEMBER` 상담만 보임; 그 상담의 담당자
    (`assigneeAccountId`)는 `PENDING_REVIEW`·`RESTRICTED` 상담까지 전부
    봄; 상담을 직접 접수한 사람(`raisedBySubjectId`) 본인은 자기
    `RESTRICTED` 상담은 보이지만 남의 `RESTRICTED` 상담은 안 보임;
    `SECRETARIAT` 역할 보유 계정은 전부 봄; `RESTRICTED` 상담 상세
    직접 URL 접근은 일반 계정에게 404. Deliverable: 일반 계정은
    `/deliverables` 목록에서 `MEMBER` 결과물만 보임(기본값이
    `PENDING_REVIEW`라 대부분 안 보이는 게 맞는 동작); 작성자
    (`authorSubjectId`) 본인은 자기 `PENDING_REVIEW`·`RESTRICTED`
    결과물도 전부 봄; `RESTRICTED` 결과물 상세 직접 URL 접근은 일반
    계정에게 404, 작성자 본인에게는 정상 접근. `npm run lint`,
    `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 활동 등록 간소화(필수 입력을 활동명 하나로 좁힘): 스키마 변경 없음.
    실제 `npm run dev` 서버에 `fetch`로 세션 쿠키·Origin 헤더를 실어
    확인: 활동명만 보내고 목적·유형·미션·책임자를 전부 생략해도 정상
    등록되고, 생성된 행의 목적은 빈 문자열, 유형은 `ORG_ACTIVITY`, 미션은
    0개, 책임자는 등록한 본인 계정으로 정확히 채워짐; 활동명을 빼면
    여전히 `error=invalid`로 거부되고 행이 생성되지 않음; 목적·유형·
    미션·책임자를 전부 명시해서 보내면 그 값 그대로 저장됨(완화가 기존
    동작을 깨지 않음); 수정 화면에서도 활동명만 보내는 최소 제출이
    통과되고 목적은 빈 문자열, 책임자는 수정하는 본인으로 채워짐을
    확인. `npm run lint`, `next build` 통과. Playwright로 등록 화면을
    스크린샷해 "미션"·"목적·기대 변화 (선택)"·"책임자 (선택)"(선택 안
    함 시 "등록한 본인이 책임자가 됨" 안내) 문구가 정확히 바뀐 것을
    확인. 검증 후 테스트 데이터 삭제.
  - 공통 홈(FR-26, v1.1 개발계획서): 스키마 변경 없음. 실제 `npm run dev`
    서버에 세션 쿠키를 실어 확인: `subjectId`가 없는 계정으로 홈(`/`)에
    접속해도 200으로 정상 렌더링되고(예전엔 에러로 막혔던 경로)
    "이번 주 조합 일정"·"최근 조합 소식" 제목이 뜸; 이번 주 계획일정이
    있는 `MEMBER` 활동은 그 계정에게 보이지만 같은 주의 `RESTRICTED`
    활동은 보이지 않음(가시성 필터가 공통 영역에도 그대로 적용됨);
    "나의 활동" 절에는 "계정에 연결된 사람 정보가 없어…" 안내가 그
    절 안에서만 좁게 나타나고 화면 전체를 막지 않음; `subjectId`가 있는
    일반 조합원 계정으로 같은 화면을 열면 같은 공통 영역이 똑같이
    보이고 그 안내는 나타나지 않음. Playwright로 홈 화면을 스크린샷해
    "이번 주 조합 일정"·"최근 조합 소식"·"나의 활동" 세 구획이 위에서
    아래 순서로 정확히 배치됨을 확인. `npm run lint`, `next build` 통과.
    검증 후 테스트 데이터 삭제.
  - 공유글(`MemberPost`, FR-27): 빈 로컬 DB에 `prisma migrate deploy`로
    새 마이그레이션(`member_posts` 테이블, `PostKind`/`PostPublicationState`/
    `PostEventStatus` 열거형)이 깨끗하게 적용됨을 확인(28/28). 실제
    `npm run dev` 서버에 `fetch`로 세션 쿠키·Origin 헤더를 실어 확인:
    ORG_UNIT 범위 권한 부여가 없는 계정은 작성 화면에서 그 단위가 선택지
    자체에 안 보이고, 직접 POST로 그 단위에 게시를 시도해도
    `error=forbidden`으로 거부되며 행이 생성되지 않음; 권한 있는 게시
    담당자가 임시저장하면 `DRAFT` 상태로 생성되고, 조합원 공개(MEMBER)로
    설정해 뒀어도 일반 조합원에게는 목록·직접 URL(404) 모두에서 보이지
    않음; "게시" 버튼으로 `PUBLISHED`로 전환하면 그제서야 일반 조합원에게
    보임; TEAM 공개범위로 게시한 글은 게시된 뒤에도 일반 조합원에게는
    안 보이고 그 단위 게시 담당자에게는 보임; 다른 단위의 게시 담당자가
    이 단위 글을 철회하려 하면 `error=forbidden`으로 거부되고 상태가
    그대로 유지됨; 정상적으로 철회하면 사유와 함께 `WITHDRAWN`으로
    바뀌고 일반 조합원 목록에서 사라지며, 이미 철회된 글을 다시 철회
    하려는 요청은 `error=locked`로 거부됨; 전역 운영 역할(`SECRETARIAT`)
    보유 계정은 모든 단위를 선택지에서 봄; 시작일을 이번 주로 둔
    일정형(`kind=EVENT`, 공개·게시됨) 공유글이 홈의 "이번 주 조합 일정"과
    `/calendar` 해당 월 격자 양쪽에 정확히 나타남을 확인. Playwright로
    작성 화면·상세 화면·목록 화면을 스크린샷해 확인. `npm run lint`,
    `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 활동단위(`/org-units`, FR-29)·공유글 댓글(`MemberComment`, FR-30):
    빈 로컬 DB에 `prisma migrate deploy`로 새 마이그레이션
    (`member_comments` 테이블, `NotificationType`에 `POST_COMMENTED`
    값 추가)이 깨끗하게 적용됨을 확인(29/29). 실제 `npm run dev` 서버에
    `fetch`로 세션 쿠키·Origin 헤더를 실어 확인: MEMBER 공개 단위는
    일반 조합원의 `/org-units` 목록에 나타나고 TEAM 공개 단위는 안
    나타남; TEAM 단위 상세는 그 단위 게시 담당자가 아닌 계정에겐 404,
    담당자에겐 보임; 단위 상세에 그 단위의 게시된 공유글이 뜸; 글을 볼
    수 있는 계정이면 댓글을 달 수 있고, 빈 댓글은 `error=invalid_comment`
    로 거부됨; 댓글 작성 시 글 작성자에게 `POST_COMMENTED` 알림이 감
    (작성자 본인이 단 댓글은 알림 없음); 작성자도 그 단위 게시 담당자도
    아닌 제3자가 삭제를 시도하면 `error=forbidden`으로 거부되고 댓글이
    그대로 남음; 그 단위 게시 담당자가 모더레이션으로 삭제하면
    `archivedAt`이 채워지고 상세 화면에서 사라짐. Playwright로
    활동단위 목록·상세, 댓글이 달린 공유글 상세를 스크린샷해 확인.
    `npm run lint`, `next build` 통과. 검증 후 테스트 데이터 삭제.
  - 열람 참여 포인트(`ParticipationPoint`, FR-34): 빈 로컬 DB에
    `prisma migrate deploy`로 새 마이그레이션(`participation_points`
    테이블, `(accountId, postId)` 유니크 인덱스)이 깨끗하게
    적용됨을 확인(30/30). 실제 `npm run dev` 서버에 `fetch`로 세션
    쿠키를 실어 확인: 작성자 본인이 자기 글을 봐도, 임시저장 글을 봐도
    포인트가 안 쌓임; 다른 조합원이 게시된 글을 읽으면 포인트가 쌓이고,
    같은 글을 다시 읽어도 행이 늘지 않음(유니크 제약); `/my/participation`
    에 본인의 누적 건수만 뜸(다른 사람 정보·순위 없음); 일반 조합원은
    `/admin/participation-points`에 접근할 수 없음; 운영 역할 계정이
    그 화면을 열면 활동단위별 집계가 보이되, 서로 다른 열람자가 5명
    미만인 단위는 실제 숫자 대신 "5명 미만 — 비공개"로 가려지고, 어떤
    개인 계정 정보도 나타나지 않음. `npm run lint`, `next build` 통과.
    검증 후 테스트 데이터 삭제.
  - 조합원 화면 와이어프레임 반영 + 샘플 데이터 시드: `npm run lint`,
    `next build` 통과. 로컬 DB에 `npx tsx prisma/seed-social-feed.ts
    <이메일>`로 활동단위 4개 + 공유글 10건(소식 5 + 일정 5)을 실제로
    생성해 재실행해도 중복되지 않음을 확인. 실제 조합원 계정으로 로그인해
    Playwright로 홈(데스크톱·모바일)·공유글 목록·공유글 상세(읽음 배너)·
    활동단위 목록·내 참여 화면을 스크린샷 확인 — 처음 보는 공유글은
    "새 소식"(주황 점), 상세를 열어 본 뒤에는 목록·홈 모두 "읽음"으로
    바뀌고 `/my/participation`의 포인트가 0에서 1로 늘어남을 실제 요청
    흐름으로 확인. 활동단위 4개가 모두(취향상 순서와 무관하게) 홈의
    미리보기 카드·전체 목록에 빠짐없이 나타남을 별도로(`.unit-row`
    로케이터) 확인.
  - 뒤이은 색상 전면 적용: `npm run lint`, `next build` 통과. 같은
    로컬 DB·계정으로 Playwright 재스크린샷 — 데스크톱 사이드바·
    모바일 바텀 내비게이션이 어두운 패널에서 와이어프레임과 같은
    밝은 패널(활성 항목만 옅은 초록 배경+초록 글자)로 바뀌었음을
    확인, 활동단위 알약이 회색연두/파랑/호박/보라 4색으로(기존
    초록·파랑·호박·회색 4색 대신) 보임을 확인, 홈 공지 배너가
    기존 경고성 호박색 대신 와이어프레임과 같은 차분한 초록 배너로
    바뀌었음을 확인.

## 상단 검은 바(TopBar) + 메뉴 아이콘 + 내비게이션 여백 정리

사용자가 "로고와 내 정보가 한눈에 보이는 검은 상단 바를 추가하고, 메뉴
라벨에 아이콘을 달고, 전체적으로 간격을 정리해달라"고 요청했다.

- **`TopBar`**(신규, `src/components/TopBar.tsx`): 화면 너비와 무관하게
  맨 위에 고정되는 검은 바(`#14181a`) — 왼쪽은 브랜드(로고+"공동체IT
  운영허브", 홈 링크), 오른쪽은 "내 정보"(계정 이니셜 원형 배지 +
  `/my/profile` 링크). `(protected)/layout.tsx`에서만 렌더링한다 —
  로그인 전 화면은 계정 정보가 없어 같은 바를 보여줄 수 없고, 그
  화면들은 기존 `AppHeader`(밝은 로고 바)를 그대로 쓴다. 이 둘이
  겹치지 않도록 globals.css에 `.app-header:has(~ .top-bar)` 규칙을
  추가해 TopBar가 있는 화면에서는(모바일·데스크톱 모두) AppHeader를
  숨긴다. 로고·"내 정보"가 이제 이 바로 통합되었으므로, 예전에
  DesktopSidebar 맨 위에 따로 있던 브랜드 블록은 제거했다(중복
  방지) — 데스크톱 사이드바는 이제 내비게이션만 그린다.
- **메뉴 아이콘**(`src/components/icons.tsx` 신규 — 와이어프레임과
  같은 단순 획 스타일 SVG 19종을 직접 그렸다, 의존성 하나 늘리는 것
  대비 이 정도 개수면 직접 그리는 편이 가볍다; `src/lib/menu-icons.tsx`
  신규 — href→아이콘 매핑 테이블과 fallback): DesktopSidebarNav·
  BottomNav·`/menu` 페이지 세 곳 모두 같은 매핑을 가져다 쓴다. 아이콘은
  `stroke="currentColor"`라 활성/비활성 내비게이션 색을 그대로
  물려받는다. `/menu`의 카드형 목록에는 단위 아이콘과 같은 느낌의
  옅은 초록 칩 배경을 둘러 더 눈에 띄게 했다.
- **여백 정리**: 아이콘이 늘어난 내비게이션 항목들이 빽빽해 보이지
  않도록 DesktopSidebarNav 링크 패딩(7px 10px→9px 10px)·그룹 간격
  (18px→24px), BottomNav 아이템 세로 레이아웃(아이콘 위·라벨 아래,
  바 자체 패딩도 소폭 확대 — `body`의 `padding-bottom`도 72px→82px로
  맞춤), `/menu` 카드 목록의 그룹 간격(20px→26px)·카드 내부 아이콘
  간격을 같이 조정했다.
- 검증: `npm run lint`, `next build` 통과. 로컬 DB + Playwright로
  데스크톱(홈·전체 메뉴·활동단위)·모바일(홈) 스크린샷 확인 —
  검은 TopBar가 모든 화면 맨 위에 고정되고, 로그인 전 화면(AppHeader)
  과 겹치지 않으며, 사이드바·바텀 내비게이션·전체 메뉴 모두 아이콘이
  라벨과 나란히(또는 위에) 잘 보이고 간격이 답답하지 않음을 확인.

## 넓은 화면 공간 낭비·제목 여백·"내 정보" 중복 정리

사용자가 실제 화면 스크린샷에 빨간 박스로 세 가지를 짚었다: (1) 카드
제목과 바로 아래 목록이 붙어 있다, (2) 데스크톱에서 `main`이 720px로
고정돼 있어 넓은 화면에서 오른쪽이 텅 빈다, (3) TopBar 오른쪽에 이미
"내 정보"가 있는데 왼쪽 사이드바에도 같은 그룹(내 프로필·내 알림·내
변경 이력)이 또 있다.

- **제목-본문 여백**: 홈의 카드 4개(최근 조합 소식·이번 주 조합 일정·
  활동단위·나의 참여) 헤더가 전부 `margin:0`인 flex 줄(제목+"전체 보기"
  류 링크)이라 바로 아래 목록과 붙어 보였다. 매번 같은 인라인 스타일을
  반복해 쓰고 있던 걸 `globals.css`의 공통 `.section-header`
  클래스(margin-bottom:12px)로 정리해 네 곳 모두 적용했다. 활동단위
  상세(`/org-units/[id]`)의 "소식"·"최근 활동" 제목도 같은 이유로
  4px→12px로 넓혔다.
- **넓은 화면 공간 낭비**: 데스크톱 사이드바가 있을 때도 `main`의
  `max-width`가 모바일 기준 720px 그대로였다 — 사이드바(292px) +
  720px을 빼고 남는 공간이 넓은 모니터에서 고스란히 비었다. 데스크톱
  전용 규칙(`main:has(.desktop-sidebar)`)에 `max-width:1200px`를
  더해, `.two-col`(fr 단위라 자연스럽게 늘어난다)과 단일 칼럼 화면
  모두 화면 폭을 더 따라가게 했다 — 모바일 쪽 기본값(720px)은 그대로라
  좁은 화면에는 영향이 없다.
- **"내 정보" 중복 제거**: TopBar 오른쪽의 "내 정보"를 그냥 링크가
  아니라 클릭하면 내 프로필·내 알림·내 변경 이력이 펼쳐지는
  드롭다운(`TopBarProfileMenu`, 신규 클라이언트 컴포넌트 — 바깥 클릭
  시 자동으로 닫힌다)으로 바꿨다. 같은 3개 링크를 보여주던 데스크톱
  사이드바의 "내 정보" 그룹은 이제 빼서(`DesktopSidebar`가
  `buildMenuGroups` 결과에서 그 그룹만 필터링) 중복을 없앴다. 전체
  메뉴(`/menu`)·모바일 바텀 내비게이션은 TopBar 드롭다운이 없는
  화면이라 그대로 뒀다 — 거긴 여전히 유일한 진입점이다.
- 검증: `npm run lint`, `next build` 통과. 로컬 DB + Playwright(뷰포트
  1680px)로 홈을 재스크린샷 — 카드 제목 아래 여백이 들어가고, 콘텐츠
  영역이 예전보다 훨씬 넓게 쓰이며, 사이드바에 "내 정보" 그룹이 더는
  없고, TopBar의 "내 정보"를 눌렀을 때 드롭다운(내 프로필·내 알림·내
  변경 이력)이 실제로 펼쳐짐을 확인. `/org-units/[id]`·`/menu`도
  같은 넓은 뷰포트에서 레이아웃이 깨지지 않음을 확인.

## 내비게이션 활성 표시 버그, 달력 빠른 등록, "탈퇴"→"계정 삭제" 표현 정리

사용자가 세 가지를 요청했다.

- **"기록하기" 눌렀을 때 "내 기여"도 같이 강조되는 문제**: 사이드바·바텀
  내비게이션 둘 다 각 링크를 독립적으로 `pathname.startsWith(href)`로
  판정하고 있었는데, `/my/contributions/new`(기록하기)가
  `/my/contributions`(내 기여)로도 시작하는 바람에 URL이 우연히
  겹치는 두 화면이 동시에 활성화됐다. `src/lib/nav-active.ts`에
  `pickActiveHref(pathname, hrefs)`를 새로 만들어 후보 href 중
  가장 길게(가장 구체적으로) 일치하는 것 하나만 고르게 했다 —
  `DesktopSidebarNav`·`BottomNav` 둘 다 그룹/목록 전체의 href를
  모아 한 번에 판정한다. `/activities/new`처럼 실제 부모-자식
  관계(참여할 일 → 그 하위 등록 화면)인 경우는 여전히 부모가 같이
  강조되는데, 이건 의도한 동작이라 그대로 뒀다.
- **달력에서 바로 활동 등록**: `/calendar`는 읽기 전용 화면이라 활동을
  보다가 등록하려면 메뉴로 돌아가야 했다. 활동 등록 권한
  (`ACTIVITY_OPERATIONS_ROLES`)이 있는 사람에게만 (1) 월 제목 옆에
  "새 활동 등록" 버튼, (2) 각 날짜 칸 오른쪽 위에 작은 "+" 링크를
  추가했다 — 칸의 "+"는 `/activities/new?date=YYYY-MM-DD`로 연결돼
  그 날짜가 시작 예정일에 미리 채워진다(입력칸 기본값일 뿐이라
  `/api/activities/create`의 검증을 그대로 다시 거친다). 권한 없는
  사람에게는 아예 안 보인다 — 보여줘도 `requireRole`에 막혀 되돌아올
  뿐이라서.
- **"조합원 탈퇴"→"계정 삭제" 표현**: 실제 동작(본인 신청 → 관리자
  확인 후 계정 상태 전환, Subject의 기여·활동 기록은 조합 사회적
  회계 자료로 그대로 남는 것)은 그대로 두고, 사용자에게 보이는 문구만
  "탈퇴"에서 "계정 삭제"로 바꿨다 — `/my/profile`의 신청 절·에러
  메시지, `/admin/accounts`의 배지·버튼·안내문, `/admin` 도구
  설명, `/menu`의 "내 프로필" 설명, `account-status.ts`의 상태
  라벨(`WITHDRAWN`: "탈퇴함"→"삭제됨")·액션 라벨(`withdraw`:
  "탈퇴 처리"→"계정 삭제 처리", `rejoin`: "재가입 처리"→"계정
  복구" — 반대 동작의 의미도 "재가입"보다 "복구"가 새 표현과
  맞아 같이 바꿨다), 알림 제목·감사 로그 사유 문구까지. DB 칼럼명
  (`withdrawalRequestedAt` 등)·API 경로·내부 액션 키(`withdraw`/
  `rejoin`)는 바꾸지 않았다 — 사용자에게 보이지 않는 내부 식별자를
  건드리면 괜히 범위만 커진다.
- 검증: `npm run lint`, `next build` 통과. 로컬에 `SECRETARIAT` 역할을
  부여한 계정으로 Playwright 확인 — `/my/contributions/new`에서
  "내 기여"가 더는 같이 강조되지 않음, `/calendar`에 "새 활동 등록"
  버튼과 칸별 "+"가 나타나고 "+" 클릭 후 `/activities/new`의 시작
  예정일이 그 날짜로 채워짐, `/my/profile`의 탈퇴 절이 "계정 삭제"로
  바뀌어 보임을 확인.

## 홈 화면을 조합원 화면 와이어프레임에 더 가깝게

"화면 구성만이 아니라 색깔을 포함해 전체 스타일을" 와이어프레임에 더
가깝게 해달라는 요청 — 두 화면을 나란히 보니 구조(두 칼럼, 배지·카드)는
이미 같았지만 글씨 크기·여백·색 배치가 와이어프레임만큼 선명하지
않았다. 업로드된 와이어프레임 HTML 원본을 다시 읽어 실제 CSS 값(카드
패딩 22px, 섹션 제목 19px, 본문 글자 14px, 참여 카드의 연한 민트
배경·테두리 등)을 그대로 옮겼다.

- **공통 부품(globals.css)**: `.card` 패딩 16→20px, `.section-header`
  여백 12→14px, `.post-row-title` 16→17px, `.post-row-excerpt`
  13→14px, `.event-date-box`(날짜 박스) 46→48px·글자 18→20px,
  `.unit-icon` 36→39px로 전반적으로 와이어프레임의 여유 있는 비례에
  맞췄다. `.point-card`(나의 참여 카드)는 다른 초록 배지와 같은 색을
  쓰고 있었는데, 와이어프레임처럼 더 연한 민트 톤(`#f0f6ee`)과 테두리로
  구분되게 바꿨다. 카드 헤더의 "모든 소식 →" 같은 보조 링크에 초록
  포인트 컬러를 주는 `.section-link`, 활동단위 줄 오른쪽의 "›"
  화살표를 위한 `.chevron`, 홈 우상단 날짜 표시를 위한 `.date-tag`를
  새로 추가했다.
- **날짜 표기(`src/lib/date-format.ts`, 새 파일)**: ISO
  날짜("2027-01-27")는 와이어프레임에 없던 표기라, `formatShortKoreanDate`
  ("1월 27일")·`koreanWeekday`("화")를 새로 만들어 홈 화면에 적용했다.
- **홈 화면(`(protected)/page.tsx`)**: 제목을 일반 내비게이션 라벨인
  "홈" 대신 와이어프레임 그대로의 환영 문구 "우리 조합은 지금"으로
  바꾸고(사이드바·바텀 내비게이션의 "홈" 라벨 자체는 그대로 둔다 —
  와이어프레임도 메뉴 버튼은 "홈", 페이지 제목은 다른 문구를 쓴다),
  날짜를 우상단 보조 텍스트로 옮겼다. 공지 배너는 종 아이콘(`IconBell`)
  + 양끝 정렬 레이아웃으로 다시 짰다. "최근 소식" 카드는 그동안
  활동·회의·결정·공유글을 전부 같은 모양(배지 하나 + 제목)으로
  보여줬는데, 공유글만큼은 `/posts` 목록과 같은 수준(활동단위 색
  배지·글 유형·요약 2줄·댓글 수)으로 보여주도록 `recentPosts` 조회에
  `body`·`_count.comments`를 추가했다 — 활동·회의·결정은 그만한 요약
  텍스트가 없어 기존의 단순한 줄 그대로 남겼다. 활동단위 목록에는
  chevron을, 이번 주 일정의 날짜 박스에는 요일을 추가했다.
- 고치는 과정에서 기존 버그 하나를 같이 발견해 고쳤다: `.post-row`가
  `<Link>`로 렌더링되는데 CSS가 `text-decoration`을 리셋하지 않아서
  제목·요약 줄에 브라우저 기본 밑줄이 그대로 남아 있었다 — `/posts`·
  `/org-units/[id]`에도 있던 문제라 `.post-row`에 `text-decoration:
  none`을 추가해 셋 다 같이 고쳤다.
- 검증: `npm run lint`, `next build` 통과. `npm run seed-social-feed`로
  채운 샘플 데이터로 로컬 서버 + Playwright 확인 — 데스크톱(1280px)·
  모바일(390px) 홈 화면 스크린샷에서 공유글 행이 와이어프레임처럼
  배지·요약·댓글 수까지 보이고 밑줄이 사라졌음을 확인, `/posts` 목록도
  같은 수정으로 밑줄이 없어지고 레이아웃이 그대로 유지됨을 확인.

## 역할 부여를 체크박스로(한 번에 여러 역할), 역할별 설명 추가

`PermissionGrant`는 원래도 계정 하나가 역할을 여러 개 동시에 가질 수
있는 구조였다(행을 여러 개 쌓으면 된다) — 다만 `/admin/roles`의 부여
폼이 역할을 한 번에 하나만 고르는 `<select>`라서, 겸임을 주려면 같은
계정·같은 범위로 폼을 여러 번 제출해야 했다. 그 제약을 없애고, 역할을
고를 때 그 역할이 어떤 성격이고 어떤 권한·책임을 갖는지 바로 보이게
했다.

- **체크박스 다중 선택**: `<select name="role">` 하나를 역할마다 체크박스
  하나씩(`name="roles"`, 같은 이름으로 여러 개 제출)로 바꿨다. API
  (`/api/admin/roles/grant`)는 `formData.getAll("roles")`로 선택된
  역할들을 받아 `permissionGrant.createMany`로 한 번에 만든다 — 범위
  (활동/기구)·시작일·종료일은 한 번 고르면 선택한 역할 전부에 똑같이
  적용된다. 하나도 고르지 않고 제출하면 `no_roles` 에러로 막는다.
- **역할별 설명(`ROLE_DESCRIPTIONS`, `role-labels.ts`)**: v0.1 §4.10
  권한표와 실제 코드의 역할별 권한 상수(`ACTIVITY_OPERATIONS_ROLES`,
  `DECISION_ROLES`, `FINANCE_ROLES` 등)를 근거로 8개 역할 각각의 성격·
  권한·책임을 한두 문장으로 적어 체크박스 옆에 보여준다. TOTP 2단계
  인증이 필수인 역할(`ELEVATED_ROLES` — 사무국·재무 담당자·이사회·
  위원회·시스템 관리자)에는 그 사실도 같이 적었다.
- 접근성: 체크박스+설명을 한 `<label>`로 감쌌더니 `jsx-a11y/
  label-has-associated-control`이 걸려서, 체크박스에 `id`를 주고
  `<label htmlFor>`로 명시적으로 연결하는 방식으로 바꿨다.
- 검증: `npm run lint`, `next build` 통과. 로컬 서버에 실제 POST 요청을
  보내 `roles=FINANCE&roles=BOARD`처럼 같은 이름으로 여러 값을 보내면
  한 번에 두 `PermissionGrant` 행이 같은 계정에 생성됨을 확인(원산지
  검증 미들웨어 때문에 `origin` 헤더를 같이 보내야 했다). Playwright로
  `/admin/roles` 화면에서 8개 역할 체크박스와 설명이 모두 보임을 확인.

## 분류·운영 화면 샘플 데이터 시드 스크립트 (`prisma/seed-demo-data.ts`)

`/menu`(전체 메뉴)에서 연결되는 화면들을 실제 로컬 DB로 훑어보니
분류 관리뿐 아니라 활동·상담·수요·공유 자원·결과물·회의·결정·
계약·청구·거래·지표까지 전부 비어 있었다(이전의 `seed-social-feed.ts`는
활동단위·공유글만 만들고 `Activity` 자체는 만든 적이 없었다). 화면
검토용으로 이 모두를 한 번에 채우는 스크립트를 추가했다 — 실제 운영
데이터가 아니라 가상의 예시다.

- **분류 관리**: `classification-labels.ts`에 실제로 쓰이는 8개 도메인
  (지역·전문영역·활동 서비스 분류·관계 유형·결과물 유형·활동 태그·
  기여 태그·회의)마다 3~5개씩, 총 31개 항목을 채운다.
- **활동 2건**: 하나는 일반 활동(지역아동센터 IT 교육 지원, 진행 중),
  하나는 `ACTIVITY_MEETING` 도메인 분류가 붙은 회의(1월 운영위원회,
  수행완료) — 회의로 분류해야만 결정을 연결할 수 있다는 기존 제약
  (FR-?, `Decision.activityId` 필수)을 그대로 따른다.
  결과물은 그 교육 활동에, 결정은 그 회의 활동에 실제로 연결했다.
- **상담·수요 2건·공유 자원 2건·결과물·지식 2건·회의에 딸린 결정
  2건과 업무 2건**: 자연키(제목/이름)로 존재를 먼저 확인해 중복
  생성을 막는다.
- **계약·청구**: 청구서는 작성자 본인이 승인할 수 없고 승인자는
  FINANCE/SYSTEM_ADMIN 역할이 있어야 한다는 기존 검증
  (`/api/contracts/[id]/invoices/create`)을 그대로 지킨다 — 스크립트를
  실행한 계정 말고 그 역할을 가진 다른 계정을 찾아 승인자로 쓰고,
  없으면 거짓으로 우회하지 않고 계약·청구 생성을 건너뛴다(그 사유를
  콘솔에 남긴다). 협력기관 역할의 `Subject`(type=ORGANIZATION)도
  하나 새로 만든다.
- **거래(입출금) 2건**: 배분(Allocation) 없이 미배분 상태로 둔다 —
  "배분" 자체는 별도 화면·흐름이라 이번 범위 밖.
  **지표·성과 2건**: 수작업 숫자 대신 `autoMetric`
  (`AVAILABLE_RESOURCE_COUNT`, `PARTNER_ORGANIZATION_COUNT`)을 지정해,
  기존 지표 자동 집계 기능(`computeAutoIndicatorValue`)이 실제로 계산한
  값으로 첫 측정값을 만든다 — 숫자를 꾸며내지 않고 방금 만든 자원·
  활동 데이터에서 그대로 뽑아낸 값이다.
- 두 번 실행해도 안전하다 — 분류는 (domain, code) 유일 제약으로,
  나머지는 제목·이름·코드 등 자연키로 존재를 먼저 확인한다.
- 사용법: `npm run seed-demo-data -- <계정 이메일>` (DATABASE_URL을
  원하는 환경에 맞춰 실행).
- 검증: `npx eslint .`, `npx tsc --noEmit` 통과. 로컬 DB에 두 번
  연달아 실행해 두 번째 실행이 전부 "이미 있음(건너뜀)"으로 찍힘을
  확인. Playwright로 분류 관리·상담·수요·공유 자원·결과물·지식·
  회의·결정(회의 1건·결정 2건·담당 업무 연결까지)·계약·청구·
  거래(입출금)·지표·성과·일정 달력 화면을 전부 스크린샷으로 확인 —
  모두 꾸며낸 빈 화면이 아니라 실제 데이터가 채워져 보임.

## 비밀번호 로그인 (`/login`, `/login/password-setup`, ADR-0002 확장)

R1부터 유일한 로그인 방식이던 이메일 로그인 링크를, 시스템 관리자
(`SYSTEM_ADMIN`)만 빼고 나머지 모든 역할은 이메일+비밀번호로 바꿨다 —
매번 메일함을 열어야 하는 번거로움을 없애되, 가장 강한 권한을 가진
역할은 기존 방식을 그대로 유지해 위험을 줄였다.

- **`Account.passwordHash`**(nullable): scrypt로 해시한 값만 저장한다
  (`src/lib/auth/password.ts` — `hashPassword`/`verifyPassword`, `salt:key`
  16진수 문자열 하나로). bcrypt 등 새 의존성을 더하지 않고 이 프로젝트가
  이미 쓰던 `node:crypto`만 쓴다(`crypto.ts`의 토큰 해시·TOTP 암호화와
  같은 원칙).
- **`/api/auth/login`**: 이메일로 먼저 그 계정이 `SYSTEM_ADMIN`인지
  본다(계정이 없으면 아닌 것으로 취급). 맞으면 비밀번호를 무시하고
  기존 로그인 링크 흐름 그대로(`requestLoginLink`) 보낸다. 아니면
  비밀번호를 확인하고(`attemptPasswordLogin`) 맞으면 그 자리에서
  세션을 만든다 — `ELEVATED_ROLES`(사무국·재무 담당자·이사회·위원회)는
  비밀번호 로그인 경로에서도 TOTP 2단계 인증을 그대로 요구한다(시스템
  관리자만 비밀번호 자체를 안 쓸 뿐, TOTP 요구사항은 바뀌지 않았다).
  계정이 없거나 비밀번호가 없거나 틀렸거나 — 셋 다 `invalid_credentials`
  라는 같은 에러로 돌려보내 이메일 존재 여부가 새지 않게 한다(기존
  로그인 링크의 "계정 없어도 성공한 것처럼 보이기"와 같은 원칙).
  `attemptPasswordLogin` 자신도 `SYSTEM_ADMIN`이면 거부한다 — 라우트의
  분기가 뚫려도 이중으로 막히게.
- **`PASSWORD_SETUP`**(`LoginTokenPurpose`에 추가): 비밀번호를 처음
  설정하거나(아직 아무 계정도 `passwordHash`가 없었다) 잊었을 때 쓰는
  이메일 링크. 기존 `LoginToken` 테이블·TTL(15분)·해시 저장 방식을
  그대로 재사용하고 `purpose`로만 구분한다 — 로그인 링크가 비밀번호
  설정에 쓰이거나 그 반대로 쓰이지 못하게. `/login/password-setup`은
  토큰 유무로 "이메일 입력" 폼과 "새 비밀번호 설정" 폼을 가른다(`/login`이
  토큰 유무로 화면을 가르는 것과 같은 패턴). 확정되면(`confirmPasswordSetup`)
  비밀번호 저장과 동시에 로그인까지 끝낸다(TOTP 분기 포함, `consumeLoginToken`과
  같은 후속 처리). `requestPasswordSetupLink`도 `SYSTEM_ADMIN` 계정에는
  조용히 아무 일도 하지 않는다(관리자가 쓸 일이 없는 기능이라 존재
  노출만 막아둔다).
  비밀번호는 10자 이상이어야 하고(`MIN_PASSWORD_LENGTH`), 설정·확인 두
  입력이 같아야 한다 — 틀리면 토큰은 그대로 살려둔 채 같은 링크로
  돌려보낸다(토큰을 낭비하지 않도록).
  속도 제한은 로그인 링크 요청과 분리된 버킷(`password_login`,
  `password_setup_request`)을 쓴다 — 비밀번호 시도는 메일 발송 비용이
  없어 무차별 대입 위험이 더 크다.
- 검증: `npx eslint .`, `npx tsc --noEmit`, `next build` 통과. 로컬
  서버에 실제 POST 요청을 보내 끝까지 확인 — (1) 비밀번호 미설정
  계정이 설정 링크로 비밀번호를 만들고 바로 로그인됨(일반 역할, TOTP
  불필요), (2) 같은 흐름을 `SECRETARIAT`+`FINANCE` 보유 계정으로 하면
  `needs_totp_setup`으로 빠짐, (3) 올바른 비밀번호로 재로그인 성공·
  틀린 비밀번호는 `invalid_credentials`, (4) 같은 계정에 `SYSTEM_ADMIN`을
  임시로 얹으면 비밀번호를 무시하고 로그인 링크 메일이 나감(관리자
  예외가 실제로 동작), (5) 비밀번호가 너무 짧음·두 입력 불일치·이미
  쓴 토큰 재사용을 각각 에러로 막음. Playwright로 `/login`(비밀번호
  입력칸 추가)·`/login/password-setup`(이메일 입력·새 비밀번호 설정
  두 화면)을 스크린샷으로 확인.
