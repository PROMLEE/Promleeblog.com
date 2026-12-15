"use client";

import { useState, useEffect } from "react";
import { MainService } from "@/config/apis";
import {
  getSeriesOfPost,
  seriesPostTitle,
} from "@/components/posts/seriesOfPost";
import { useLocale } from "@/components/i18n/LocaleProvider";
import { stripLocale } from "@/lib/i18n/routing";
import { messages } from "@/lib/i18n/messages";
import { taxonomyName } from "@/lib/i18n/taxonomy";
import { usePathname } from "next/navigation";
import { PostLink } from "./PostLink";

const LeftSidebarComp = () => {
  const pathname = stripLocale(usePathname());
  const locale = useLocale();
  const [recommend, setRecommend] = useState<MainResponse.GetRecommend["data"]>(
    [],
  );
  const [series, setSeries] =
    useState<MainResponse.GetSeriesFromPostId["data"]>();

  useEffect(() => {
    MainService()
      .getRecommend({ take: 10 })
      .then((data) => {
        setRecommend(data);
      });
  }, []);

  useEffect(() => {
    if (pathname.startsWith("/blog/post")) {
      getSeriesOfPost(pathname.split("/")[3].split("-")[0]).then((data) => {
        setSeries(data);
      });
    } else {
      getSeriesOfPost("112").then((data) => {
        setSeries(data);
      });
    }
  }, [pathname]);

  return (
    <div className="related leftsidebar block">
      {series && series.Post.length > 0 && (
        <div className="mt-4 w-full px-2">
          <h2 className="text-text-foreground mb-3 text-sm">
            {locale === "ko" ? series.nameko : taxonomyName(series, locale)}
          </h2>
          <div className="flex w-full flex-col">
            {series.Post.map((post, index) => (
              <PostLink
                key={index}
                id={post.id}
                url={post.url}
                nameko={seriesPostTitle(post, locale)}
                index={index}
              />
            ))}
          </div>
        </div>
      )}
      <div className="mt-4 w-full px-2">
        <h2 className="text-text-foreground mb-3 text-sm">
          {messages[locale].recommended}
        </h2>
        <div className="flex w-full flex-col">
          {recommend.map((post, index) => (
            <PostLink
              key={index}
              id={post.id}
              url={post.url}
              nameko={seriesPostTitle(post, locale)}
              index={index}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default LeftSidebarComp;
