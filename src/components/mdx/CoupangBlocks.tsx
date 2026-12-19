import type { Locale } from "@/lib/i18n/routing";
import { Gaegu } from "next/font/google";

const noticeCute = Gaegu({
  weight: "400",
  subsets: ["latin"],
  preload: false,
  display: "swap",
  fallback: ["Apple SD Gothic Neo", "Malgun Gothic", "sans-serif"],
});

const COUPANG_AFFILIATE_HOST_RE =
  /^https?:\/\/(?:link\.coupang\.com|coupa\.ng)(?:[/?#:]|$)/i;

export function isCoupangAffiliateUrl(href?: string): boolean {
  return Boolean(href && COUPANG_AFFILIATE_HOST_RE.test(href.trim()));
}

export const DEFAULT_COUPANG_NOTICE =
  "이 게시물은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.";

export type CoupangNoticeProps = {
  locale?: Locale;
  text?: string;
};

export function CoupangNotice({
  locale = "ko",
  text = DEFAULT_COUPANG_NOTICE,
}: CoupangNoticeProps) {
  if (locale !== "ko") return null;

  return (
    <div
      role="note"
      aria-label="경제적 이해관계 고지"
      data-coupang-notice="true"
      className={`${noticeCute.className} not-prose my-3 text-center text-[1.3rem] leading-relaxed font-normal break-keep text-[rgb(var(--text-foreground))] [text-size-adjust:100%] [-webkit-text-size-adjust:100%]`}
    >
      <p className="m-0">
        {text === DEFAULT_COUPANG_NOTICE ? (
          <>
            이 게시물은 쿠팡 파트너스 활동의 일환으로,
            <br />
            이에 따른 일정액의 수수료를 제공받습니다.
          </>
        ) : (
          text
        )}
      </p>
    </div>
  );
}

export type CoupangCardProps = {
  title: string;
  href: string;
  note?: string;
  badge?: string;
  cta?: string;
  locale?: Locale;
};

export function CoupangCard({
  title,
  href,
  note,
  badge = "",
  cta = "쿠팡에서 보기",
  locale = "ko",
}: CoupangCardProps) {
  if (locale !== "ko") return null;

  return (
    <div
      data-coupang-card="true"
      className="not-prose my-5 rounded-xl border border-slate-300/80 bg-[rgb(var(--foreground))] p-4 shadow-xs transition-colors hover:border-slate-400 dark:border-slate-600/80 dark:hover:border-slate-500"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          {badge ? (
            <span className="block text-xs font-medium text-[rgb(var(--text))]">
              {badge}
            </span>
          ) : null}
          <p className={`${badge ? "mt-1.5 " : ""}text-base font-bold text-[rgb(var(--text-foreground))] break-keep`}>
            {title}
          </p>
          {note ? (
            <p className="mt-1 text-sm leading-relaxed text-[rgb(var(--text))] break-keep">
              {note}
            </p>
          ) : null}
        </div>
        <a
          href={href.trim()}
          target="_blank"
          rel="sponsored noopener noreferrer"
          data-affiliate="coupang"
          className="inline-flex shrink-0 items-center justify-center gap-1 rounded-lg bg-[rgb(var(--text-foreground))] px-4 py-2 text-sm font-semibold text-[rgb(var(--foreground))] no-underline transition-opacity hover:opacity-85"
        >
          <span>{cta}</span>
          <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  );
}
