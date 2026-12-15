"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { localizePath, type Locale } from "@/lib/i18n/routing";
import { getSeriesOfPost } from "@/components/posts/seriesOfPost";

// Mobile/tablet only (below Tailwind xl). The desktop sidebar keeps its own copy.
const navLabels: Record<Locale, { prev: string; next: string; aria: string }> =
  {
    ko: { prev: "이전편", next: "다음편", aria: "시리즈 이동" },
    en: { prev: "Previous", next: "Next", aria: "Series navigation" },
    ja: { prev: "前の話", next: "次の話", aria: "シリーズ移動" },
    zh: { prev: "上一篇", next: "下一篇", aria: "系列导航" },
  };

type SeriesPost = MainResponse.SimplePostType;

function useSeriesPosts(postId: number | string) {
  const [posts, setPosts] = useState<SeriesPost[]>([]);
  useEffect(() => {
    let alive = true;
    getSeriesOfPost(String(postId))
      .then((data) => {
        if (alive) setPosts(data?.Post ?? []);
      })
      .catch(() => {
        if (alive) setPosts([]);
      });
    return () => {
      alive = false;
    };
  }, [postId]);
  return posts;
}

function postTitle(post: SeriesPost, locale: Locale) {
  return locale === "ko" ? post.nameko : post.name || post.nameko;
}

function postHref(post: SeriesPost, locale: Locale) {
  return localizePath(`/blog/post/${post.id}-${post.url}`, locale);
}

type Props = {
  postId: number | string;
  seriesTitle: string;
  locale: Locale;
};

export function MobileSeriesList({ postId, seriesTitle, locale }: Props) {
  const posts = useSeriesPosts(postId);
  const current = posts.findIndex((p) => String(p.id) === String(postId));
  if (posts.length < 2 || current < 0) return null;

  return (
    <details className="group border-border my-4 w-full rounded-lg border xl:hidden">
      <summary className="text-text-foreground flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm select-none [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate">
          📚 {seriesTitle}{" "}
          <span className="text-gray-500 dark:text-gray-400">
            {current + 1}/{posts.length}
          </span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
        >
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </summary>
      <ol className="flex flex-col gap-0.5 px-2 pb-2">
        {posts.map((post, index) => {
          const title = postTitle(post, locale);
          const base =
            "flex items-start gap-2 rounded-md px-2 py-1.5 text-xs leading-snug";
          if (index === current) {
            return (
              <li key={post.id}>
                <span
                  aria-current="page"
                  className={`${base} font-bold text-amber-600 dark:text-amber-300`}
                >
                  <span className="shrink-0">{index + 1}</span>
                  <span className="min-w-0 flex-1">{title}</span>
                </span>
              </li>
            );
          }
          return (
            <li key={post.id}>
              <Link
                href={postHref(post, locale)}
                className={`${base} text-gray-600 hover:bg-blue-50 hover:text-gray-800 dark:text-gray-400 dark:hover:bg-blue-800/50 dark:hover:text-gray-200`}
              >
                <span className="shrink-0 text-gray-500">{index + 1}</span>
                <span className="min-w-0 flex-1">{title}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

export function MobileSeriesNav({
  postId,
  locale,
}: Omit<Props, "seriesTitle">) {
  const posts = useSeriesPosts(postId);
  const current = posts.findIndex((p) => String(p.id) === String(postId));
  if (posts.length < 2 || current < 0) return null;

  const prev = current > 0 ? posts[current - 1] : undefined;
  const next = current < posts.length - 1 ? posts[current + 1] : undefined;
  const labels = navLabels[locale];
  const linkClass =
    "flex min-w-0 flex-col gap-1 rounded-lg border border-border p-3 text-sm text-text-foreground hover:bg-blue-50 dark:hover:bg-blue-800/50";

  return (
    <nav
      aria-label={labels.aria}
      className="my-8 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:hidden"
    >
      {prev ? (
        <Link href={postHref(prev, locale)} rel="prev" className={linkClass}>
          <span className="text-xs text-gray-500 dark:text-gray-400">
            ← {labels.prev}
          </span>
          <span className="line-clamp-2 font-bold">
            {postTitle(prev, locale)}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          href={postHref(next, locale)}
          rel="next"
          className={`${linkClass} text-right sm:col-start-2`}
        >
          <span className="text-xs text-gray-500 dark:text-gray-400">
            {labels.next} →
          </span>
          <span className="line-clamp-2 font-bold">
            {postTitle(next, locale)}
          </span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
