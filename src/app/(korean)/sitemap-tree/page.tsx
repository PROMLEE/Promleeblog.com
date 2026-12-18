import Link from "next/link";
import CytoscapeGraph from "@/components/cytoscape/cytoscape";
import { PostService } from "@/config/apis";

// 6개월. 목록 데이터는 post-lists 태그로 /api/revalidate/post가 갱신한다.
export const revalidate = 15552000;

export default async function App() {
  const links = await PostService().getLinks();
  return (
    <div className="my-5">
      <CytoscapeGraph initialLinks={links} />
      <section aria-label="Sitemap" className="mt-10 mb-20">
        <h1 className="mb-8 text-4xl font-bold">Sitemap</h1>
        {links.map((category) => (
          <div key={category.id} className="mb-10">
            <h2 className="mb-4">
              <Link
                href={`/blog/${category.url}`}
                className="text-2xl font-bold text-blue-500 hover:underline"
              >
                {category.nameko}
              </Link>
            </h2>
            <div className="space-y-6 pl-2">
              {category.Subject.map((subject) => {
                const series = subject.Series.filter((item) =>
                  item.Post.some((post) => !post.lock),
                );
                return (
                  <div key={subject.id}>
                    <h3 className="mb-2">
                      <Link
                        href={`/blog/${category.url}/${subject.url}`}
                        className="text-xl font-semibold text-yellow-500 hover:underline"
                      >
                        {subject.nameko}
                      </Link>
                    </h3>
                    <div className="space-y-3">
                      {series.map((item) => (
                        <div
                          key={item.id}
                          className="border-third rounded-md border p-3"
                        >
                          <p className="text-text-foreground mb-2 text-sm font-semibold">
                            {item.nameko}
                          </p>
                          <ul className="flex flex-wrap gap-x-4 gap-y-1">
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
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
