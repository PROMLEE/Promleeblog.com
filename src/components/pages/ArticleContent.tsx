import AppPromoCard from "@/components/AppPromoCard";
import { pickPromoApp } from "@/lib/promoApp";
import RightSidebarComp from "@/components/bars/RightSidebar";
import { Suspense } from "react";
import { Toup } from "@/components/buttons/Toup";
import { Todown } from "@/components/buttons/Todown";
import { MdxBody } from "@/components/posts/MdxBody";
import { MdxHeader } from "@/components/posts/MdxHeader";
import { BreadCrumb } from "@/components/posts/BreadCrumb";
import {
  MobileSeriesList,
  MobileSeriesNav,
} from "@/components/posts/MobileSeriesList";
import { taxonomyName } from "@/lib/i18n/taxonomy";
import { Loading } from "@/components/Loading";
import Giscus from "@/components/posts/Giscus";
import { LocalizedDate } from "@/components/LocalizeDate";
import ViewIncrement from "@/components/mdx/viewIncrement";
import AdComponent from "@/components/ads/adsense";

import ArticleJsonLd from "@/components/posts/ArticleJsonLd";
import { languageCode } from "@/lib/i18n/metadata";
import { ImageUrl } from "@/lib/PostUtils/getImageUrl";
import { localizePath, siteUrl } from "@/lib/i18n/routing";
import type { Locale } from "@/lib/i18n/routing";
export default function ArticleContent({
  markdownsource,
  locale = "ko",
  notice,
  originalNotice,
  originalContent,
}: {
  markdownsource: PostResponse.GetPost["data"];
  locale?: Locale;
  notice?: React.ReactNode;
  originalNotice?: React.ReactNode;
  originalContent?: string;
}) {
  const canonicalUrl =
    siteUrl +
    localizePath(`/blog/post/${markdownsource.id}-${markdownsource.url}`, locale);
  return (
    <>
      <ArticleJsonLd
        headline={markdownsource.nameko}
        description={markdownsource.desc}
        url={canonicalUrl}
        inLanguage={languageCode(locale)}
        datePublished={markdownsource.init_date}
        dateModified={markdownsource.mod_date}
        image={
          markdownsource.thumbnail_url
            ? ImageUrl(markdownsource.thumbnail_url)
            : `${siteUrl}/icons/android-chrome-512x512.png`
        }
        authorName="Promlee"
        authorUrl={siteUrl + localizePath("/aboutme", locale)}
      />
      <ViewIncrement postId={String(markdownsource.id)} />
      <Toup />
      <Suspense fallback={<Loading />}>
        <BreadCrumb params={markdownsource} locale={locale} />
        {notice}
        <MdxHeader
          props={{
            nameko: markdownsource.nameko,
            name: markdownsource.name,
            thumbnail_url: markdownsource.thumbnail_url,
          }}
        />
        <div className="mb-5 ml-auto text-right">
          📅 <LocalizedDate isoString={markdownsource.init_date} />
        </div>
        {originalNotice}
        <MobileSeriesList
          postId={markdownsource.id}
          seriesTitle={
            locale === "ko"
              ? markdownsource.Series.nameko
              : taxonomyName(markdownsource.Series, locale)
          }
          locale={locale}
        />
        <AdComponent
          adSlot="7985984960"
          adFormat="fluid"
          layoutKey="-fb+5w+4e-db+86"
        />
        {locale === "ko" ? (
          <div className="my-4 flex flex-col items-center md:hidden">
            <p
              role="note"
              aria-label="경제적 이해관계 고지"
              data-coupang-mobile-notice="true"
              className="mb-1.5 text-center text-[11.5px] leading-snug break-keep text-[rgb(var(--text-foreground))] [text-size-adjust:100%] [-webkit-text-size-adjust:100%]"
            >
              이 게시물은 쿠팡 파트너스 활동의 일환으로,
              <br />
              이에 따른 일정액의 수수료를 제공받습니다.
            </p>
            <iframe
              data-coupang-mobile-banner="true"
              src="https://ads-partners.coupang.com/widgets.html?id=1069728&template=carousel&trackingCode=AF1096671&subId=&width=320&height=100&tsource="
              width="320"
              height="100"
              frameBorder="0"
              scrolling="no"
              referrerPolicy="unsafe-url"
              title="쿠팡 파트너스 추천 상품"
              className="block max-w-full border-0"
            />
          </div>
        ) : null}
        <div className="prose dark:prose-invert my-5 min-h-[100vh] scroll-smooth focus:scroll-auto">
          <RightSidebarComp
            content={markdownsource.posting}
            locale={locale}
          />
          <MdxBody
            content={markdownsource.posting}
            originalContent={originalContent}
            locale={locale}
          />
        </div>
        <MobileSeriesNav postId={markdownsource.id} locale={locale} />
        {locale === "ko" && (
          <div className="my-8">
            <AppPromoCard appId={pickPromoApp(markdownsource)} />
          </div>
        )}
        <AdComponent
          adSlot="6830024817"
          adFormat="fluid"
          layoutKey="-fb+5w+4e-db+86"
        />
        <div className="h-10" />
        <Giscus />
      </Suspense>
      <Todown />
    </>
  );
}
