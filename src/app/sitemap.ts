import { localizedSitemap } from "@/lib/i18n/sitemap";
// 1일. 사이트맵은 route handler라 Next 15 로컬 캐시가 태그·경로 무효화를 적용하지 않는다(시간으로만 갱신).
// 데이터(getLinks·태그·번역)는 post-lists·translations 태그로 즉시 갱신되므로 최대 1일 지연.
export const revalidate = 86400;
export default function sitemap() {
  return localizedSitemap("ko");
}
