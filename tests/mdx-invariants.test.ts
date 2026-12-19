import { test } from "node:test";
import assert from "node:assert/strict";
import { assertMdxInvariants } from "../scripts/mdx-invariants";
const source =
  '## 제목\n\n[문서](https://example.com)\n\n<Img src="/image.png" alt="설명" />\n\n$x^2$\n\n```js\nconst value = 1;\n```';
const translation =
  '## Heading\n\n[Docs](https://example.com)\n\n<Img src="/image.png" alt="Description" />\n\n$x^2$\n\n```js\nconst value = 1;\n```';
test("text and image descriptions can be translated", () =>
  assert.doesNotThrow(() => assertMdxInvariants(source, translation)));
test("code, links, formulas, components and heading levels cannot silently change", () => {
  for (const changed of [
    translation.replace("value = 1", "value = 2"),
    translation.replace("https://example.com", "https://other.com"),
    translation.replace("x^2", "x^3"),
    translation.replace("<Img", "<Image"),
    translation.replace("## Heading", "# Heading"),
  ])
    assert.throws(() => assertMdxInvariants(source, changed));
});
test("stored article frontmatter does not count as body headings", () => {
  assert.doesNotThrow(() =>
    assertMdxInvariants(
      "---\ntitle: Original\n---\n## 제목\nBody",
      "## Heading\nTranslated body",
    ),
  );
});

const visualSource = `<KpiGrid title="핵심 지표" caption="측정 기준 설명" columns={4}>
  <KpiCard label="정확도" value="94.2%" sub="상위 10개 모델 평균" badge="신규" tone="emerald" />
</KpiGrid>

<BarChart title="모델 비교" caption="높을수록 좋음">
  <BarGroup title="정확도" note="단위 %">
    <BarItem label="긴 이름의 모델" display="94.2%" percent={84.2} sub="측정 메모" tone="blue" highlight />
  </BarGroup>
</BarChart>

<CompareGrid title="비교" columns={2}>
  <CompareCard title="방식 A" badge="추천" tone="blue">
    - 빠름
  </CompareCard>
</CompareGrid>`;

const visualTranslation = `<KpiGrid title="Key metrics" caption="How it is measured" columns={4}>
  <KpiCard label="Accuracy" value="94.2%" sub="Average of top ten models" badge="New" tone="emerald" />
</KpiGrid>

<BarChart title="Model comparison" caption="Higher is better">
  <BarGroup title="Accuracy" note="Unit %">
    <BarItem label="Long model name" display="94.2%" percent={84.2} sub="Measurement note" tone="blue" highlight />
  </BarGroup>
</BarChart>

<CompareGrid title="Comparison" columns={2}>
  <CompareCard title="Approach A" badge="Recommended" tone="blue">
    - Fast
  </CompareCard>
</CompareGrid>`;

test("visual block text props can be translated", () => {
  assert.doesNotThrow(() =>
    assertMdxInvariants(visualSource, visualTranslation),
  );
});

test("visual block numeric, tone, layout and highlight props are invariant", () => {
  for (const changed of [
    visualTranslation.replace("percent={84.2}", "percent={70}"),
    visualTranslation.replace('tone="blue"', 'tone="rose"'),
    visualTranslation.replace("columns={2}", "columns={3}"),
    visualTranslation.replace(/\s+highlight(?=\s*\/>)/, ""),
  ]) {
    assert.notEqual(changed, visualTranslation);
    assert.throws(() => assertMdxInvariants(visualSource, changed));
  }
});

const coupangSource = `## 제품 소개

<CoupangNotice />

쿠팡 파트너스 링크: [쿠팡에서 보기](https://link.coupang.com/a/abc) 및 [짧은 링크](https://coupa.ng/xyz)

<CoupangCard title="제품" note="설명" href="https://link.coupang.com/a/abc" />`;

test("translations may omit Coupang affiliate links and components", () => {
  assert.doesNotThrow(() =>
    assertMdxInvariants(coupangSource, "## Product introduction\n\nTranslated body."),
  );
});

test("translations may keep Coupang components with translated title and note", () => {
  const translated = `## Product introduction

<CoupangNotice />

<CoupangCard title="Product" note="Description" href="https://link.coupang.com/a/abc" />`;
  assert.doesNotThrow(() => assertMdxInvariants(coupangSource, translated));
});

test("omitting spoofed Coupang or ordinary links still throws", () => {
  const spoofSource =
    '## 제품\n\n[가짜](https://link.coupang.com.evil.example/a/abc)\n';
  assert.throws(() =>
    assertMdxInvariants(spoofSource, "## Product\n\nTranslated body."),
  );
  const ordinarySource = "## 제품\n\n[예시](https://example.com)\n";
  assert.throws(() =>
    assertMdxInvariants(ordinarySource, "## Product\n\nTranslated body."),
  );
});

test("omitting non-Coupang components still throws", () => {
  const adsSource = "## 제품\n\n<Ads1 />\n";
  assert.throws(() =>
    assertMdxInvariants(adsSource, "## Product\n\nTranslated body."),
  );
  const boxSource = "## 제품\n\n<Bbox>안내</Bbox>\n";
  assert.throws(() =>
    assertMdxInvariants(boxSource, "## Product\n\nTranslated body."),
  );
});
