export const dynamic = "force-dynamic";
import prisma from "@/lib/prisma";
import { createResponse } from "@/config/apiResponse";
import { NextRequest, NextResponse } from "next/server";

(BigInt.prototype as unknown as { toJSON: () => string }).toJSON = function () {
  return this.toString();
};

export async function GET(req: NextRequest) {
  const take = req.nextUrl.searchParams.get("take");
  if (!take)
    return NextResponse.json({ error: "take none Error" }, { status: 404 });
  if (!/^[1-9]\d*$/.test(take))
    return NextResponse.json({ error: "invalid take Error" }, { status: 400 });
  const limit = Math.min(Number(take), 50);
  try {
    return NextResponse.json(
      createResponse("Post found", await getRecommendPosts(limit)),
    );
  } catch (error) {
    return NextResponse.json({ error }, { status: 405 });
  }
}

async function getRecommendPosts(take: number) {
  const posts = await prisma.post.findMany({
    take,
    orderBy: {
      init_date: "desc",
    },
    where: {
      recommendation: true,
    },
    select: {
      id: true,
      url: true,
      name: true,
      nameko: true,
      translations: {
        where: { status: "published" },
        select: { locale: true, title: true },
      },
    },
  });
  return posts.map(({ translations, ...post }) => ({
    ...post,
    titles: Object.fromEntries(translations.map((t) => [t.locale, t.title])),
  }));
}
