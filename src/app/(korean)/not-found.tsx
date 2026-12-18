import type { Metadata } from "next";
import NotFoundContent from "@/components/pages/NotFoundContent";

export const metadata: Metadata = {
  title: "404 - 페이지를 찾을 수 없습니다 | PromleeBlog",
  robots: { index: false, follow: true },
};

export default function KoreanNotFound() {
  return <NotFoundContent variant="ko" />;
}
