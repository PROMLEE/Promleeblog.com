"use client";

import { useEffect, useState, type ReactElement } from "react";
import { ImageUrl } from "@/lib/PostUtils/getImageUrl";

type Store = "ios" | "android";

export type StoreCardsProps = {
  appName: string;
  iosName?: string;
  androidName?: string;
  iosUrl: string;
  androidUrl: string;
  icon: string;
};

// Apple logo (single color, uses currentColor).
function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" fill="currentColor" className="pkl-store-logo">
      <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
    </svg>
  );
}

// Google Play mark: four-color triangle (blue, green, yellow, red).
function GooglePlayLogo() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" focusable="false" className="pkl-store-logo">
      <polygon points="4,2 13.5,12 4,22" fill="#00D7FE" />
      <polygon points="4,2 15.9,9 13.5,12" fill="#00F076" />
      <polygon points="15.9,9 21,12 15.9,15 13.5,12" fill="#FFD400" />
      <polygon points="4,22 13.5,12 15.9,15" fill="#FF3A44" />
    </svg>
  );
}

const CARDS: { id: Store; sub: string; logo: () => ReactElement }[] = [
  { id: "ios", sub: "App Store, 아이폰", logo: AppleLogo },
  { id: "android", sub: "Google Play, 안드로이드", logo: GooglePlayLogo },
];

// Store cards for an app. Highlights the card for the reader's device.
export default function StoreCards({ appName, iosName, androidName, iosUrl, androidUrl, icon }: StoreCardsProps) {
  const [store, setStore] = useState<Store | null>(null);

  useEffect(() => {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) setStore("ios");
    else if (/Android/.test(ua)) setStore("android");
  }, []);

  const iconSrc = ImageUrl(icon);
  const urls: Record<Store, string> = { ios: iosUrl, android: androidUrl };
  const names: Record<Store, string> = { ios: iosName ?? appName, android: androidName ?? appName };

  return (
    <div className="pkl-store-wrap">
      <div className="pkl-device-switch" role="group" aria-label="내 기기 선택">
        {CARDS.map(({ id }) => (
          <button
            key={id}
            type="button"
            aria-pressed={store === id}
            onClick={() => setStore(id)}
            className="pkl-device-btn"
          >
            {id === "ios" ? "아이폰" : "안드로이드"}
          </button>
        ))}
      </div>
      <div className="pkl-store-cards">
        {CARDS.map(({ id, sub, logo: Logo }) => (
          <div key={id} className={`pkl-store-card${store === id ? " pkl-store-current" : ""}`}>
            <a href={urls[id]} target="_blank" rel="noopener noreferrer">
              <img className="pkl-store-icon" src={iconSrc} alt="" width={56} height={56} />
              <span className="pkl-store-text">
                <span className="pkl-store-name">{names[id]}</span>
                <span className="pkl-store-sub"><Logo />{sub}</span>
              </span>
              <span className="pkl-store-btn">받기</span>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
