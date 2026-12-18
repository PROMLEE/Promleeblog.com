import { notFound } from "next/navigation";
import type { Metadata } from "next";
import InternationalPage, {
  internationalMetadata,
} from "@/components/i18n/InternationalPage";
import { isTranslationLocale } from "@/lib/i18n/routing";
import { NOT_FOUND_COPY } from "@/lib/i18n/notFound";

type Props = { params: Promise<{ locale: string; path?: string[] }> };
// 6개월. 글 수정·번역 발행은 /api/revalidate/post가 해당 경로, 목록 태그("post-lists"), 번역 목록 태그("translations")를 즉시 갱신한다.
export const revalidate = 15552000;
// generateStaticParams가 없으면 빌드가 이 라우트를 동적(ƒ)으로 표시해 매 요청 렌더링한다.
// 빈 목록으로 두면 빌드 때 만들지 않고, 첫 요청부터 ISR로 캐시한다.
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, path = [] } = await params;
  if (!isTranslationLocale(locale))
    return {
      title: NOT_FOUND_COPY.international.title,
      robots: { index: false, follow: true },
    };
  return internationalMetadata(locale, path);
}
export default async function Page({ params }: Props) {
  const { locale, path = [] } = await params;
  if (!isTranslationLocale(locale)) notFound();
  return <InternationalPage locale={locale} path={path} />;
}
