import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import prisma from "@/lib/prisma";
import type { TranslationLocale } from "./routing";

export const translationSchema = z.object({
  post_id: z.string().regex(/^[1-9]\d*$/),
  locale: z.enum(["en", "ja", "zh"]),
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  source_hash: z.string().regex(/^[a-f0-9]{64}$/),
  reviewed_at: z.string().datetime(),
});

export type TranslationSummary = z.infer<typeof translationSchema>;

export type Translation = TranslationSummary & {
  content: string;
};

// Content-free columns: used for lists (home, article index, sitemap).
const summarySelect = {
  post_id: true,
  locale: true,
  status: true,
  title: true,
  description: true,
  source_hash: true,
  reviewed_at: true,
} as const;

type TranslationRow = {
  post_id: bigint;
  locale: string;
  status: string;
  title: string;
  description: string;
  source_hash: string;
  reviewed_at: Date | null;
};

function toSummary(row: TranslationRow): TranslationSummary {
  if (row.status !== "published" || !row.reviewed_at)
    throw new Error(`Translation ${row.post_id}/${row.locale} is not published`);

  return translationSchema.parse({
    post_id: row.post_id.toString(),
    locale: row.locale,
    title: row.title,
    description: row.description,
    source_hash: row.source_hash,
    reviewed_at: row.reviewed_at.toISOString(),
  });
}

function toTranslation(row: TranslationRow & { content: string }): Translation {
  return { ...toSummary(row), content: row.content };
}

// 같은 서버 렌더 패스에서 generateMetadata(findArticle)와 페이지 렌더(loadArticle)가
// 번역 본문을 한 번만 조회하도록 React.cache로 감싼다. unstable_cache는 사용하지 않는다.
export const getTranslation = cache(
  async (
    id: string,
    locale: TranslationLocale,
  ): Promise<Translation | null> => {
    if (!/^[1-9]\d*$/.test(id)) return null;

    const row = await prisma.postTranslation.findUnique({
      where: {
        post_id_locale_status: {
          post_id: BigInt(id),
          locale,
          status: "published",
        },
      },
    });

    return row ? toTranslation(row) : null;
  },
);

// 목록(홈, 블로그 목록·카테고리·태그, 사이트맵)이 쓰는 요약. 캐시 태그 "translations"는
// /api/revalidate/post가 번역 발행 때 비운다. 목록 페이지가 ISR로 캐시되어도 갱신된다.
const loadTranslationSummaries = unstable_cache(
  async (locale: TranslationLocale) => {
    const rows = await prisma.postTranslation.findMany({
      where: { locale, status: "published" },
      orderBy: { post_id: "asc" },
      select: summarySelect,
    });
    return rows.map(toSummary);
  },
  ["translation-summaries"],
  { tags: ["translations"], revalidate: 15552000 },
);

export async function getTranslations(locale: TranslationLocale) {
  const summaries = await loadTranslationSummaries(locale);
  return new Map(summaries.map((summary) => [summary.post_id, summary]));
}
