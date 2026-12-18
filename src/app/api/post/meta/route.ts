export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextResponse, NextRequest } from "next/server";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

export async function GET(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("post_id")?.split("-")[0];
  const rest = req.nextUrl.searchParams
    .get("post_id")
    ?.split("-")
    .slice(1)
    .join("-");
  if (!id || !rest || !/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: `Post id Error id: ${id} rest: ${rest}` },
      { status: 404 },
    );
  }
  try {
    const post = await findPostById(id);
    if (!post || post.url !== rest) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }
    return NextResponse.json(createResponse("Post found", post));
  } catch (error) {
    return NextResponse.json({ error }, { status: 500 });
  }
}

async function findPostById(id: string) {
  const post = await prisma.post.findFirst({
    where: {
      id: BigInt(id),
    },
    select: {
      nameko: true,
      name: true,
      desc: true,
      url: true,
      metatag: true,
      thumbnail_url: true,
      init_date: true,
      mod_date: true,
      lock: true,
    },
  });

  return post;
}
