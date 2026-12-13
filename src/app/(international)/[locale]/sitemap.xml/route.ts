import { isTranslationLocale, translationLocales } from "@/lib/i18n/routing";
import { localizedSitemap, sitemapXml } from "@/lib/i18n/sitemap";
// 1일. route handler 캐시는 태그·경로 무효화가 적용되지 않아 시간으로만 갱신된다(sitemap.ts와 동일 사유).
export const revalidate = 86400;
export function generateStaticParams() {
  return translationLocales.map((locale) => ({ locale }));
}
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  if (!isTranslationLocale(locale))
    return new Response("Not found", { status: 404 });
  return new Response(sitemapXml(await localizedSitemap(locale)), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
