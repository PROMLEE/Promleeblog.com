import { tagMetadata } from "@/lib/i18n/metadata";
import type { Metadata } from "next";
import { cache } from "react";
import { notFound } from "next/navigation";
import { taxonomyDescription, taxonomyName } from "@/lib/i18n/taxonomy";
import Link from "next/link";
import { TagsService } from "@/config/apis/service/tags";
import { Cards } from "@/components/posts/Cards";
import AdComponent from "@/components/ads/adsense";
import { NOT_FOUND_COPY } from "@/lib/i18n/notFound";

// 6개월. 목록 데이터는 post-lists 태그로 /api/revalidate/post가 갱신한다.
export const revalidate = 15552000;
// 빈 목록으로 두면 빌드 때 만들지 않고, 첫 요청부터 ISR로 캐시한다.
// generateStaticParams가 없으면 이 라우트는 매 요청 렌더링되어 revalidate가 적용되지 않는다.
export function generateStaticParams() {
  return [];
}

const getTag = cache(async (slug: string) => {
  const tagId = slug.split("-")[0];
  if (!/^[1-9]\d*$/.test(tagId)) return;
  const tags = await TagsService().getTags({ sort: "id" });
  return tags.find((item) => String(item.id) === tagId);
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const tag = await getTag(id);
  return tag
    ? tagMetadata(tag, "ko")
    : {
        title: NOT_FOUND_COPY.ko.title,
        robots: { index: false, follow: true },
      };
}

const getTags = async (params: { id: string }) => {
  const postList = await TagsService().getPostLink({
    tag_id: parseInt(params.id.split("-")[0]),
  });
  return postList;
};

const Tags = async ({ params }: { params: Promise<{ id: string }> }) => {
  const { id } = await params;
  const tag = await getTag(id);
  if (!tag) notFound();
  const postList = await getTags({ id });
  const tagTitle = taxonomyName(tag, "ko");

  return (
    <div>
      <h1 className="mt-7 mb-3 text-2xl font-bold"># {tagTitle}</h1>
      <p className="my-4 text-gray-500">
        {taxonomyDescription(tagTitle, "ko")} 총 {postList.length}개의 글.{" "}
        <Link href="/blog" className="underline">
          전체 카테고리 보기
        </Link>
      </p>
      <div className="flex w-full flex-wrap gap-5">
        {postList.map((post, idx) => {
          const series = post.Post.Series;
          return (
            <div key={idx} className="flex flex-col">
              <Link href={`/blog/post/${post.Post.id}-${post.Post.url}`}>
                <Cards post={post.Post} idx={idx} showDesc />
              </Link>
              {series && (
                <div className="mb-2 flex w-52 flex-wrap items-center gap-1 px-1 text-[11px] text-gray-500">
                  <Link
                    href={`/blog/${series.Subject.Category.url}`}
                    className="hover:underline"
                  >
                    {series.Subject.Category.nameko}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <Link
                    href={`/blog/${series.Subject.Category.url}/${series.Subject.url}`}
                    className="hover:underline"
                  >
                    {series.Subject.nameko}
                  </Link>
                  <span aria-hidden="true">·</span>
                  <span>{series.nameko}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <AdComponent adSlot="9354906951" adFormat="autorelaxed" />
    </div>
  );
};
export default Tags;
