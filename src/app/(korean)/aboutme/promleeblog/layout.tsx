import { Metadata } from "next";
import { siteUrl } from "@/lib/i18n/routing";

export async function generateMetadata(): Promise<Metadata> {
  const baseUrl = siteUrl;
  const flattenedPath = "aboutme/promleeblog";
  const thumbnail = "icons/android-chrome-512x512.png";
  const title = "PromleeBlog | About PromleeBlog";
  const description =
    "PromleeBlog를 만들게 된 동기와 블로그 설계, 운영 이야기를 담은 프로젝트 포트폴리오입니다.";
  const tags = ["PromleeBlog", "Portfolio", "포트폴리오", "개발자", "이동훈"];
  return {
    title,
    description,
    keywords: tags,
    alternates: {
      canonical: `${siteUrl}/${flattenedPath}`,
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/${flattenedPath}`,
      siteName: "PromleeBlog",
      images: {
        url:
          `${baseUrl}/${thumbnail}` ||
          `${baseUrl}/icons/android-chrome-512x512.png`,
        alt: "Post Image",
      },
      locale: "ko_KR",
      type: "article",
      tags,
    },
    twitter: {
      card: "summary_large_image",
      creator: "PromleeBlog",
      title,
      description,
      images: {
        url:
          `${baseUrl}/${thumbnail}` ||
          `${baseUrl}/icons/android-chrome-512x512.png`,
        alt: "Post Image",
      },
    },
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
