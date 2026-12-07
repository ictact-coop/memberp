import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getActiveSession } from "@/lib/auth/session";
import { DELIVERABLE_ROLES, hasAnyRole } from "@/lib/auth/roles";
import {
  ATTACHMENT_MAX_SIZE_BYTES,
  generateAttachmentFileKey,
  isAllowedAttachmentMimeType,
  saveAttachmentFile,
} from "@/lib/attachment-storage";

// 결과물 실제 파일 첨부 — 활동 첨부(ADR-0004)와 같은 저장 방식. 결과물은
// Activity.managerAccountId 같은 "담당자 1명" 필드가 없어(등록·공개범위
// 결정 모두 DELIVERABLE_ROLES 보유자 몫이다), 첨부 권한도 그대로
// DELIVERABLE_ROLES로 맞춘다. 보관(archivedAt)된 결과물에는 추가할 수 없다.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const active = await getActiveSession();
  if (!active) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  const { id } = await params;
  const deliverable = await prisma.deliverable.findUnique({ where: { id } });
  if (!deliverable) {
    return NextResponse.redirect(new URL("/deliverables", request.url));
  }
  if (!(await hasAnyRole(active.account.id, DELIVERABLE_ROLES))) {
    return NextResponse.redirect(new URL(`/deliverables/${id}?error=forbidden`, request.url));
  }
  if (deliverable.archivedAt) {
    return NextResponse.redirect(new URL(`/deliverables/${id}?error=locked`, request.url));
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.redirect(new URL(`/deliverables/${id}?error=attachment_required`, request.url));
  }
  if (file.size > ATTACHMENT_MAX_SIZE_BYTES) {
    return NextResponse.redirect(new URL(`/deliverables/${id}?error=attachment_too_large`, request.url));
  }
  if (!isAllowedAttachmentMimeType(file.type)) {
    return NextResponse.redirect(new URL(`/deliverables/${id}?error=attachment_type`, request.url));
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const fileKey = generateAttachmentFileKey(file.name);
  await saveAttachmentFile(fileKey, buffer);

  await prisma.attachment.create({
    data: {
      entityType: "DELIVERABLE",
      entityId: deliverable.id,
      fileKey,
      fileName: file.name.slice(0, 255),
      mimeType: file.type,
      sizeBytes: buffer.length,
      visibility: "RESTRICTED",
      uploadedByAccountId: active.account.id,
    },
  });

  return NextResponse.redirect(new URL(`/deliverables/${id}`, request.url));
}
