import { test } from "node:test";
import assert from "node:assert/strict";
import { DevImageUrl, ImageUrl } from "../src/lib/PostUtils/getImageUrl";

const withFetch = async (
  impl: (url: string) => Promise<Response> | Response,
  run: (calls: string[]) => Promise<void>,
) => {
  const originalFetch = globalThis.fetch;
  const calls: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = String(input);
    calls.push(url);
    return impl(url);
  }) as typeof fetch;
  try {
    await run(calls);
  } finally {
    globalThis.fetch = originalFetch;
  }
};

test("DevImageUrl does not double /posts for /posts/ paths", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost:3201";
  await withFetch(
    () => new Response(null, { status: 200 }),
    async (calls) => {
      assert.equal(
        await DevImageUrl("/posts/claude-5-6-01-inbody.webp"),
        "http://localhost:3201/posts/claude-5-6-01-inbody.webp",
      );
      assert.deepEqual(calls, [
        "http://localhost:3201/posts/claude-5-6-01-inbody.webp",
      ]);
    },
  );
});

test("DevImageUrl keeps /posts prefix for non-/posts/ root paths", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost:3201";
  await withFetch(
    () => new Response(null, { status: 200 }),
    async () => {
      assert.equal(
        await DevImageUrl("/foo.png"),
        "http://localhost:3201/posts/foo.png",
      );
    },
  );
});

test("DevImageUrl falls back to CDN on non-ok response", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost:3201";
  await withFetch(
    () => new Response(null, { status: 403 }),
    async () => {
      assert.equal(
        await DevImageUrl("/posts/claude-5-6-01-inbody.webp"),
        "https://cdn.promleeblog.com/posts/claude-5-6-01-inbody.webp",
      );
      assert.equal(
        await DevImageUrl("/foo.png"),
        "https://cdn.promleeblog.com/posts/foo.webp",
      );
    },
  );
});

test("DevImageUrl falls back to CDN when fetch throws", async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = "http://localhost:3201";
  await withFetch(
    () => {
      throw new Error("network down");
    },
    async () => {
      assert.equal(
        await DevImageUrl("/posts/foo.webp"),
        "https://cdn.promleeblog.com/posts/foo.webp",
      );
    },
  );
});

test("DevImageUrl falls back to CDN when base env is missing", async () => {
  const original = process.env.NEXT_PUBLIC_API_BASE_URL;
  delete process.env.NEXT_PUBLIC_API_BASE_URL;
  try {
    await withFetch(
      () => new Response(null, { status: 200 }),
      async (calls) => {
        assert.equal(
          await DevImageUrl("/posts/foo.webp"),
          "https://cdn.promleeblog.com/posts/foo.webp",
        );
        assert.equal(calls.length, 0);
      },
    );
  } finally {
    if (original !== undefined) process.env.NEXT_PUBLIC_API_BASE_URL = original;
  }
});

test("ImageUrl production mapping is unchanged", () => {
  assert.equal(
    ImageUrl("/posts/claude-5-6-01-inbody.webp"),
    "https://cdn.promleeblog.com/posts/claude-5-6-01-inbody.webp",
  );
  assert.equal(
    ImageUrl("/foo.png"),
    "https://cdn.promleeblog.com/posts/foo.webp",
  );
  assert.equal(ImageUrl("https://example.com/a.png"), "https://example.com/a.png");
  assert.equal(ImageUrl(), "/icons/android-chrome-512x512.png");
});
