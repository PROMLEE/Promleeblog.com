import Link from "next/link";
import { GenerateMeta } from "@/lib/PostUtils/GenerateMeta_category";
import { PostService } from "@/config/apis";

// 6개월. 목록 데이터는 post-lists 태그로 /api/revalidate/post가 갱신한다.
export const revalidate = 15552000;

export async function generateMetadata() {
  const source: PostResponse.GetSeriesList["data"] = {
    nameko: "All Categories",
    Series: [],
  };
  return GenerateMeta({ meta: source, params: { category: "" } });
}

const Blog = async () => {
  const links = await PostService().getLinks();
  return (
    <div>
      <h1 className={"my-20 text-7xl font-bold text-purple-200"}>
        All Categories
      </h1>
      {links &&
        links.length > 0 &&
        links.map((category: PostResponse.GetLinks["data"][0]) => {
          const subjects = category.Subject.map((subject) => ({
            subject,
            series: subject.Series.filter((series) =>
              series.Post.some((post) => !post.lock),
            ),
          }));
          return (
            <section key={category.id} className="mb-12">
              <Link
                href={`/blog/${category.url}`}
                className={"category hover:category text-white"}
              >
                {category.nameko}
              </Link>
              <div className="space-y-8 pl-2">
                {subjects.map(({ subject, series }) => (
                  <div key={subject.id}>
                    <Link
                      href={`/blog/${category.url}/${subject.url}`}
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
                            <h3 className="text-text-foreground mb-2 text-lg font-semibold">
                              {item.nameko}
                            </h3>
                            <ul className="flex flex-wrap gap-x-4 gap-y-2">
                              {item.Post.filter((post) => !post.lock).map(
                                (post) => (
                                  <li key={post.id}>
                                    <Link
                                      href={`/blog/post/${post.id}-${post.url}`}
                                      className="text-text text-sm hover:underline"
                                    >
                                      {post.nameko}
                                    </Link>
                                  </li>
                                ),
                              )}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
    </div>
  );
};

export default Blog;
