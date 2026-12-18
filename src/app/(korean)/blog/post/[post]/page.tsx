import ArticleContent from "@/components/pages/ArticleContent";
import { articleMetadata } from "@/lib/i18n/metadata";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { PostService } from "@/config/apis";
import { isNotFoundError } from "@/config/apis/axios";
import { NOT_FOUND_COPY } from "@/lib/i18n/notFound";

// 6개월. 글 저장 때 /api/revalidate/post가 해당 경로와 post-<id> 태그를 비운다.
export const revalidate = 15552000;
export const dynamicParams = true;

export async function generateStaticParams() {
  const Links = await PostService().getLinks();
  const posts: string[] = [];
  Links.map((category) => {
    category.Subject.map((sub) => {
      sub.Series.map((series) => {
        series.Post.map((post) => {
          if (post.lock) return;
          posts.push(post.id + "-" + post.url);
        });
      });
    });
  });
  return posts.map((post) => ({
    post: post,
  }));
}

export async function generateMetadata(props: {
  params: Promise<{ post: string }>;
}): Promise<Metadata> {
  const params = await props.params;
  let markdownsource;
  try {
    markdownsource = await PostService().getPostMeta({
      post_id: params.post,
    });
  } catch (error) {
    if (isNotFoundError(error))
      return {
        title: NOT_FOUND_COPY.ko.title,
        robots: { index: false, follow: true },
      };
    throw error;
  }
  if (markdownsource.lock)
    return {
      title: NOT_FOUND_COPY.ko.title,
      robots: { index: false, follow: true },
    };
  return articleMetadata(markdownsource, params.post, "ko");
}

const Post = async ({ params }: { params: Promise<{ post: string }> }) => {
  const { post } = await params;

  let markdownsource;
  try {
    markdownsource = await PostService().getPost({
      post_id: post.split("-")[0],
    });
  } catch (error) {
    if (isNotFoundError(error)) notFound();
    throw error;
  }
  if (!markdownsource || markdownsource.lock) notFound();

  return <ArticleContent markdownsource={markdownsource} />;
};

export default Post;
