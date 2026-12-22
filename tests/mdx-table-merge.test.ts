import { test } from "node:test";
import assert from "node:assert/strict";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import { toHtml } from "hast-util-to-html";
import { rehypeTableMerge } from "../src/lib/mdx/table-merge";

function render(markdown: string) {
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeTableMerge);
  const tree = processor.runSync(processor.parse(markdown));
  return toHtml(tree as Parameters<typeof toHtml>[0]);
}

test("ordinary GFM tables are rendered unchanged without merge attributes", () => {
  const html = render(
    "| 이름 | 값 |\n| --- | ---: |\n| A | 1 |\n| B | 2 |",
  );
  assert.doesNotMatch(html, /colspan|rowspan/);
  assert.equal((html.match(/<th\b/g) ?? []).length, 2);
  assert.equal((html.match(/<td\b/g) ?? []).length, 4);
  assert.match(html, /align="right"/);
});

test("horizontal markers merge cells into the cell on the left", () => {
  const html = render(
    "| 구분 | A | B | C |\n| --- | --- | --- | --- |\n| 공통 | 값 | [[←]] | 끝 |\n| 전체 | 하나로 | [[left]] | [[←]] |",
  );
  assert.match(html, /<td colspan="2">값<\/td>/);
  assert.match(html, /<td colspan="3">하나로<\/td>/);
  assert.doesNotMatch(html, /\[\[←\]\]|\[\[left\]\]/);
});

test("vertical markers extend the rowspan of the cell above", () => {
  const html = render(
    "| 구분 | 값 |\n| --- | --- |\n| 공통 | 1 |\n| [[↑]] | 2 |\n| [[^^]] | 3 |\n| [[up]] | 4 |",
  );
  assert.match(html, /<td rowspan="4">공통<\/td>/);
  assert.doesNotMatch(html, /\[\[(↑|\^\^|up)\]\]/);
});

test("a 2x2 merged block works with either marker style", () => {
  const html = render(
    "| A | B | C |\n| --- | --- | --- |\n| X | [[←]] | Y |\n| [[↑]] | [[←]] | Z |\n\n" +
      "| A | B | C |\n| --- | --- | --- |\n| X | [[←]] | Y |\n| [[↑]] | [[↑]] | Z |",
  );
  assert.equal((html.match(/<td colspan="2" rowspan="2">X<\/td>/g) ?? []).length, 2);
  assert.equal((html.match(/<td>Y<\/td>/g) ?? []).length, 2);
  assert.equal((html.match(/<td>Z<\/td>/g) ?? []).length, 2);
});

test("header cells can merge horizontally", () => {
  const html = render(
    "| 항목 | 무료 | [[←]] | 유료 | [[←]] |\n| --- | --- | --- | --- | --- |\n| A | 1 | 2 | 3 | 4 |",
  );
  assert.equal((html.match(/<th\b/g) ?? []).length, 3);
  assert.match(html, /<th colspan="2">무료<\/th>/);
  assert.match(html, /<th colspan="2">유료<\/th>/);
});

test("inline code markers stay literal content", () => {
  const html = render(
    "| 구분 | 값 |\n| --- | --- |\n| 표기 | `[[←]]` |\n| 예시 | `[[↑]]` |",
  );
  assert.doesNotMatch(html, /colspan|rowspan/);
  assert.match(html, /<code>\[\[←\]\]<\/code>/);
  assert.match(html, /<code>\[\[↑\]\]<\/code>/);
});

test("markers without a valid merge target remain visible instead of breaking the table", () => {
  const html = render(
    "| A | B |\n| --- | --- |\n| [[←]] | [[↑]] |\n| x | [[↑]] |",
  );
  // First cell has no left neighbor; first body row cannot merge into thead.
  assert.match(html, /<td>\[\[←\]\]<\/td>/);
  assert.match(html, /<td>\[\[↑\]\]<\/td>/);
  assert.doesNotMatch(html, /colspan|rowspan/);
});

test("plain arrow characters used as cell content are not treated as merge markers", () => {
  const html = render(
    "| 기호 | 의미 |\n| --- | --- |\n| ← | NOT |\n| ↑ | 증가 |\n| ^^ | 웃음 |",
  );
  assert.doesNotMatch(html, /colspan|rowspan/);
  assert.match(html, /<td>←<\/td>/);
  assert.match(html, /<td>↑<\/td>/);
  assert.match(html, /<td>\^\^<\/td>/);
});

test("vertical merges reset between separate tables", () => {
  const html = render(
    "| A | B |\n| --- | --- |\n| x | 1 |\n\n| C | D |\n| --- | --- |\n| [[↑]] | 2 |",
  );
  assert.doesNotMatch(html, /rowspan/);
  assert.match(html, /<td>\[\[↑\]\]<\/td>/);
});
