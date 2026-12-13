export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextRequest, NextResponse } from "next/server";
import { requestPostRevalidation } from "@/lib/postRevalidation";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

export async function DELETE(req: NextRequest) {
  const body = await req.json();
  try {
    const result = await deleteTags(body);
    try {
      await requestPostRevalidation(String(body.post_id));
    } catch (error) {
      console.error("Remote post revalidation failed", error);
      return NextResponse.json(
        {
          error:
            "태그는 삭제됐지만 운영 서버 캐시 갱신에 실패했습니다. 환경변수와 운영 서버 상태를 확인해주세요.",
          saved: true,
        },
        { status: 502 },
      );
    }
    return NextResponse.json(createResponse("delete Tag", result));
  } catch (error) {
    return NextResponse.json({ error }, { status: 405 });
  }
}

async function deleteTags(body: TagsRequest.AddTags) {
  const tags = await prisma.post_Tag.deleteMany({
    where: {
      post_id: body.post_id,
      tag_id: body.tag_id,
    },
  });
  return tags;
}
