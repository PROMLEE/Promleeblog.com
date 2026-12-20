"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import AdComponent from "../ads/adsense";
import { H1Icon, H2Icon, H3Icon } from "@/components/ui/HeadingIcons";
import type { Locale } from "@/lib/i18n/routing";

const parseToc = (content: string) => {
  const regex = /^(#|##|###) (.*$)/gim;
  const headingList = content.match(regex);

  const toc: string[] = [];
  return (
    headingList?.map((heading: string) => {
      let link =
        "#" +
        heading
          .trim()
          .replace("# ", "")
          .replace("#", "")
          .replace(/[\[\]:!@#$/%^&*()+=,.'"]/g, "")
          .replace(/ /g, "-")
          .toLowerCase()
          .replace("?", "");
      if (toc.includes(link)) {
        let i = 1;
        while (toc.includes(link + "-" + i)) {
          i++;
        }
        link = link + "-" + i;
      }
      toc.push(link);
      return {
        text: heading.replaceAll("# ", "").replaceAll("#", ""),
        link: link,
        indent: heading.match(/#/g)?.length || 2,
      };
    }) || []
  );
};

const RightSidebarComp = ({
  content,
  locale = "ko",
}: {
  content: string;
  locale?: Locale;
}) => {
  const observer = useRef<IntersectionObserver>(undefined);
  const [tocs, setTocs] = useState<string[]>([]);
  const [activeToc, setActiveToc] = useState("");
  useEffect(() => {
    observer.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const id = `#${entry.target.id}`;
          if (entry.isIntersecting) {
            setTocs((prev) => [...prev, id]);
            setActiveToc("");
          } else {
            setTocs((prev) => {
              if (prev.length === 1) setActiveToc(id);
              return prev.filter((toc) => toc !== id);
            });
          }
        });
      },
      { rootMargin: "10px 0px 0px 0px" },
    );
    const headingElements = document.querySelectorAll("h1, h2, h3");
    headingElements.forEach((element) => observer.current?.observe(element));
    return () => observer.current?.disconnect();
  }, []);
  const toc = parseToc(content);
  return (
    <div className="related md:sidebar-md mb-10 border-y-2 py-3 md:mb-0 md:border-none xl:right-5">
      {toc.map((item, idx) => {
        const active = [...tocs, activeToc].includes(item.link);
        if (item.indent === 1) {
          return (
            <div key={idx} className={`sidebar`}>
              <Link
                href={item.link}
                className={`sidebar text-text-foreground mt-3 flex items-center gap-1 text-sm font-bold ${active && "md:text-blue-700 md:dark:text-blue-400"}`}
              >
                <H1Icon className="h-3 w-3 -translate-y-px" />{" "}
                {item.text.split("(")[0]}
              </Link>
            </div>
          );
        } else if (item.indent === 2) {
          return (
            <div key={idx} className={`sidebar`}>
              <Link
                href={item.link}
                className={`sidebar text-text-foreground ml-4 flex items-center gap-1 text-xs ${active && "md:text-blue-700 md:dark:text-blue-400"}`}
              >
                <H2Icon className="h-3 w-3 -translate-y-px" />{" "}
                {item.text.split("(")[0]}
              </Link>
            </div>
          );
        } else if (item.indent === 3) {
          return (
            <div key={idx} className={`sidebar`}>
              <Link
                href={item.link}
                className={`sidebar text-text ml-8 flex items-center gap-1 text-xs ${active && "md:text-blue-700 md:dark:text-blue-400"}`}
              >
                <H3Icon className="h-2.5 w-2.5 -translate-y-px" />{" "}
                {item.text.split("(")[0]}
              </Link>
            </div>
          );
        }
      })}
      {locale === "ko" ? (
        <div className="hidden md:block">
          <div className="h-5" />
          <p
            role="note"
            aria-label="경제적 이해관계 고지"
            data-coupang-sidebar-notice="true"
            className="mb-1.5 text-[11px] leading-snug break-keep text-[rgb(var(--text-foreground))]"
          >
            이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
          </p>
          <iframe
            data-coupang-sidebar-banner="true"
            src="https://ads-partners.coupang.com/widgets.html?id=1069726&template=carousel&trackingCode=AF1096671&subId=&width=150&height=400&tsource="
            width="150"
            height="400"
            frameBorder="0"
            scrolling="no"
            referrerPolicy="unsafe-url"
            title="쿠팡 파트너스 추천 상품"
            className="block border-0"
          />
        </div>
      ) : null}
      <div className="hidden md:block">
        <div className="h-6" />
        <AdComponent adSlot="6339310501" adFormat="auto" />
        <div className="h-5" />
        <AdComponent adSlot="4757186394" adFormat="auto" />
      </div>
    </div>
  );
};

export default RightSidebarComp;
