import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { nextDisplayId } from "../src/lib/display-id";
import type { ClassificationDomain } from "../src/lib/classification-labels";

const prisma = new PrismaClient();

// /menu에서 연결되는 화면들 중 아직 완전히 비어 있는 화면(상담·수요, 공유
// 자원, 결과물·지식, 회의·결정, 계약·청구, 입출금·배분, 지표·성과)에
// 화면당 2건씩 가상의 예시 데이터를 넣는다. 분류 관리(Classification)는
// 8개 도메인 각각에 실제로 쓸 만한 참고값을 몇 개씩 채운다 — 둘 다 실제
// 운영 데이터가 아니라 화면 검토용 예시다.
//
// 두 번 실행해도 안전하도록 분류는 (domain, code) 유일 제약으로, 나머지는
// 제목·코드 등 자연키로 존재를 먼저 확인한다.
//
// 사용법: npx tsx prisma/seed-demo-data.ts <작성자로 지정할 계정 이메일>
// DATABASE_URL을 원하는 환경(로컬 개발 DB 또는 운영 DB)으로 맞춰 실행한다.
async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("사용법: npx tsx prisma/seed-demo-data.ts <작성자 계정 이메일>");
    process.exit(1);
  }
  const normalizedEmail = email.trim().toLowerCase();
  const author = await prisma.account.findUnique({ where: { email: normalizedEmail } });
  if (!author) {
    console.error(`계정을 찾을 수 없습니다: ${normalizedEmail} (먼저 초대를 수락해 계정을 만드세요)`);
    process.exit(1);
  }
  const authorId = author.id;

  // --- 1) 분류 관리 샘플 ---
  const classificationDefs: { domain: ClassificationDomain; code: string; label: string }[] = [
    { domain: "REGION", code: "SEOUL", label: "서울" },
    { domain: "REGION", code: "GYEONGGI", label: "경기" },
    { domain: "REGION", code: "INCHEON", label: "인천" },
    { domain: "REGION", code: "NATIONWIDE", label: "전국" },
    { domain: "EXPERTISE", code: "WEB_DEV", label: "웹 개발" },
    { domain: "EXPERTISE", code: "DATA", label: "데이터 분석" },
    { domain: "EXPERTISE", code: "HW_IOT", label: "하드웨어·IoT" },
    { domain: "EXPERTISE", code: "SECURITY", label: "보안" },
    { domain: "EXPERTISE", code: "DESIGN_UX", label: "디자인·UX" },
    { domain: "ACTIVITY_SERVICE", code: "EDUCATION", label: "교육" },
    { domain: "ACTIVITY_SERVICE", code: "TECH_SUPPORT", label: "기술지원" },
    { domain: "ACTIVITY_SERVICE", code: "CONSULTING", label: "컨설팅" },
    { domain: "ACTIVITY_SERVICE", code: "GROUP_PURCHASE", label: "공동구매" },
    { domain: "RELATIONSHIP_TYPE", code: "PARTNER_ORG", label: "협력기관" },
    { domain: "RELATIONSHIP_TYPE", code: "SUPPLIER", label: "공급자" },
    { domain: "RELATIONSHIP_TYPE", code: "CLIENT", label: "고객" },
    { domain: "RELATIONSHIP_TYPE", code: "SPONSOR", label: "후원기관" },
    { domain: "DELIVERABLE_TYPE", code: "REPORT", label: "보고서" },
    { domain: "DELIVERABLE_TYPE", code: "SOURCE_CODE", label: "코드·소스" },
    { domain: "DELIVERABLE_TYPE", code: "EDU_MATERIAL", label: "교육자료" },
    { domain: "DELIVERABLE_TYPE", code: "MANUAL", label: "매뉴얼" },
    { domain: "ACTIVITY_TAG", code: "OPEN_SOURCE", label: "오픈소스" },
    { domain: "ACTIVITY_TAG", code: "ACCESSIBILITY", label: "접근성" },
    { domain: "ACTIVITY_TAG", code: "SOCIAL_ECONOMY", label: "사회적경제" },
    { domain: "ACTIVITY_TAG", code: "LOCAL_FOCUS", label: "지역특화" },
    { domain: "CONTRIBUTION_TAG", code: "PLANNING", label: "기획" },
    { domain: "CONTRIBUTION_TAG", code: "DEVELOPMENT", label: "개발" },
    { domain: "CONTRIBUTION_TAG", code: "DESIGN", label: "디자인" },
    { domain: "CONTRIBUTION_TAG", code: "OPS_SUPPORT", label: "운영지원" },
    { domain: "ACTIVITY_MEETING", code: "BOARD_MEETING", label: "이사회" },
    { domain: "ACTIVITY_MEETING", code: "STEERING_COMMITTEE", label: "운영위원회" },
    { domain: "ACTIVITY_MEETING", code: "DEPT_MEETING", label: "분과모임" },
  ];

  const classificationIdByKey = new Map<string, string>();
  for (const def of classificationDefs) {
    const existing = await prisma.classification.findUnique({
      where: { domain_code: { domain: def.domain, code: def.code } },
    });
    if (existing) {
      console.log(`분류 이미 있음(건너뜀): [${def.domain}] ${def.label}`);
      classificationIdByKey.set(`${def.domain}:${def.code}`, existing.id);
      continue;
    }
    const created = await prisma.classification.create({
      data: { domain: def.domain, code: def.code, label: def.label, active: true },
    });
    classificationIdByKey.set(`${def.domain}:${def.code}`, created.id);
    console.log(`분류 생성: [${def.domain}] ${def.label}`);
  }

  // --- 2) 활동 샘플 2건(하나는 회의로 분류) ---
  const orgUnitByName = new Map<string, string>();
  for (const name of ["이사회·임원", "사무국", "하드웨어 분과", "집중협력사업"]) {
    const subject = await prisma.subject.findFirst({
      where: { type: "ORG_UNIT", name, archivedAt: null },
      select: { id: true },
    });
    if (subject) orgUnitByName.set(name, subject.id);
  }
  const boardUnitId = orgUnitByName.get("이사회·임원") ?? null;
  const hwUnitId = orgUnitByName.get("하드웨어 분과") ?? null;

  async function ensureActivity(def: {
    title: string;
    purpose: string;
    status: "IN_PROGRESS" | "COMPLETED";
    missions: ("CONSUMER_GROWTH" | "PRODUCER_SUSTAINABILITY" | "SHARED_RESOURCE_EXPANSION")[];
    organizerSubjectId: string | null;
    plannedStartDate: Date;
    plannedEndDate: Date | null;
    classificationKeys: string[];
  }): Promise<string> {
    const existing = await prisma.activity.findFirst({
      where: { title: def.title, archivedAt: null },
      select: { id: true },
    });
    if (existing) {
      console.log(`활동 이미 있음(건너뜀): ${def.title}`);
      return existing.id;
    }
    const id = await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "ACT");
      const activity = await tx.activity.create({
        data: {
          displayId,
          title: def.title,
          managementType: "ORG_ACTIVITY",
          purpose: def.purpose,
          missions: def.missions,
          managerAccountId: authorId,
          organizerSubjectId: def.organizerSubjectId,
          status: def.status,
          visibility: "MEMBER",
          plannedStartDate: def.plannedStartDate,
          plannedEndDate: def.plannedEndDate,
          createdBy: authorId,
        },
      });
      for (const key of def.classificationKeys) {
        const classificationId = classificationIdByKey.get(key);
        if (classificationId) {
          await tx.activityClassification.create({
            data: { activityId: activity.id, classificationId },
          });
        }
      }
      return activity.id;
    });
    console.log(`활동 생성: ${def.title}`);
    return id;
  }

  const educationActivityId = await ensureActivity({
    title: "지역아동센터 IT 교육 지원",
    purpose: "지역아동센터 아동 대상 기초 코딩·컴퓨터 활용 교육을 지원한다.",
    status: "IN_PROGRESS",
    missions: ["CONSUMER_GROWTH"],
    organizerSubjectId: hwUnitId,
    plannedStartDate: new Date("2027-01-10T00:00:00.000Z"),
    plannedEndDate: new Date("2027-02-20T00:00:00.000Z"),
    classificationKeys: ["ACTIVITY_SERVICE:EDUCATION", "ACTIVITY_TAG:ACCESSIBILITY"],
  });

  const meetingActivityId = await ensureActivity({
    title: "1월 운영위원회",
    purpose: "1월 운영 현황을 점검하고 주요 안건을 의결한다.",
    status: "COMPLETED",
    missions: [],
    organizerSubjectId: boardUnitId,
    plannedStartDate: new Date("2027-01-08T00:00:00.000Z"),
    plannedEndDate: new Date("2027-01-08T00:00:00.000Z"),
    classificationKeys: ["ACTIVITY_MEETING:STEERING_COMMITTEE"],
  });

  // --- 3) 상담·수요 2건 ---
  const needDefs = [
    {
      title: "소규모 협동조합 홈페이지 제작 문의",
      content: "지역 생협에서 조합원 소식·후원 결제 기능이 있는 홈페이지 제작을 문의했습니다.",
      channel: "EMAIL" as const,
      status: "RECEIVED" as const,
    },
    {
      title: "노후 PC 기증 요청",
      content: "지역 청소년센터에서 교육용으로 쓸 노후 PC 기증을 요청했습니다.",
      channel: "PUBLIC_CALL" as const,
      status: "REVIEWING" as const,
    },
  ];
  for (const def of needDefs) {
    const existing = await prisma.need.findFirst({ where: { title: def.title, archivedAt: null } });
    if (existing) {
      console.log(`상담·수요 이미 있음(건너뜀): ${def.title}`);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "NEED");
      await tx.need.create({
        data: {
          displayId,
          title: def.title,
          content: def.content,
          channel: def.channel,
          receivedAt: new Date("2027-01-01T00:00:00.000Z"),
          status: def.status,
          assigneeAccountId: authorId,
          visibility: "MEMBER",
          createdBy: authorId,
        },
      });
    });
    console.log(`상담·수요 생성: ${def.title}`);
  }

  // --- 4) 공유 자원 2건 ---
  const resourceDefs: {
    name: string;
    description: string;
    status: "AVAILABLE" | "LENT";
    currentHolderSubjectId: string | null;
    expectedReturnDate: Date | null;
  }[] = [
    {
      name: "노트북(ThinkPad, 5대)",
      description: "교육·행사용으로 공유하는 노트북 5대.",
      status: "AVAILABLE",
      currentHolderSubjectId: null,
      expectedReturnDate: null,
    },
    {
      name: "빔프로젝터",
      description: "소규모 교육·발표용 빔프로젝터.",
      status: "LENT",
      currentHolderSubjectId: hwUnitId,
      expectedReturnDate: new Date("2027-02-01T00:00:00.000Z"),
    },
  ];
  for (const def of resourceDefs) {
    const existing = await prisma.resource.findFirst({ where: { name: def.name } });
    if (existing) {
      console.log(`공유 자원 이미 있음(건너뜀): ${def.name}`);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "RES");
      await tx.resource.create({
        data: {
          displayId,
          name: def.name,
          description: def.description,
          status: def.status,
          currentHolderSubjectId: def.currentHolderSubjectId,
          expectedReturnDate: def.expectedReturnDate,
          acquiredAt: new Date("2026-06-01T00:00:00.000Z"),
          createdBy: authorId,
        },
      });
    });
    console.log(`공유 자원 생성: ${def.name}`);
  }

  // --- 5) 결과물·지식 2건 ---
  const eduMaterialTypeId = classificationIdByKey.get("DELIVERABLE_TYPE:EDU_MATERIAL");
  const reportTypeId = classificationIdByKey.get("DELIVERABLE_TYPE:REPORT");
  const deliverableDefs = [
    {
      title: "기초 코딩 교육 커리큘럼 v1",
      typeClassificationId: eduMaterialTypeId,
      version: "v1",
      description: "지역아동센터 IT 교육 지원 활동에서 쓴 8주 커리큘럼.",
    },
    {
      title: "IT 교육 지원 활동 보고서(2027년 1월)",
      typeClassificationId: reportTypeId,
      version: "2027-01",
      description: "1월 진행 현황과 참여 인원을 정리한 보고서.",
    },
  ];
  for (const def of deliverableDefs) {
    if (!def.typeClassificationId || !hwUnitId) {
      console.log(`결과물·지식 건너뜀(분류·활동단위 준비 안 됨): ${def.title}`);
      continue;
    }
    const existing = await prisma.deliverable.findFirst({ where: { title: def.title, archivedAt: null } });
    if (existing) {
      console.log(`결과물·지식 이미 있음(건너뜀): ${def.title}`);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "DLV");
      await tx.deliverable.create({
        data: {
          displayId,
          title: def.title,
          typeClassificationId: def.typeClassificationId!,
          authorSubjectId: hwUnitId,
          activityId: educationActivityId,
          version: def.version,
          description: def.description,
          visibility: "MEMBER",
          createdBy: authorId,
        },
      });
    });
    console.log(`결과물·지식 생성: ${def.title}`);
  }

  // --- 6) 회의·결정 2건 + 딸린 업무 2건 ---
  const decisionDefs = [
    {
      agenda: "2027년 사업계획 승인",
      resolution: "2027년 사업계획(안)을 원안대로 승인한다.",
      basis: "1월 운영위원회 안건 1호",
    },
    {
      agenda: "신규 협력기관 MOU 체결의 건",
      resolution: "신규 협력기관과의 업무협약(MOU) 체결을 승인한다.",
      basis: "1월 운영위원회 안건 2호",
    },
  ];
  const decisionIds: string[] = [];
  for (const def of decisionDefs) {
    const existing = await prisma.decision.findFirst({ where: { agenda: def.agenda, archivedAt: null } });
    if (existing) {
      console.log(`회의·결정 이미 있음(건너뜀): ${def.agenda}`);
      decisionIds.push(existing.id);
      continue;
    }
    const id = await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "DEC");
      const decision = await tx.decision.create({
        data: {
          displayId,
          agenda: def.agenda,
          resolution: def.resolution,
          basis: def.basis,
          decisionBodySubjectId: boardUnitId,
          decidedAt: new Date("2027-01-08T00:00:00.000Z"),
          activityId: meetingActivityId,
          createdBy: authorId,
        },
      });
      return decision.id;
    });
    decisionIds.push(id);
    console.log(`회의·결정 생성: ${def.agenda}`);
  }

  const taskDefs = [
    { title: "MOU 초안 작성", decisionId: decisionIds[1] ?? null, activityId: null, dueDate: new Date("2027-01-20T00:00:00.000Z") },
    { title: "교육 커리큘럼 중간 점검", decisionId: null, activityId: educationActivityId, dueDate: new Date("2027-02-01T00:00:00.000Z") },
  ];
  for (const def of taskDefs) {
    const existing = await prisma.task.findFirst({ where: { title: def.title } });
    if (existing) {
      console.log(`업무 이미 있음(건너뜀): ${def.title}`);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "TASK");
      await tx.task.create({
        data: {
          displayId,
          title: def.title,
          decisionId: def.decisionId,
          activityId: def.activityId,
          assigneeAccountId: authorId,
          dueDate: def.dueDate,
          status: "OPEN",
        },
      });
    });
    console.log(`업무 생성: ${def.title}`);
  }

  // --- 7) 계약·청구 2건, 입출금·배분 2건 ---
  // 청구서는 작성자 본인이 승인할 수 없고(preparedBy != approver), 승인자는
  // FINANCE/SYSTEM_ADMIN 역할을 가진 계정이어야 한다(/api/contracts/[id]/invoices/create
  // 참고). 그런 계정이 없으면(이 스크립트를 실행한 계정 혼자뿐인 경우 등)
  // 계약·청구는 건너뛴다 — 거짓으로 검증을 우회해 만들지 않는다.
  const now = new Date();
  const financeGrant = await prisma.permissionGrant.findFirst({
    where: {
      role: { in: ["FINANCE", "SYSTEM_ADMIN"] },
      accountId: { not: authorId },
      startDate: { lte: now },
      OR: [{ endDate: null }, { endDate: { gte: now } }],
    },
    select: { accountId: true },
  });

  if (!financeGrant) {
    console.log("계약·청구 건너뜀: 작성자 본인 말고 FINANCE/SYSTEM_ADMIN 역할을 가진 다른 계정이 없습니다.");
  } else {
    const approverAccountId = financeGrant.accountId;
    let partnerOrgId = (
      await prisma.subject.findFirst({ where: { type: "ORGANIZATION", name: "그린IT사회적협동조합", archivedAt: null } })
    )?.id;
    if (!partnerOrgId) {
      partnerOrgId = await prisma.$transaction(async (tx) => {
        const displayId = await nextDisplayId(tx, "SUB");
        const subject = await tx.subject.create({
          data: {
            displayId,
            type: "ORGANIZATION",
            name: "그린IT사회적협동조합",
            visibility: "MEMBER",
            status: "ACTIVE",
            createdBy: authorId,
          },
        });
        return subject.id;
      });
      console.log("협력기관(계약 상대방) 생성: 그린IT사회적협동조합");
    } else {
      console.log("협력기관(계약 상대방) 이미 있음(건너뜀): 그린IT사회적협동조합");
    }

    const contractDefs = [
      { title: "IT 교육 위탁 계약", contractAmount: "3000000", activityId: educationActivityId },
      { title: "하드웨어 유지보수 계약", contractAmount: "1200000", activityId: null },
    ];
    for (const def of contractDefs) {
      const existing = await prisma.contract.findFirst({ where: { title: def.title } });
      if (existing) {
        console.log(`계약 이미 있음(건너뜀): ${def.title}`);
        continue;
      }
      await prisma.$transaction(async (tx) => {
        const contractDisplayId = await nextDisplayId(tx, "CTR");
        const contract = await tx.contract.create({
          data: {
            displayId: contractDisplayId,
            counterpartSubjectId: partnerOrgId!,
            activityId: def.activityId,
            title: def.title,
            contractAmount: def.contractAmount,
            startDate: new Date("2027-01-05T00:00:00.000Z"),
            createdBy: authorId,
          },
        });
        const invoiceDisplayId = await nextDisplayId(tx, "INV");
        await tx.invoice.create({
          data: {
            displayId: invoiceDisplayId,
            contractId: contract.id,
            amount: def.contractAmount,
            dueDate: new Date("2027-02-10T00:00:00.000Z"),
            status: "PENDING_APPROVAL",
            preparedByAccountId: authorId,
            approverAccountId,
            createdBy: authorId,
          },
        });
      });
      console.log(`계약·청구 생성: ${def.title}`);
    }
  }

  const transactionDefs = [
    {
      direction: "INCOMING" as const,
      amount: "3000000",
      method: "계좌이체",
      note: "IT 교육 위탁 계약 1차 지급",
      externalReference: "TXN-DEMO-INCOMING-1",
    },
    {
      direction: "OUTGOING" as const,
      amount: "450000",
      method: "카드",
      note: "교육 자료 인쇄·소모품 구입",
      externalReference: "TXN-DEMO-OUTGOING-1",
    },
  ];
  for (const def of transactionDefs) {
    const existing = await prisma.transaction.findFirst({ where: { externalReference: def.externalReference } });
    if (existing) {
      console.log(`거래 이미 있음(건너뜀): ${def.note}`);
      continue;
    }
    await prisma.$transaction(async (tx) => {
      const displayId = await nextDisplayId(tx, "TXN");
      await tx.transaction.create({
        data: {
          displayId,
          direction: def.direction,
          amount: def.amount,
          occurredAt: new Date("2027-01-15T00:00:00.000Z"),
          method: def.method,
          externalReference: def.externalReference,
          note: def.note,
          createdBy: authorId,
        },
      });
    });
    console.log(`거래 생성: ${def.note}`);
  }

  // --- 8) 지표·성과 2건(자동 집계 연결) ---
  const { computeAutoIndicatorValue } = await import("../src/lib/indicator-auto-metrics");
  const indicatorDefs = [
    {
      code: "AVAILABLE_RESOURCE_COUNT",
      name: "자원 가용성",
      formula: "지금 기준 사용 가능 상태(AVAILABLE)인 공유 자원 수",
      unit: "개",
      autoMetric: "AVAILABLE_RESOURCE_COUNT" as const,
    },
    {
      code: "PARTNER_ORGANIZATION_COUNT",
      name: "협력단체 수",
      formula: "기간 내 공동 활동이 확인된 단체(중복 제거) 수",
      unit: "곳",
      autoMetric: "PARTNER_ORGANIZATION_COUNT" as const,
    },
  ];
  for (const def of indicatorDefs) {
    let definition = await prisma.indicatorDefinition.findUnique({ where: { code: def.code } });
    if (!definition) {
      definition = await prisma.indicatorDefinition.create({
        data: {
          code: def.code,
          name: def.name,
          formula: def.formula,
          unit: def.unit,
          autoMetric: def.autoMetric,
          createdBy: authorId,
        },
      });
      console.log(`지표 정의 생성: ${def.name}`);
    } else {
      console.log(`지표 정의 이미 있음(건너뜀): ${def.name}`);
    }

    const periodStart = new Date("2027-01-01T00:00:00.000Z");
    const periodEnd = new Date("2027-01-31T23:59:59.999Z");
    const existingMeasurement = await prisma.indicatorMeasurement.findFirst({
      where: { definitionId: definition.id, periodStart, periodEnd },
    });
    if (existingMeasurement) {
      console.log(`측정값 이미 있음(건너뜀): ${def.name}`);
      continue;
    }
    try {
      const value = await computeAutoIndicatorValue(def.autoMetric, periodStart, periodEnd);
      await prisma.$transaction(async (tx) => {
        const displayId = await nextDisplayId(tx, "IND");
        await tx.indicatorMeasurement.create({
          data: {
            displayId,
            definitionId: definition!.id,
            periodStart,
            periodEnd,
            value,
            evidenceLevel: "EXTERNAL_RECORD",
            formulaSnapshot: definition!.formula,
            unitSnapshot: definition!.unit,
            createdBy: authorId,
          },
        });
      });
      console.log(`측정값 생성: ${def.name} = ${value}${def.unit}`);
    } catch (err) {
      console.log(`측정값 건너뜀(계산 불가): ${def.name} (${(err as Error).message})`);
    }
  }

  console.log("완료. /admin/classifications, /needs, /resources, /deliverables, /decisions, /contracts, /transactions, /indicators에서 확인할 수 있습니다.");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
