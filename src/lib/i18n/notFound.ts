export type NotFoundVariant = "ko" | "international";

export const NOT_FOUND_LINKS = [
  { href: "/", label: "홈 / Home" },
  { href: "/blog", label: "전체 글 목록 / Korean Blog" },
  { href: "/sitemap-tree", label: "사이트맵 / Sitemap" },
  { href: "/en/blog", label: "English" },
  { href: "/ja/blog", label: "日本語" },
  { href: "/zh/blog", label: "中文" },
] as const;

export const NOT_FOUND_COPY: Record<
  NotFoundVariant,
  {
    htmlLang: string;
    title: string;
    status: string;
    heading: string;
    paragraphs: string[];
  }
> = {
  ko: {
    htmlLang: "ko",
    title: "404 - 페이지를 찾을 수 없습니다 | PromleeBlog",
    status: "404",
    heading: "페이지를 찾을 수 없습니다",
    paragraphs: [
      "요청하신 페이지가 삭제되었거나 주소가 변경되었을 수 있습니다. 주소를 다시 확인하시거나 아래 링크를 이용해 원하시는 글로 이동해 주세요.",
    ],
  },
  international: {
    htmlLang: "ko",
    title: "404 - Page Not Found | PromleeBlog",
    status: "404",
    heading: "404 · Page Not Found / 페이지를 찾을 수 없습니다",
    paragraphs: [
      "The page you requested does not exist or may have been moved. Check the address, or use one of the links below to keep exploring.",
      "요청하신 페이지를 찾을 수 없습니다. 주소를 다시 확인하시거나 아래 링크를 이용해 원하시는 글로 이동해 주세요.",
    ],
  },
};

export const NOT_FOUND_STYLES = `
.notfound-page{--nf-text:#1e293b;--nf-muted:#475569;--nf-border:#cbd5e1;--nf-surface:#ffffff;--nf-accent:#7c3aed;display:flex;flex-direction:column;gap:1.5rem;max-width:48rem;margin:0 auto;padding:5rem 1rem;color:var(--nf-text);font-family:system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;}
.dark .notfound-page{--nf-text:#f1f5f9;--nf-muted:#cbd5e1;--nf-border:#475569;--nf-surface:#1e293b;--nf-accent:#c4b5fd;}
@media (prefers-color-scheme:dark){:root:not(.light) .notfound-page{--nf-text:#f1f5f9;--nf-muted:#cbd5e1;--nf-border:#475569;--nf-surface:#1e293b;--nf-accent:#c4b5fd;}}
.notfound-page .notfound-status{margin:0;font-size:.875rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--nf-accent);}
.notfound-page .notfound-title{margin:.5rem 0 0;font-size:clamp(1.875rem,4vw,2.5rem);line-height:1.2;font-weight:800;}
.notfound-page .notfound-desc{display:flex;flex-direction:column;gap:.5rem;color:var(--nf-muted);line-height:1.7;}
.notfound-page .notfound-desc p{margin:0;}
.notfound-page .notfound-nav{display:flex;flex-wrap:wrap;gap:.75rem;}
.notfound-page .notfound-nav a{display:inline-flex;align-items:center;padding:.5rem 1rem;border:1px solid var(--nf-border);border-radius:.4rem;background:var(--nf-surface);color:var(--nf-text);font-size:.875rem;font-weight:600;text-decoration:none;transition:border-color .15s ease,color .15s ease;}
.notfound-page .notfound-nav a:hover,.notfound-page .notfound-nav a:focus-visible{border-color:var(--nf-accent);color:var(--nf-accent);outline:none;}
`;
