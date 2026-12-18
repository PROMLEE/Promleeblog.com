import { GenerateMeta } from "@/lib/PostUtils/GenerateMeta_category";
import { NOT_FOUND_COPY } from "@/lib/i18n/notFound";
import { loadSeriesList } from "./_loader";

// 6개월. 목록 데이터는 post-lists 태그로 /api/revalidate/post가 갱신한다.
export const revalidate = 15552000;
// 빈 목록으로 두면 빌드 때 만들지 않고, 첫 요청부터 ISR로 캐시한다.
// generateStaticParams가 없으면 이 라우트는 매 요청 렌더링되어 revalidate가 적용되지 않는다.
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ category: string; subject: string }>;

export async function generateMetadata({ params }: { params: Params }) {
  const { category, subject } = await params;
  const source = await loadSeriesList(subject);
  if (!source) {
    return {
      title: NOT_FOUND_COPY.ko.title,
      robots: { index: false, follow: true },
    };
  } else {
    return GenerateMeta({ meta: source, params: { category, subject } });
  }
}

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <section className="mb-20">{children}</section>;
}
