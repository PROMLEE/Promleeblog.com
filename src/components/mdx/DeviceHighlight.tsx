"use client";

import { useEffect, useState } from "react";

type Store = "ios" | "android";

const STORES: { id: Store; label: string }[] = [
  { id: "ios", label: "아이폰" },
  { id: "android", label: "안드로이드" },
];

function detectStore(): Store | null {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua)) return "ios";
  if (/Android/.test(ua)) return "android";
  return null;
}

// Highlights the store card that matches the reader's device.
// Cards are plain HTML in the MDX body and carry data-store="ios" | "android".
export default function DeviceHighlight() {
  const [store, setStore] = useState<Store | null>(null);

  useEffect(() => {
    setStore(detectStore());
  }, []);

  useEffect(() => {
    STORES.forEach(({ id }) => {
      document
        .querySelectorAll<HTMLElement>(`[data-store="${id}"]`)
        .forEach((el) => el.classList.toggle("pkl-store-current", id === store));
    });
  }, [store]);

  return (
    <div className="pkl-device-switch" role="group" aria-label="내 기기 선택">
      {STORES.map(({ id, label }) => (
        <button
          key={id}
          type="button"
          aria-pressed={store === id}
          onClick={() => setStore(id)}
          className="pkl-device-btn"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
