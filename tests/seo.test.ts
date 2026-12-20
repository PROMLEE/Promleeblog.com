import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import matter from "gray-matter";
import { registerHooks } from "node:module";

// tests run outside a Next server, where unstable_cache has no incremental cache.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "next/cache") {
      return {
        url: "data:text/javascript,export const unstable_cache = (fn) => fn;",
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
});

const { pageLanguages, articleMetadata } = await import(
  "../src/lib/i18n/metadata"
);
const { pickLatestDate, sitemapXml, STATIC_PAGE_LASTMOD } = await import(
  "../src/lib/i18n/sitemap"
);
const { getTranslation } = await import("../src/lib/i18n/translations");

test("localized browse pages reciprocate all four languages",()=>{
 const languages=pageLanguages("/blog/programming");
 assert.deepEqual(Object.keys(languages).sort(),["en","ja","ko","x-default","zh-Hans"].sort());
 assert.equal(languages["zh-Hans"],"https://www.promleeblog.com/zh/blog/programming");
 assert.equal(languages["x-default"],languages.ko);
});
test("sitemap XML escapes paths and emits alternate language links",()=>{
 const xml=sitemapXml([{url:"https://www.promleeblog.com/en/blog?a=1&b=2",alternates:{languages:{en:"https://www.promleeblog.com/en/blog?a=1&b=2",ko:"https://www.promleeblog.com/blog"}}}]);
 assert.ok(xml.includes("a=1&amp;b=2"));
 assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
 assert.ok(xml.includes('hreflang="ko"'));
 assert.ok(!xml.includes("a=1&b=2"));
});
test("sitemap XML emits lastmod for Korean entries when lastModified is set",()=>{
 const xml=sitemapXml([
  {url:"https://www.promleeblog.com/blog/post/109-example",lastModified:"2024-06-23T00:00:00.000Z",alternates:{languages:{ko:"https://www.promleeblog.com/blog/post/109-example"}}},
  {url:"https://www.promleeblog.com/en/blog/post/109-example",lastModified:new Date("2026-11-06T00:00:00.000Z")},
 ]);
 assert.ok(xml.includes("<url><loc>https://www.promleeblog.com/blog/post/109-example</loc><lastmod>2024-06-23T00:00:00.000Z</lastmod>"));
 assert.ok(xml.includes("<lastmod>2026-11-06T00:00:00.000Z</lastmod>"));
 assert.ok(xml.includes('hreflang="ko"'));
});
test("pickLatestDate returns the newest valid ISO timestamp",()=>{
 assert.equal(pickLatestDate(),undefined);
 assert.equal(pickLatestDate(undefined,null,"","not-a-date"),undefined);
 assert.equal(
  pickLatestDate(
   "2024-06-23T00:00:00.000Z",
   undefined,
   new Date("2026-11-06T00:00:00.000Z"),
   "invalid",
   "2025-01-01T00:00:00.000Z",
  ),
  "2026-11-06T00:00:00.000Z",
 );
 assert.equal(
  pickLatestDate(new Date("invalid"),"2024-06-23T09:00:00+09:00"),
  "2024-06-23T00:00:00.000Z",
 );
 assert.equal(STATIC_PAGE_LASTMOD,"2026-12-18T00:00:00.000Z");
});
test("sitemap XML emits lastmod for static and non-post entries",()=>{
 const xml=sitemapXml([
  {url:"https://www.promleeblog.com/",lastModified:"2026-11-06T00:00:00.000Z"},
  {url:"https://www.promleeblog.com/aboutme",lastModified:STATIC_PAGE_LASTMOD},
  {url:"https://www.promleeblog.com/en/blog/programming",lastModified:"2024-06-23T00:00:00.000Z"},
  {url:"https://www.promleeblog.com/blog/tag-1-example",lastModified:"2026-11-06T00:00:00.000Z"},
 ]);
 assert.ok(xml.includes("<url><loc>https://www.promleeblog.com/</loc><lastmod>2026-11-06T00:00:00.000Z</lastmod></url>"));
 assert.ok(xml.includes("<url><loc>https://www.promleeblog.com/aboutme</loc><lastmod>2026-12-18T00:00:00.000Z</lastmod></url>"));
 assert.ok(xml.includes("<url><loc>https://www.promleeblog.com/en/blog/programming</loc><lastmod>2024-06-23T00:00:00.000Z</lastmod></url>"));
 assert.ok(xml.includes("<url><loc>https://www.promleeblog.com/blog/tag-1-example</loc><lastmod>2026-11-06T00:00:00.000Z</lastmod></url>"));
 assert.equal((xml.match(/<lastmod>/g)||[]).length,4);
});
test("aboutme pages declare self canonicals and language alternates",async()=>{
 const languages=pageLanguages("/aboutme");
 assert.equal(languages.ko,"https://www.promleeblog.com/aboutme");
 assert.equal(languages.en,"https://www.promleeblog.com/en/aboutme");
 assert.equal(languages["zh-Hans"],"https://www.promleeblog.com/zh/aboutme");
 assert.equal(languages["x-default"],languages.ko);
 const {generateMetadata}=await import("../src/app/(korean)/aboutme/layout");
 const metadata=await generateMetadata();
 assert.equal(metadata.alternates?.canonical,"https://www.promleeblog.com/aboutme");
 assert.deepEqual(metadata.alternates?.languages,languages);
 const map2zero=await import("../src/app/(korean)/aboutme/map2zero/layout");
 assert.equal((await map2zero.generateMetadata()).alternates?.canonical,"https://www.promleeblog.com/aboutme/map2zero");
 const promleeblog=await import("../src/app/(korean)/aboutme/promleeblog/layout");
 assert.equal((await promleeblog.generateMetadata()).alternates?.canonical,"https://www.promleeblog.com/aboutme/promleeblog");
});
test("all article variants share the same alternates and keep self canonicals",async()=>{
 const previous=process.cwd();const temporary=await fs.mkdtemp(path.join(os.tmpdir(),"promlee-seo-"));
 const post={nameko:"원문",desc:"설명",thumbnail_url:"",init_date:"2024-04-20T00:00:00Z",mod_date:"2024-06-23T00:00:00Z"};
 try{
  process.chdir(temporary);
  for(const locale of ["en","ja","zh"] as const){
   await fs.mkdir(`content/translations/${locale}`,{recursive:true});
   await fs.writeFile(`content/translations/${locale}/109.mdx`,matter.stringify("Body",{post_id:"109",locale,title:"Title",description:"Description",source_hash:"a".repeat(64),reviewed_at:"2026-11-06T00:00:00.000Z"}));
  }
  const original=await articleMetadata(post,"109-example","ko");
  for(const locale of ["en","ja","zh"] as const){
   const metadata=await articleMetadata(post,"109-example",locale,await getTranslation("109",locale));
   assert.deepEqual(metadata.alternates?.languages,original.alternates?.languages);
   assert.equal(metadata.alternates?.canonical,`https://www.promleeblog.com/${locale}/blog/post/109-example`);
   assert.ok(metadata.openGraph);assert.ok(metadata.twitter);
  }
 }finally{process.chdir(previous);await fs.rm(temporary,{recursive:true,force:true});}
});
