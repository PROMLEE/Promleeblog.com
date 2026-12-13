import Home from "@/components/pages/Home";
import { pageMetadata } from "@/lib/i18n/metadata";

// 6개월. 목록 데이터는 post-lists 태그로 /api/revalidate/post가 갱신한다.
export const revalidate = 15552000;
export function generateMetadata() {
  return pageMetadata("ko", "/");
}
export default function Page() {
  return <Home locale="ko" />;
}
