export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextRequest, NextResponse } from "next/server";
import { requestPostRevalidation } from "@/lib/postRevalidation";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

/**
 * @swagger
 * /api/tags/addtags:
 *   post:
 *     description: Add tag
 *     requestBody:
 *        required: true
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                post_id:
 *                  type: number
 *                  example: 999
 *                tag_id:
 *                  type: number
 *                  example: 999
 */
export async function POST(req: NextRequest) {
  const body = await req.json();
  try {
    const tag = await addTags(body);
    try {
      await requestPostRevalidation(String(body.post_id));
    } catch (error) {
      console.error("Remote post revalidation failed", error);
      return NextResponse.json(
        {
          error:
            "태그는 저장됐지만 운영 서버 캐시 갱신에 실패했습니다. 환경변수와 운영 서버 상태를 확인해주세요.",
          saved: true,
        },
        { status: 502 },
      );
    }
    return NextResponse.json(createResponse("Add Tag", tag));
  } catch (error) {
    return NextResponse.json({ error }, { status: 405 });
  }
}

async function addTags(body: TagsRequest.AddTags) {
  const tags = await prisma.post_Tag.create({
    data: {
      post_id: body.post_id,
      tag_id: body.tag_id,
    },
  });
  return tags;
}
