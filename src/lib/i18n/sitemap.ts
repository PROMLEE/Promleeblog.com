import "server-only";
import type { MetadataRoute } from "next";
import { PostService } from "@/config/apis";
import { TagsService } from "@/config/apis/service/tags";
import { getTranslations } from "./translations";
import {
  locales,
  translationLocales,
  localizePath,
  siteUrl,
  type Locale,
} from "./routing";
import { languageCode, pageLanguages } from "./metadata";
import { tagPath, taxonomyName } from "./taxonomy";

export const STATIC_PAGE_LASTMOD = "2026-12-18T00:00:00.000Z";

export function pickLatestDate(
  ...values: Array<string | Date | null | undefined>
): string | undefined {
  let maxMs = -Infinity;
  for (const value of values) {
    if (value === null || value === undefined) continue;
    const ms = value instanceof Date ? value.getTime() : Date.parse(value);
    if (Number.isFinite(ms) && ms > maxMs) maxMs = ms;
  }
  return Number.isFinite(maxMs) ? new Date(maxMs).toISOString() : undefined;
}

export async function localizedSitemap(
  onlyLocale?: Locale,
): Promise<MetadataRoute.Sitemap> {
  const [categories, tags, ...translationMaps] = await Promise.all([
    PostService().getLinks(),
    TagsService().getTags({ sort: "count" }),
    ...translationLocales.map((locale) => getTranslations(locale)),
  ]);
  const maps = new Map(
    translationLocales.map((locale, index) => [locale, translationMaps[index]]),
  );

  const emptyLocaleRecord = (): Record<Locale, string | undefined> => ({
    ko: undefined,
    en: undefined,
    ja: undefined,
    zh: undefined,
  });
  const localeLatest = emptyLocaleRecord();
  const categoryLatest = new Map<string, Record<Locale, string | undefined>>();
  const subjectLatest = new Map<string, Record<Locale, string | undefined>>();
  const updateLatest = (
    record: Record<Locale, string | undefined>,
    locale: Locale,
    value: string | null | undefined,
  ) => {
    const latest = pickLatestDate(record[locale], value);
    if (latest) record[locale] = latest;
  };

  for (const category of categories) {
    let categoryRecord = categoryLatest.get(category.url);
    if (!categoryRecord) {
      categoryRecord = emptyLocaleRecord();
      categoryLatest.set(category.url, categoryRecord);
    }
    for (const subject of category.Subject) {
      const subjectKey = `${category.url}/${subject.url}`;
      let subjectRecord = subjectLatest.get(subjectKey);
      if (!subjectRecord) {
        subjectRecord = emptyLocaleRecord();
        subjectLatest.set(subjectKey, subjectRecord);
      }
      for (const series of subject.Series)
        for (const post of series.Post) {
          if (post.lock) continue;
          updateLatest(categoryRecord, "ko", post.mod_date);
          updateLatest(subjectRecord, "ko", post.mod_date);
          updateLatest(localeLatest, "ko", post.mod_date);
          const postId = String(post.id);
          for (const locale of translationLocales) {
            const translation = maps.get(locale)?.get(postId);
            if (!translation) continue;
            updateLatest(categoryRecord, locale, translation.reviewed_at);
            updateLatest(subjectRecord, locale, translation.reviewed_at);
            updateLatest(localeLatest, locale, translation.reviewed_at);
          }
        }
    }
  }

  const entries = new Map<string, MetadataRoute.Sitemap[number]>();
  const addPage = (
    path: string,
    getLastModified?: (locale: Locale) => string | undefined,
  ) => {
    const languages = pageLanguages(path);
    for (const locale of onlyLocale ? [onlyLocale] : locales) {
      const url = siteUrl + localizePath(path, locale);
      const lastModified = getLastModified?.(locale);
      entries.set(url, {
        url,
        alternates: { languages },
        ...(lastModified ? { lastModified } : {}),
      });
    }
  };
  for (const path of ["/", "/blog", "/aboutme", "/sitemap-tree", "/projects"]) {
    const fixed = path === "/aboutme" || path === "/projects";
    addPage(path, (locale) =>
      fixed
        ? STATIC_PAGE_LASTMOD
        : localeLatest[locale] || STATIC_PAGE_LASTMOD,
    );
  }
  for (const tag of tags) {
    const languages = Object.fromEntries([
      ...locales.map((locale) => [
        languageCode(locale),
        siteUrl +
          localizePath(tagPath(tag.id, taxonomyName(tag, locale)), locale),
      ]),
      [
        "x-default",
        siteUrl + localizePath(tagPath(tag.id, taxonomyName(tag, "ko")), "ko"),
      ],
    ]);
    for (const locale of onlyLocale ? [onlyLocale] : locales) {
      const url =
        siteUrl +
        localizePath(tagPath(tag.id, taxonomyName(tag, locale)), locale);
      entries.set(url, {
        url,
        alternates: { languages },
        lastModified:
          tag.latest_mod_date || localeLatest[locale] || STATIC_PAGE_LASTMOD,
      });
    }
  }
  for (const category of categories) {
    addPage(
      `/blog/${category.url}`,
      (locale) =>
        categoryLatest.get(category.url)?.[locale] ||
        localeLatest[locale] ||
        STATIC_PAGE_LASTMOD,
    );
    for (const subject of category.Subject) {
      const subjectKey = `${category.url}/${subject.url}`;
      addPage(
        `/blog/${category.url}/${subject.url}`,
        (locale) =>
          subjectLatest.get(subjectKey)?.[locale] ||
          categoryLatest.get(category.url)?.[locale] ||
          localeLatest[locale] ||
          STATIC_PAGE_LASTMOD,
      );
      for (const series of subject.Series)
        for (const post of series.Post) {
          if (post.lock) continue;
          const path = `/blog/post/${post.id}-${post.url}`;
          const languages: Record<string, string> = {
            ko: siteUrl + path,
            "x-default": siteUrl + path,
          };
          for (const locale of translationLocales)
            if (maps.get(locale)?.has(String(post.id)))
              languages[languageCode(locale)] =
                siteUrl + localizePath(path, locale);
          for (const locale of onlyLocale ? [onlyLocale] : locales) {
            const translation =
              locale === "ko"
                ? undefined
                : maps.get(locale)?.get(String(post.id));
            if (locale !== "ko" && !translation) continue;
            const url = siteUrl + localizePath(path, locale);
            entries.set(url, {
              url,
              alternates: { languages },
              lastModified:
                locale === "ko"
                  ? post.mod_date || localeLatest.ko || STATIC_PAGE_LASTMOD
                  : translation!.reviewed_at ||
                    localeLatest[locale] ||
                    STATIC_PAGE_LASTMOD,
            });
          }
        }
    }
  }
  return [...entries.values()];
}
const escapeXml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[char]!,
  );
export function sitemapXml(entries: MetadataRoute.Sitemap) {
  return (
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">' +
    entries
      .map((entry) => {
        const modified =
          entry.lastModified instanceof Date
            ? entry.lastModified.toISOString()
            : entry.lastModified;
        const alternates = Object.entries(entry.alternates?.languages || {})
          .map(
            ([language, url]) =>
              `<xhtml:link rel="alternate" hreflang="${escapeXml(language)}" href="${escapeXml(String(url))}"/>`,
          )
          .join("");
        return `<url><loc>${escapeXml(entry.url)}</loc>${modified ? `<lastmod>${escapeXml(modified)}</lastmod>` : ""}${alternates}</url>`;
      })
      .join("") +
    "</urlset>"
  );
}
