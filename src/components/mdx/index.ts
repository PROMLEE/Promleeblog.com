import {
  h1tag,
  h2tag,
  h3tag,
  h4tag,
  h5tag,
  oltag,
  ultag,
  litag,
  btag,
  ptag,
  brtag,
  emtag,
  // codetag,
  // spantag,
  // blockquotetag,
  atag,
  Img,
  // codetag,
  DevImg,
} from "@/components/mdx/defaulttags";
import {
  Answer,
  Math,
  Bbox,
  Rbox,
  Gbox,
  Ybox,
  MathBox,
  Toggle,
} from "@/components/mdx/customtags";
import Pre from "./pretags";
import StoreCards from "./StoreCards";
import {
  MdxTable,
  MdxThead,
  MdxTbody,
  MdxTfoot,
  MdxTr,
  MdxTh,
  MdxTd,
  MdxCaption,
} from "./TableBlocks";
import {
  KpiGrid,
  KpiCard,
  BarChart,
  BarGroup,
  BarItem,
  CompareGrid,
  CompareCard,
} from "./VisualBlocks";
import { AdSlots, AdSlotsDev } from "../ads/adslots";
import type { Locale } from "@/lib/i18n/routing";
import {
  CoupangNotice,
  CoupangCard,
  type CoupangNoticeProps,
  type CoupangCardProps,
} from "./CoupangBlocks";
import { createElement } from "react";
import {
  LimitClock,
  BenchmarkLens,
  CostLab,
  PrivacyBadgeMatrix,
  MigrationPlanner,
  type LimitClockProps,
  type BenchmarkLensProps,
  type CostLabProps,
  type PrivacyBadgeMatrixProps,
  type MigrationPlannerProps,
} from "./InteractiveBlocks";

const tableScrollLabels: Record<Locale, string> = {
  ko: "가로로 스크롤할 수 있는 표",
  en: "Horizontally scrollable table",
  ja: "横スクロール可能な表",
  zh: "可横向滚动的表格",
};

export const Components = (isDev?: boolean, locale: Locale = "ko") => {
  return {
    h1: h1tag,
    h2: h2tag,
    h3: h3tag,
    h4: h4tag,
    h5: h5tag,
    ol: oltag,
    li: litag,
    ul: ultag,
    table: (props: Parameters<typeof MdxTable>[0]) =>
      createElement(MdxTable, {
        ...props,
        scrollLabel: tableScrollLabels[locale],
      }),
    thead: MdxThead,
    tbody: MdxTbody,
    tfoot: MdxTfoot,
    tr: MdxTr,
    th: MdxTh,
    td: MdxTd,
    caption: MdxCaption,
    strong: btag,
    b: btag,
    p: ptag,
    // code: codetag,
    // code: codetag,
    // span: spantag,
    // blockquote: blockquotetag,
    pre: Pre,
    br: brtag,
    a: atag,
    Img: isDev ? DevImg : Img,
    em: emtag,
    Answer,
    Math,
    Bbox,
    Rbox,
    Gbox,
    Ybox,
    MathBox,
    Toggle,
    StoreCards,
    KpiGrid,
    KpiCard,
    BarChart,
    BarGroup,
    BarItem,
    CompareGrid,
    CompareCard,
    CoupangNotice: (props: Omit<CoupangNoticeProps, "locale">) =>
      CoupangNotice({ ...props, locale }),
    CoupangCard: (props: Omit<CoupangCardProps, "locale">) =>
      CoupangCard({ ...props, locale }),
    LimitClock: (props: Omit<LimitClockProps, "locale">) =>
      createElement(LimitClock, { ...props, locale }),
    BenchmarkLens: (props: Omit<BenchmarkLensProps, "locale">) =>
      createElement(BenchmarkLens, { ...props, locale }),
    CostLab: (props: Omit<CostLabProps, "locale">) =>
      createElement(CostLab, { ...props, locale }),
    PrivacyBadgeMatrix: (props: Omit<PrivacyBadgeMatrixProps, "locale">) =>
      createElement(PrivacyBadgeMatrix, { ...props, locale }),
    MigrationPlanner: (props: Omit<MigrationPlannerProps, "locale">) =>
      createElement(MigrationPlanner, { ...props, locale }),
    ...(isDev ? AdSlotsDev : AdSlots),
  };
};
