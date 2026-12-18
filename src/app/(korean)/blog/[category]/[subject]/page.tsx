import Link from "next/link";
import { Cards } from "@/components/posts/Cards";
import AdComponent from "@/components/ads/adsense";
import { loadSeriesList } from "./_loader";
import HashScroller from "./HashScroller";
import { notFound } from "next/navigation";

// 6개월. 목록 데이터는 post-lists 태그로 /api/revalidate/post가 갱신한다.
export const revalidate = 15552000;

type Props = { params: Promise<{ category: string; subject: string }> };

const Subject = async ({ params }: Props) => {
  const { subject } = await params;
  const serieslist = await loadSeriesList(subject);
  if (!serieslist) notFound();
  return (
    <>
      <HashScroller />
      <h1 className={"subject"}>{serieslist.nameko}</h1>
      {serieslist.Series &&
        serieslist.Series.map((series) => {
          for (let i = 0; i < series.Post.length; i++) {
            if (series.Post[i].lock === false) {
              break;
            }
            if (i === series.Post.length - 1) {
              return null;
            }
          }
          return (
            <div key={series.id} id={`series-${series.id}`}>
              <h2 className="mt-7 mb-3 text-2xl font-bold" id={series.nameko}>
                {series.caption && series.caption + " - "}
                {series.nameko}
              </h2>
              <div className="flex w-full flex-wrap gap-3">
                {series.Post.length
                  ? series.Post.map((post, idx) => {
                      return post.lock ? null : (
                        <Link
                          href={`/blog/post/${post.id}-${post.url}`}
                          key={idx}
                        >
                          <Cards post={post} idx={idx} showDesc />
                        </Link>
                      );
                    })
                  : "no contents 😿"}
              </div>
            </div>
          );
        })}
      <div className="h-10" />
      <AdComponent adSlot="9354906951" adFormat="autorelaxed" />
    </>
  );
};
export default Subject;
