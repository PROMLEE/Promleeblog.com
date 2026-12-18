"use client";
import SlideLayout from "@/components/common/SlideLayout";
import Page1 from "@/components/aboutme/map2zero/Page1";
import Page2 from "@/components/aboutme/map2zero/Page2";
import Page3 from "@/components/aboutme/map2zero/Page3";
import Page4 from "@/components/aboutme/map2zero/Page4";
import Page5 from "@/components/aboutme/map2zero/Page5";
import Page6 from "@/components/aboutme/map2zero/Page6";
import Page7 from "@/components/aboutme/map2zero/Page7";

const MapZeroPage = () => {
  // Map2Zero 브랜드 요소
  const brandElement = (
    <span className="text-xl font-extrabold tracking-wide text-green-600">
      map2zero
    </span>
  );

  const slides = [
    <Page1 key="map2zero-page1" />,
    <Page2 key="map2zero-page2" />,
    <Page3 key="map2zero-page3" />,
    <Page4 key="map2zero-page4" />,
    <Page5 key="map2zero-page5" />,
    <Page6 key="map2zero-page6" />,
    <Page7 key="map2zero-page7" />,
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
};

export default MapZeroPage;
