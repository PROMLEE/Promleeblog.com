import Link from "next/link";
import { cache } from "react";
import { Metadata } from "next";
import { GenerateMeta } from "@/lib/PostUtils/GenerateMeta_category";
import { PostService } from "@/config/apis";
import AdComponent from "@/components/ads/adsense";
import { notFound } from "next/navigation";
import { NOT_FOUND_COPY } from "@/lib/i18n/notFound";

// 6개월. 목록 데이터는 post-lists 태그로 /api/revalidate/post가 갱신한다.
export const revalidate = 15552000;
// 빈 목록으로 두면 빌드 때 만들지 않고, 첫 요청부터 ISR로 캐시한다.
// generateStaticParams가 없으면 이 라우트는 매 요청 렌더링되어 revalidate가 적용되지 않는다.
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ category: string }> };

// getLinks()는 post-lists 태그로 캐시되며, React.cache로 metadata와 page가 한 번만 조회한다.
const loadCategory = cache(async (categoryUrl: string) => {
  const links = await PostService().getLinks();
  return links.find((item) => item.url === categoryUrl);
});

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params;
  const category = await loadCategory(params.category);
  if (!category)
    return {
      title: NOT_FOUND_COPY.ko.title,
      robots: { index: false, follow: true },
    };
  const source: PostResponse.GetSeriesList["data"] = {
    nameko: category.nameko,
    Series: [],
  };
  return GenerateMeta({ meta: source, params });
}

const Category = async (props: Props) => {
  const params = await props.params;
  const category = await loadCategory(params.category);
  if (!category) notFound();
  return (
    <div>
      <h1 className={"category"}>{category.nameko}</h1>
      {category.Subject.map((subject) => {
        const series = subject.Series.filter((item) =>
          item.Post.some((post) => !post.lock),
        );
        return (
          <section key={subject.id} className="mb-10">
            <Link
              href={`/blog/${params.category}/${subject.url}`}
              className={"subject hover:subject text-white"}
            >
              {subject.nameko}
            </Link>
            {series.length > 0 && (
              <div className="space-y-4">
                {series.map((item) => (
                  <div
                    key={item.id}
                    className="border-third rounded-md border p-4"
                  >
                    <h2 className="text-text-foreground mb-2 text-lg font-semibold">
                      {item.nameko}
                    </h2>
                    <ul className="flex flex-wrap gap-x-4 gap-y-2">
                      {item.Post.filter((post) => !post.lock).map((post) => (
                        <li key={post.id}>
                          <Link
                            href={`/blog/post/${post.id}-${post.url}`}
                            className="text-text text-sm hover:underline"
                          >
                            {post.nameko}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </section>
        );
      })}
      <AdComponent adSlot="9354906951" adFormat="autorelaxed" />
    </div>
  );
};
export default Category;
