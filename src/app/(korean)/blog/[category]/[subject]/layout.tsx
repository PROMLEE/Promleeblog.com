import { PostService } from "@/config/apis";
import { GenerateMeta } from "@/lib/PostUtils/GenerateMeta_category";
import { notFound } from "next/navigation";
import { isNotFoundError } from "@/config/apis/axios";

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
  let source;
  try {
    source = await PostService().getSeriesList({ subjecturl: subject });
  } catch (error) {
    // 없는 주제 주소면 API가 404를 돌려주므로 404 페이지를 보여준다.
    if (isNotFoundError(error)) notFound();
    throw error;
  }
  if (!source) {
    return { title: "404 Not Found", description: "Page not found." };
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
