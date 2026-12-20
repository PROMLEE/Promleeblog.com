export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextRequest, NextResponse } from "next/server";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

/**
 * @swagger
 * /api/post/view:
 *   patch:
 *     description: Patch Post View
 *     requestBody:
 *        required: true
 *        content:
 *          application/json:
 *            schema:
 *              type: object
 *              properties:
 *                post_id:
 *                  type: number
 *                  example: 1
 *     responses:
 *       200:
 *         description: Patch Post ViewCount + 1
 *         content:
 *           /:
 *             example:
 *               status: 200
 *               success: true
 *               data: null
 *               message: "Post ViewCount + 1"
 *       405:
 *         description: Post not found
 */
export async function PATCH(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const raw = (body as { post_id?: unknown } | null)?.post_id;
  let normalized: string | null = null;
  if (typeof raw === "number" && Number.isSafeInteger(raw) && raw > 0) {
    normalized = String(raw);
  } else if (typeof raw === "string" && /^[1-9]\d*$/.test(raw)) {
    normalized = raw;
  }
  if (!normalized) {
    return NextResponse.json({ error: "Invalid post_id" }, { status: 400 });
  }

  const postId = BigInt(normalized);
  try {
    const updated = await prisma.$executeRaw`
      UPDATE "Post"
      SET "view" = COALESCE("view", 0) + 1
      WHERE "id" = ${postId}
    `;
    if (updated === 0) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json(createResponse("Post ViewCount + 1"), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
