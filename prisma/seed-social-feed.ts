import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { nextDisplayId } from "../src/lib/display-id";

const prisma = new PrismaClient();

// 조합원 화면(홈·공유글·활동단위·열람 참여, FR-26~30/34) 와이어프레임
// 검토용 샘플 데이터. 활동단위 4개와 공유글 10개(소식 5 + 일정 5)를
// 만든다 — 내용은 실제 운영 데이터가 아니라 화면 검토를 위한 가상의
// 예시다. 두 번 실행해도 안전하도록 단위는 이름으로, 글은
// (단위, 제목)으로 존재를 먼저 확인한다.
//
// 사용법: npx tsx prisma/seed-social-feed.ts <작성자로 지정할 계정 이메일>
// DATABASE_URL을 원하는 환경(로컬 개발 DB 또는 운영 DB)으로 맞춰 실행한다.
async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("사용법: npx tsx prisma/seed-social-feed.ts <작성자 계정 이메일>");
    process.exit(1);
  }
  const normalizedEmail = email.trim().toLowerCase();
  const author = await prisma.account.findUnique({ where: { email: normalizedEmail } });
  if (!author) {
    console.error(`계정을 찾을 수 없습니다: ${normalizedEmail} (먼저 초대를 수락해 계정을 만드세요)`);
    process.exit(1);
  }

  const unitDefs = [
    { name: "이사회·임원", region: null as string | null },
    { name: "사무국", region: null as string | null },
    { name: "하드웨어 분과", region: null as string | null },
    { name: "집중협력사업", region: null as string | null },
  ];

  const unitIdByName = new Map<string, string>();
  for (const def of unitDefs) {
    let subject = await prisma.subject.findFirst({
      where: { type: "ORG_UNIT", name: def.name, archivedAt: null },
      select: { id: true },
    });
    if (!subject) {
      subject = await prisma.$transaction(async (tx) => {
        const displayId = await nextDisplayId(tx, "SUB");
        return tx.subject.create({
          data: {
            displayId,
            type: "ORG_UNIT",
            name: def.name,
            region: def.region,
            visibility: "MEMBER",
            status: "ACTIVE",
            responsibleAccountId: author.id,
            createdBy: author.id,
          },
          select: { id: true },
        });
      });
      console.log(`활동단위 생성: ${def.name}`);
    } else {
      console.log(`활동단위 이미 있음(건너뜀): ${def.name}`);
    }
    unitIdByName.set(def.name, subject.id);

    const now = new Date();
    const existingGrant = await prisma.permissionGrant.findFirst({
      where: {
        accountId: author.id,
        scopeType: "ORG_UNIT",
        scopeId: subject.id,
        OR: [{ endDate: null }, { endDate: { gte: now } }],
      },
    });
    if (!existingGrant) {
      await prisma.permissionGrant.create({
        data: {
          accountId: author.id,
          role: "MEMBER",
          scopeType: "ORG_UNIT",
          scopeId: subject.id,
          grantedByAccountId: author.id,
        },
      });
    }
  }

  const board = unitIdByName.get("이사회·임원")!;
  const office = unitIdByName.get("사무국")!;
  const hw = unitIdByName.get("하드웨어 분과")!;
  const project = unitIdByName.get("집중협력사업")!;

  const posts = [
    {
      unit: board,
      kind: "DECISION_SUMMARY" as const,
      title: "2027년 조합 운영 방향을 논의했습니다",
      body: [
        "지난해 활동을 함께 돌아보고 새해에 집중할 운영 과제를 논의했습니다.",
        "우선 집중협력사업의 진행 과정과 주요 결정 사항을 조합원에게 더 쉽게 알릴 수 있도록 하려 합니다.",
        "논의한 내용을 조합원 활동공간에도 꾸준히 남기겠습니다.",
        "",
        "앞으로의 계획: 1월 중 운영 방향을 구체화하고 총회 준비 과정에서 공유할 예정입니다.",
      ].join("\n"),
      occurredAt: new Date("2026-12-29T00:00:00Z"),
      publishedAt: new Date("2027-01-02T00:00:00Z"),
    },
    {
      unit: hw,
      kind: "ACTIVITY_NEWS" as const,
      title: "하드웨어 분과 정리 및 활동 계획",
      body: [
        "분과에서 보유 장비와 기술 지원 경험을 살펴보고 다음 활동 주제를 정리했습니다.",
        "조합원이 가진 장비 활용 경험과 관심 분야도 앞으로 함께 나누면 좋겠습니다.",
        "",
        "앞으로의 계획: 1월 분과 모임에서 세부 진행 방식을 논의합니다.",
      ].join("\n"),
      occurredAt: new Date("2026-12-30T00:00:00Z"),
      publishedAt: new Date("2027-01-01T00:00:00Z"),
    },
    {
      unit: office,
      kind: "NOTICE" as const,
      title: "1월 총회준비위원회 일정 안내",
      body: [
        "1월 총회준비위원회에서 지난 활동을 돌아보고 2027년 사업 방향을 논의합니다.",
        "준비 과정에서 정리되는 내용은 순차적으로 공유할 계획입니다.",
        "",
        "앞으로의 계획: 1월 9일 총회준비위원회 워크숍이 열립니다.",
      ].join("\n"),
      occurredAt: null,
      publishedAt: new Date("2027-01-01T00:00:00Z"),
    },
    {
      unit: project,
      kind: "PROGRESS" as const,
      title: "집중협력사업의 새해 실험 과제",
      body: [
        "집중협력사업을 수행하며 발견한 여러 과제를 정리했습니다.",
        "새로운 사업 모델은 작은 규모로 검증하고 결과를 공유하는 방식으로 이어가려 합니다.",
        "",
        "앞으로의 계획: 후속 논의와 실험 결과를 정리해 공유합니다.",
      ].join("\n"),
      occurredAt: new Date("2026-12-28T00:00:00Z"),
      publishedAt: new Date("2026-12-30T00:00:00Z"),
    },
    {
      unit: office,
      kind: "NOTICE" as const,
      title: "조합원 활동공간을 시작합니다",
      body: [
        "조합원 활동공간은 조합에서 어떤 일을 하고 있는지 편하게 알아가는 곳입니다.",
        "소식을 읽는 것도 조합에 관심을 두는 소중한 참여입니다. 여유가 있다면 댓글로 의견을 남겨주세요.",
        "",
        "앞으로의 계획: 사용 경험을 바탕으로 화면을 점차 개선합니다.",
      ].join("\n"),
      occurredAt: null,
      publishedAt: new Date("2026-12-28T00:00:00Z"),
    },
  ];

  const events = [
    {
      unit: board,
      title: "임원 새해 운영 논의",
      body: "2027년 운영 과제와 진행 상황을 공유합니다.\n장소·참여 방법: 온라인",
      startsAt: new Date("2027-01-05T10:00:00Z"),
      endsAt: null as Date | null,
      location: "온라인",
    },
    {
      unit: hw,
      title: "하드웨어 분과 모임",
      body: "장비 점검 및 분과 활동을 논의합니다.\n장소·참여 방법: 강서 거점",
      startsAt: new Date("2027-01-07T10:30:00Z"),
      endsAt: null,
      location: "강서 거점",
    },
    {
      unit: office,
      title: "총회준비위원회 워크숍",
      body: "사업 평가와 새해 사업 방향을 논의합니다.",
      startsAt: new Date("2027-01-09T05:00:00Z"),
      endsAt: new Date("2027-01-09T09:00:00Z"),
      location: "예시 장소",
    },
    {
      unit: project,
      title: "집중협력사업 실무 논의",
      body: "실험 과제와 진행 방식을 점검합니다.\n장소·참여 방법: 온라인",
      startsAt: new Date("2027-01-13T06:00:00Z"),
      endsAt: null,
      location: "온라인",
    },
    {
      unit: office,
      title: "총회준비위원회 회의",
      body: "총회 준비 현황을 확인합니다.",
      startsAt: new Date("2027-01-27T10:00:00Z"),
      endsAt: null,
      location: "예시 장소",
    },
  ];

  for (const p of posts) {
    const existing = await prisma.memberPost.findFirst({
      where: { organizationSubjectId: p.unit, title: p.title },
    });
    if (existing) {
      console.log(`공유글 이미 있음(건너뜀): ${p.title}`);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "POST");
      await tx.memberPost.create({
        data: {
          displayId,
          kind: p.kind,
          organizationSubjectId: p.unit,
          title: p.title,
          body: p.body,
          occurredAt: p.occurredAt,
          audience: "MEMBER",
          publicationState: "PUBLISHED",
          publishedAt: p.publishedAt,
          authorAccountId: author.id,
        },
      });
    });
    console.log(`공유글 생성: ${p.title}`);
  }

  for (const e of events) {
    const existing = await prisma.memberPost.findFirst({
      where: { organizationSubjectId: e.unit, title: e.title },
    });
    if (existing) {
      console.log(`일정 이미 있음(건너뜀): ${e.title}`);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "POST");
      await tx.memberPost.create({
        data: {
          displayId,
          kind: "EVENT",
          organizationSubjectId: e.unit,
          title: e.title,
          body: e.body,
          startsAt: e.startsAt,
          endsAt: e.endsAt,
          allDay: false,
          eventStatus: "SCHEDULED",
          location: e.location,
          audience: "MEMBER",
          publicationState: "PUBLISHED",
          publishedAt: e.startsAt,
          authorAccountId: author.id,
        },
      });
    });
    console.log(`일정 생성: ${e.title}`);
  }

  console.log("완료. /posts, /org-units, /calendar, 홈에서 확인할 수 있습니다.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
