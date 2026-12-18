"use client";
import SlideLayout from "@/components/common/SlideLayout";
import Page1 from "@/components/aboutme/promleeblog/Page1";
import Page2 from "@/components/aboutme/promleeblog/Page2";
import Page3 from "@/components/aboutme/promleeblog/Page3";
import Page4 from "@/components/aboutme/promleeblog/Page4";
import Page5 from "@/components/aboutme/promleeblog/Page5";
import Page6 from "@/components/aboutme/promleeblog/Page6";
import Page7 from "@/components/aboutme/promleeblog/Page7";

export default function PromleeblogPTPage() {
  // PromleeBlog 브랜드 요소
  const brandElement = (
    <span className="text-xl font-extrabold tracking-wide text-blue-600">
      PromleeBlog
    </span>
  );

  const slides = [
    <Page1 key="promleeblog-page1" />,
    <Page2 key="promleeblog-page2" />,
    <Page3 key="promleeblog-page3" />,
    <Page4 key="promleeblog-page4" />,
    <Page5 key="promleeblog-page5" />,
    <Page6 key="promleeblog-page6" />,
    <Page7 key="promleeblog-page7" />,
  ];

  return (
    <SlideLayout
      slides={slides}
      homeLink={{
        href: "/aboutme",
        label: "About Me 홈",
      }}
      brandElement={brandElement}
    />
  );
}
