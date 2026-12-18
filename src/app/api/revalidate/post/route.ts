import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { POST_LIST_TAG } from "@/config/cache";

export const dynamic = "force-dynamic";

const LOCALES = ["en", "ja", "zh"] as const;

export async function POST(req: NextRequest) {
  const token = process.env.REVALIDATION_TOKEN;
  if (!token) {
    return NextResponse.json(
      { error: "Revalidation is not configured" },
      { status: 503 },
    );
  }

  const expected = Buffer.from(`Bearer ${token}`);
  const received = Buffer.from(req.headers.get("authorization") ?? "");
  if (
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body?.post_id !== "string" || !/^[1-9]\d*$/.test(body.post_id)) {
    return NextResponse.json({ error: "Invalid post_id" }, { status: 400 });
  }

  try {
    const post = await prisma.post.findUnique({
      where: { id: BigInt(body.post_id) },
      select: { id: true, url: true, series_id: true },
    });
    if (!post) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    // 같은 시리즈의 글(이웃 글 포함)도 경로를 비운다. 글 추가·수정·시리즈 이동이 이웃 목록에 영향을 준다.
    const siblings = await prisma.post.findMany({
      where: { series_id: post.series_id },
      select: { id: true, url: true },
    });
    const targets = new Map(
      [post, ...siblings].map((target) => [target.id.toString(), target]),
    );
    const paths: string[] = [];
    for (const target of targets.values()) {
      const path = `/blog/post/${target.id}-${target.url}`;
      paths.push(path);
      revalidatePath(path);
      for (const locale of LOCALES) revalidatePath(`/${locale}${path}`);
    }

    revalidateTag(`post-${post.id}`);
    // 목록 데이터(홈 최근·인기 글, 블로그 카테고리·주제·시리즈 트리, 태그 목록·태그별 글, 사이트맵 원천 데이터)를 한 번에 비운다.
    revalidateTag(POST_LIST_TAG);
    // 번역 목록 데이터(홈, 블로그 목록·카테고리·태그, 사이트맵)를 비운다.
    revalidateTag("translations");
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    for (const locale of LOCALES) {
      revalidatePath(`/${locale}`);
      revalidatePath(`/${locale}/sitemap.xml`);
    }
    return NextResponse.json({
      revalidated: true,
      path: `/blog/post/${post.id}-${post.url}`,
      paths,
      tags: [`post-${post.id}`, POST_LIST_TAG, "translations"],
    });
  } catch (error) {
    console.error("Post revalidation failed", error);
    return NextResponse.json({ error: "Revalidation failed" }, { status: 500 });
  }
}
