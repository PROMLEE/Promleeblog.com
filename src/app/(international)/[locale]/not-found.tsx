import type { Metadata } from "next";
import NotFoundContent from "@/components/pages/NotFoundContent";

export const metadata: Metadata = {
  title: "404 - Page Not Found | PromleeBlog",
  robots: { index: false, follow: true },
};

export default function InternationalNotFound() {
  return <NotFoundContent variant="international" />;
}
