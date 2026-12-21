// Pure data + deterministic helpers for the five interactive MDX widgets.
// No JSX, no React, no browser APIs, no Date.now / Math.random / fetch.
// Facts are frozen to the 2026-12-22 research reports; see comments per block.
// Locale handling: "ko" uses Korean strings; "en", "ja" and "zh" use English
// (ja/zh fall back to en, documented in the component report).

export type UiLocale = "ko" | "en" | "ja" | "zh";
export type LText = { ko: string; en: string };

export function pick(locale: UiLocale | string | undefined, text: LText): string {
  return locale === "ko" ? text.ko : text.en;
}

// ---------------------------------------------------------------------------
// Shared money helpers
// ---------------------------------------------------------------------------

export const USD_KRW = 1342.24; // 2026-12-21 00:02 UTC reference rate
export const FX_DATE = "2026-12-21";
export const DATA_DATE = "2026-12-22";

export function usdToKrw(usd: number): number {
  if (!Number.isFinite(usd)) return 0;
  return Math.round(usd * USD_KRW);
}

export function formatKrw(amount: number): string {
  const rounded = Math.round(Number.isFinite(amount) ? amount : 0);
  const sign = rounded < 0 ? "-" : "";
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}₩${digits}`;
}

export function formatUsd(usd: number, digits = 2): string {
  if (!Number.isFinite(usd)) return "$0.00";
  return `$${usd.toFixed(digits)}`;
}

export function clampNumber(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

// ---------------------------------------------------------------------------
// 1. LimitClock
// ---------------------------------------------------------------------------

export type LimitPlanId =
  | "claude-pro"
  | "chatgpt-plus"
  | "copilot-pro"
  | "cursor-plus"
  | "google-ai-pro";

export type LimitClockKind =
  | "claude"
  | "unpublished"
  | "monthly-utc"
  | "weekly-unpublished"
  | "compute";

export type LimitPlan = {
  id: LimitPlanId;
  name: string;
  priceUsd: number;
  clock: LimitClockKind;
  limitUnit: LText;
  resetRule: LText;
  absoluteDisclosed: boolean;
  disclosureNote: LText;
  extra: LText;
};

export const LIMIT_PLANS: LimitPlan[] = [
  {
    id: "claude-pro",
    name: "Claude Pro",
    priceUsd: 20,
    clock: "claude",
    limitUnit: {
      ko: "5시간 세션 + 주간 배수(Pro 1x/1x)",
      en: "5-hour session + weekly multiplier (Pro 1x/1x)",
    },
    resetRule: {
      ko: "5시간 창은 첫 메시지 전송 시 시작되어 5시간 뒤 전부 초기화됩니다. 주간 한도는 계정별 고정 요일·시각에 초기화되며 그 요일·시각은 공개되지 않습니다.",
      en: "The 5-hour window starts with the first message and fully resets 5 hours later. The weekly limit resets on an account-specific fixed day/time that is not published.",
    },
    absoluteDisclosed: false,
    disclosureNote: {
      ko: "토큰·메시지 절대량 비공개(배수만 공개)",
      en: "Absolute token/message amount not published (multipliers only)",
    },
    extra: {
      ko: "claude.ai·Claude Code·Desktop·Duet 사용량이 모두 같은 한도에서 차감됩니다. Opus 포함, Fable은 별도 사용 크레딧이 필요합니다.",
      en: "claude.ai, Claude Code, Desktop and Duet all draw from the same limit. Opus is included; Fable needs separate usage credits.",
    },
  },
  {
    id: "chatgpt-plus",
    name: "ChatGPT Plus",
    priceUsd: 20,
    clock: "unpublished",
    limitUnit: {
      ko: "5시간 + 주간 공유 한도(ChatGPT·Codex 공유, 2026-12-14 시행)",
      en: "Shared 5-hour + weekly limit across ChatGPT and Codex (since 2026-12-14)",
    },
    resetRule: {
      ko: "5시간 창 시작 규칙 비공개 · 주간 초기화 규칙 비공개. 첫 메시지 시각 기준 규칙이 공개되지 않아 리셋 시각을 계산할 수 없습니다.",
      en: "The 5-hour window start rule and weekly reset rule are unpublished. The first-message rule is not disclosed, so reset time cannot be calculated.",
    },
    absoluteDisclosed: false,
    disclosureNote: {
      ko: "5시간 추정 범위만 공개(Astra 18~150회, Sol 17~180회, Luna 350~3,000회), 절대량 비공개",
      en: "Only 5-hour estimate ranges published (Astra 18–150, Sol 17–180, Luna 350–3,000 messages); absolute amount not published",
    },
    extra: {
      ko: "5시간 초기화가 주간 한도를 되돌리지 않습니다. 이미지·음성·자동 고급 추론도 같은 한도에서 차감됩니다.",
      en: "A 5-hour reset does not restore the weekly limit. Image generation, voice and automatic advanced reasoning also draw from the same limit.",
    },
  },
  {
    id: "copilot-pro",
    name: "GitHub Copilot Pro",
    priceUsd: 10,
    clock: "monthly-utc",
    limitUnit: {
      ko: "월 1,500 AI 크레딧(기본 1,000 + 변동 500), 1크레딧 = $0.01",
      en: "1,500 monthly AI credits (1,000 base + 500 flex), 1 credit = $0.01",
    },
    resetRule: {
      ko: "매월 1일 00:00 UTC에 초기화되며 이월되지 않습니다. 기본 크레딧 → Flex 크레딧 순으로 사용합니다.",
      en: "Resets on the 1st of each month at 00:00 UTC and does not roll over. Base credits are used before flex credits.",
    },
    absoluteDisclosed: true,
    disclosureNote: {
      ko: "크레딧 수·단가 공개(1크레딧 = $0.01, 기본 1,000 + 변동 500)",
      en: "Credit count and price disclosed (1 credit = $0.01, 1,000 base + 500 flex)",
    },
    extra: {
      ko: "코드 완성·Next Edit 제안은 유료 플랜에서 무제한이며 크레딧을 쓰지 않습니다. 채팅·CLI·클라우드 에이전트·코드리뷰 등은 크레딧을 씁니다. Flex 500은 변동될 수 있습니다.",
      en: "Code completions and Next Edit suggestions are unlimited on paid plans and use no credits. Chat, CLI, cloud agents and code review do use credits. The 500 flex credits can change.",
    },
  },
  {
    id: "cursor-plus",
    name: "Cursor (Grok Build) Plus",
    priceUsd: 8,
    clock: "weekly-unpublished",
    limitUnit: {
      ko: "주간 공유 풀 'Base'(자사 모델 Grok·Composer 전용)",
      en: "Weekly shared pool 'Base' (first-party Grok/Composer models only)",
    },
    resetRule: {
      ko: "주간 리셋 요일·시각 비공개 → 고정 리셋 시각을 계산할 수 없습니다.",
      en: "Weekly reset day/time is unpublished, so a fixed reset time cannot be calculated.",
    },
    absoluteDisclosed: false,
    disclosureNote: {
      ko: "Base 풀 절대량 비공개(배수만 공개)",
      en: "Absolute Base pool amount not published (multipliers only)",
    },
    extra: {
      ko: "서드파티 모델(Claude·GPT·Gemini)은 Plus 포함에서 제외되며 Premium 이상에서 별도 선불 크레딧으로 과금됩니다. Grok 앱·X 사용량과 주간 풀을 공유합니다. 2026-10 Cursor가 Grok Build로 통합되었습니다.",
      en: "Third-party models (Claude, GPT, Gemini) are excluded from Plus and are billed separately as prepaid credits from Premium up. The weekly pool is shared with Grok app/X usage. Cursor was folded into Grok Build in Oct 2026.",
    },
  },
  {
    id: "google-ai-pro",
    name: "Google AI Pro",
    priceUsd: 19.99,
    clock: "compute",
    limitUnit: {
      ko: "컴퓨트·작업량 기준 5시간 갱신 + 주간 한도",
      en: "Compute/workload-based 5-hour refresh + weekly limit",
    },
    resetRule: {
      ko: "5시간마다 갱신되지만 첫 메시지 시각 기준이 아니라 컴퓨트 사용량 기준이며, 절대 쿼터는 공개되지 않습니다. 주간 한도가 별도로 걸립니다.",
      en: "Refreshes every 5 hours based on compute usage, not a first-message clock, and the absolute quota is not published. A weekly limit applies separately.",
    },
    absoluteDisclosed: false,
    disclosureNote: {
      ko: "절대 쿼터 비공개(작업량 기준, 공식 수치 없음)",
      en: "Absolute quota not published (workload-based, no official figure)",
    },
    extra: {
      ko: "Antigravity가 Gemini 모델 간 API 가격 기준 공유 쿼터 풀을 사용합니다. Jules는 2026-12-31 종료 예정이며 작업은 Antigravity로 통합됩니다. 기본 플랜에 AI 크레딧은 포함되지 않고 오버리지 전용입니다.",
      en: "Antigravity uses one shared quota pool priced by API rates across Gemini models. Jules ends on 2026-12-31 and work moves to Antigravity. Base plans include no AI credits; credits are overage-only.",
    },
  },
];

export function getLimitPlan(id: string | undefined): LimitPlan {
  return LIMIT_PLANS.find((plan) => plan.id === id) ?? LIMIT_PLANS[0];
}

export type ClaudeSessionReset = {
  startHour: number;
  endHour: number;
  nextDay: boolean;
  startLabel: string;
  endLabel: string;
};

export function formatKstHour(hour: number): string {
  const normalized = ((Math.trunc(hour) % 24) + 24) % 24;
  return `${String(normalized).padStart(2, "0")}:00`;
}

// Claude 5-hour window starts at the first message; end = start + 5h, wrapping midnight.
export function claudeSessionReset(startHourInput: number): ClaudeSessionReset {
  const startHour = clampNumber(Math.trunc(startHourInput), 0, 23);
  const rawEnd = startHour + 5;
  const nextDay = rawEnd >= 24;
  const endHour = rawEnd % 24;
  return {
    startHour,
    endHour,
    nextDay,
    startLabel: formatKstHour(startHour),
    endLabel: formatKstHour(endHour),
  };
}

export const LIMIT_CLOCK_DEFAULT_HOUR = 9;

// ---------------------------------------------------------------------------
// 2. BenchmarkLens
// ---------------------------------------------------------------------------

export type BenchmarkId = "tb41" | "frontier" | "aa-index" | "agent-cost";

export type BenchmarkRow = {
  id: string;
  model: LText;
  vendor: number | null;
  independent: number | null;
  vendorNote?: LText;
  independentNote?: LText;
  costSub?: LText;
  note?: LText;
};

export type Benchmark = {
  id: BenchmarkId;
  tabLabel: string;
  title: LText;
  caption: LText;
  max: number;
  rows: BenchmarkRow[];
};

const VENDOR_TAG: LText = { ko: "벤더", en: "Vendor" };
const INDEPENDENT_TAG: LText = { ko: "독립", en: "Independent" };

export function benchmarkSourceTag(source: "vendor" | "independent"): LText {
  return source === "vendor" ? VENDOR_TAG : INDEPENDENT_TAG;
}

export const BENCHMARKS: Benchmark[] = [
  {
    id: "tb41",
    tabLabel: "TB 4.1",
    title: { ko: "Terminal-Bench 4.1", en: "Terminal-Bench 4.1" },
    caption: {
      ko: "하네스·측정일: 벤더 DeepSeek 자체 발표(Claude Code, 2026-12-14) · 독립 AA(mini-swe-agent, 2026-12-16) · Vals AI(2026-12-17 조회). 하네스가 다르면 직접 비교 금지.",
      en: "Harness/date: vendor DeepSeek self-report (Claude Code, 2026-12-14) · independent AA (mini-swe-agent, 2026-12-16) · Vals AI (checked 2026-12-17). Do not compare directly across harnesses.",
    },
    max: 100,
    rows: [
      {
        id: "gpt-6.3-astra",
        model: { ko: "GPT-6.3 Astra", en: "GPT-6.3 Astra" },
        vendor: null,
        independent: 71.72,
        independentNote: { ko: "Vals AI · 12/17", en: "Vals AI · 12/17" },
      },
      {
        id: "claude-fable-5.2",
        model: { ko: "Claude Fable 5.2", en: "Claude Fable 5.2" },
        vendor: null,
        independent: 66.16,
        independentNote: { ko: "Vals AI · 12/17", en: "Vals AI · 12/17" },
      },
      {
        id: "kimi-k3.1-pro",
        model: { ko: "Kimi K3.1 Pro", en: "Kimi K3.1 Pro" },
        vendor: null,
        independent: 64.14,
        independentNote: { ko: "Vals AI · mini-swe-agent · 12/17", en: "Vals AI · mini-swe-agent · 12/17" },
      },
      {
        id: "claude-opus-5.5",
        model: { ko: "Claude Opus 5.5", en: "Claude Opus 5.5" },
        vendor: null,
        independent: 62.12,
        independentNote: { ko: "Vals AI · 12/17", en: "Vals AI · 12/17" },
      },
      {
        id: "gpt-6.2-sol",
        model: { ko: "GPT-6.2 Sol", en: "GPT-6.2 Sol" },
        vendor: null,
        independent: 58.08,
        independentNote: { ko: "Vals AI · 12/17", en: "Vals AI · 12/17" },
      },
      {
        id: "deepseek-1214",
        model: { ko: "DeepSeek V4.1 Flash 1214", en: "DeepSeek V4.1 Flash 1214" },
        vendor: 61.1,
        independent: 53.0,
        vendorNote: { ko: "DeepSeek 자체 발표 · Claude Code 하네스", en: "DeepSeek self-report · Claude Code harness" },
        independentNote: { ko: "AA · mini-swe-agent · 12/16", en: "AA · mini-swe-agent · 12/16" },
        note: {
          ko: "같은 모델인데 하네스 차이로 61.1(벤더) vs 53.0(독립)이 나옵니다.",
          en: "Same model shows 61.1 (vendor) vs 53.0 (independent) because of the harness.",
        },
      },
    ],
  },
  {
    id: "frontier",
    tabLabel: "FrontierCode 2.0",
    title: { ko: "FrontierCode-AA 2.0", en: "FrontierCode-AA 2.0" },
    caption: {
      ko: "AA FrontierCode-AA 2.0(실오픈소스 저장소 132과제, 2026-12-20 조회). 벤더 수치는 각 사 자체 발표로 별도 표기. 하네스가 다르면 직접 비교 금지.",
      en: "AA FrontierCode-AA 2.0 (132 real open-source repo tasks, checked 2026-12-20). Vendor numbers are self-reported and shown separately. Do not compare directly across harnesses.",
    },
    max: 100,
    rows: [
      {
        id: "claude-fable-5.2",
        model: { ko: "Claude Fable 5.2", en: "Claude Fable 5.2" },
        vendor: 49.1,
        independent: 48.8,
        vendorNote: { ko: "벤더 자체 발표", en: "Vendor self-report" },
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "claude-opus-5.5",
        model: { ko: "Claude Opus 5.5", en: "Claude Opus 5.5" },
        vendor: null,
        independent: 46.9,
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "gpt-6.2-astra",
        model: { ko: "GPT-6.2 Astra", en: "GPT-6.2 Astra" },
        vendor: null,
        independent: 45.4,
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "gemini-4-neon",
        model: { ko: "Gemini 4 Neon", en: "Gemini 4 Neon" },
        vendor: 46.2,
        independent: 44.4,
        vendorNote: { ko: "Google 자체 발표", en: "Google self-report" },
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "minimax-m4",
        model: { ko: "MiniMax M4", en: "MiniMax M4" },
        vendor: null,
        independent: 32.9,
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "deepseek-1214",
        model: { ko: "DeepSeek V4.1 Flash 1214", en: "DeepSeek V4.1 Flash 1214" },
        vendor: null,
        independent: 28.4,
        independentNote: { ko: "AA(1017과 동일)", en: "AA (same as 1017)" },
      },
    ],
  },
  {
    id: "aa-index",
    tabLabel: "AA Intelligence Index v5.0.2",
    title: { ko: "Artificial Analysis Intelligence Index v5.0.2", en: "Artificial Analysis Intelligence Index v5.0.2" },
    caption: {
      ko: "AA Intelligence Index v5.0.2 기준(2026-12-16). v5.1(DeepSeek 38)·Helium 등 다른 버전 수치와 혼합하지 않습니다. 하네스가 다르면 직접 비교 금지.",
      en: "AA Intelligence Index v5.0.2 (2026-12-16). Does not mix v5.1 (DeepSeek 38), Helium or other versions. Do not compare directly across harnesses.",
    },
    max: 100,
    rows: [
      {
        id: "claude-fable-5.2",
        model: { ko: "Claude Fable 5.2", en: "Claude Fable 5.2" },
        vendor: null,
        independent: 65,
        independentNote: { ko: "AA v5.0.2", en: "AA v5.0.2" },
      },
      {
        id: "gpt-6.3-astra",
        model: { ko: "GPT-6.3 Astra", en: "GPT-6.3 Astra" },
        vendor: null,
        independent: 64,
        independentNote: { ko: "AA v5.0.2", en: "AA v5.0.2" },
      },
      {
        id: "gemini-4-neon",
        model: { ko: "Gemini 4 Neon", en: "Gemini 4 Neon" },
        vendor: null,
        independent: 62,
        independentNote: { ko: "AA 12/11 xhigh(Google 카드 v5.0.1은 61)", en: "AA 12/11 xhigh (Google card v5.0.1: 61)" },
      },
      {
        id: "claude-opus-5.5",
        model: { ko: "Claude Opus 5.5", en: "Claude Opus 5.5" },
        vendor: null,
        independent: 59,
        independentNote: { ko: "AA v5.0.2", en: "AA v5.0.2" },
      },
      {
        id: "gpt-6.2-sol",
        model: { ko: "GPT-6.2 Sol", en: "GPT-6.2 Sol" },
        vendor: null,
        independent: 57,
        independentNote: { ko: "AA v5.0.2", en: "AA v5.0.2" },
      },
      {
        id: "deepseek-1214",
        model: { ko: "DeepSeek V4.1 Flash 1214", en: "DeepSeek V4.1 Flash 1214" },
        vendor: null,
        independent: 41,
        independentNote: { ko: "AA v5.0.2 · 12/16(v5.1 38 제외)", en: "AA v5.0.2 · 12/16 (v5.1 38 excluded)" },
      },
    ],
  },
  {
    id: "agent-cost",
    tabLabel: "AA Coding Agent Index",
    title: { ko: "AA Coding Agent Index", en: "AA Coding Agent Index" },
    caption: {
      ko: "AA Coding Agent Index(하네스 포함 점수). 태스크당 비용은 보조 표기이며 별도 축이 아닙니다. 하네스가 다르면 직접 비교 금지(측정 기간 차이 포함).",
      en: "AA Coding Agent Index (harness-inclusive score). Task cost is a sub-label, not a second axis. Do not compare directly across harnesses (or measurement dates).",
    },
    max: 100,
    rows: [
      {
        id: "antigravity-neon",
        model: { ko: "Antigravity CLI + Gemini 4 Neon", en: "Antigravity CLI + Gemini 4 Neon" },
        vendor: null,
        independent: 59,
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "claude-code-fable",
        model: { ko: "Claude Code + Claude Fable 5.2", en: "Claude Code + Claude Fable 5.2" },
        vendor: null,
        independent: 58,
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "codex-gpt-6.3-astra",
        model: { ko: "Codex + GPT-6.3 Astra", en: "Codex + GPT-6.3 Astra" },
        vendor: null,
        independent: 55,
        independentNote: { ko: "AA", en: "AA" },
      },
      {
        id: "codex-gpt-6.2-astra",
        model: { ko: "Codex + GPT-6.2 Astra", en: "Codex + GPT-6.2 Astra" },
        vendor: null,
        independent: 53,
        independentNote: { ko: "AA 표기 기준", en: "AA label as published" },
      },
      {
        id: "deepseek-harness-1214",
        model: { ko: "DeepSeek Harness + DeepSeek V4.1 Flash 1214", en: "DeepSeek Harness + DeepSeek V4.1 Flash 1214" },
        vendor: null,
        independent: 49,
        independentNote: { ko: "AA · Max", en: "AA · Max" },
        costSub: { ko: "$0.43/작업", en: "$0.43/task" },
      },
    ],
  },
];

export function getBenchmark(id: string | undefined): Benchmark {
  return BENCHMARKS.find((benchmark) => benchmark.id === id) ?? BENCHMARKS[0];
}

export function benchmarkBarPercent(value: number, max: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(max) || max <= 0) return 0;
  return clampNumber((value / max) * 100, 0, 100);
}

export function benchmarkValueLabel(value: number, benchmarkId: BenchmarkId): string {
  if (benchmarkId === "aa-index" || benchmarkId === "agent-cost") {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }
  return `${value.toFixed(value % 1 === 0 ? 1 : 2)}%`;
}

// ---------------------------------------------------------------------------
// 3. CostLab
// ---------------------------------------------------------------------------

export type CostModelId = "deepseek-offpeak" | "deepseek-peak" | "gpt-sol" | "opus";

export type CostModel = {
  id: CostModelId;
  label: LText;
  shortLabel: LText;
  input: number; // USD / 1M tokens
  cacheWrite: number;
  cacheRead: number;
  output: number;
  officialDeepSeek: boolean;
  rateNote: LText;
};

export const COST_MODELS: CostModel[] = [
  {
    id: "deepseek-offpeak",
    label: { ko: "DeepSeek 공식 API(오프피크)", en: "DeepSeek official API (off-peak)" },
    shortLabel: { ko: "DeepSeek 오프피크", en: "DeepSeek off-peak" },
    input: 0.15,
    cacheWrite: 0.15,
    cacheRead: 0.003,
    output: 0.6,
    officialDeepSeek: true,
    rateNote: {
      ko: "DeepSeek 공식 API(캐시 쓰기 별도 없음 → 입력가로 가정). 오프피크 = 피크의 50%.",
      en: "DeepSeek official API (no separate cache-write fee → assumed at input rate). Off-peak = 50% of peak.",
    },
  },
  {
    id: "deepseek-peak",
    label: { ko: "DeepSeek 공식 API(피크)", en: "DeepSeek official API (peak)" },
    shortLabel: { ko: "DeepSeek 피크", en: "DeepSeek peak" },
    input: 0.3,
    cacheWrite: 0.3,
    cacheRead: 0.006,
    output: 1.2,
    officialDeepSeek: true,
    rateNote: {
      ko: "DeepSeek 공식 API(캐시 쓰기 별도 없음 → 입력가로 가정). 피크: 평일 01–04·06–10 UTC(KST 10–13·15–19).",
      en: "DeepSeek official API (no separate cache-write fee → assumed at input rate). Peak: weekdays 01–04 and 06–10 UTC (KST 10–13, 15–19).",
    },
  },
  {
    id: "gpt-sol",
    label: { ko: "GPT-6.2 Sol", en: "GPT-6.2 Sol" },
    shortLabel: { ko: "GPT-6.2 Sol", en: "GPT-6.2 Sol" },
    input: 2,
    cacheWrite: 2.5,
    cacheRead: 0.1,
    output: 10,
    officialDeepSeek: false,
    rateNote: {
      ko: "입력 $2 / 캐시 쓰기(5분) $2.50 / 캐시 읽기 $0.10 / 출력 $10 (1M 토큰, 표준·단문 컨텍스트).",
      en: "Input $2 / cache write (5 min) $2.50 / cache read $0.10 / output $10 per 1M tokens (standard, short context).",
    },
  },
  {
    id: "opus",
    label: { ko: "Claude Opus 5.5", en: "Claude Opus 5.5" },
    shortLabel: { ko: "Claude Opus 5.5", en: "Claude Opus 5.5" },
    input: 4,
    cacheWrite: 5,
    cacheRead: 0.2,
    output: 20,
    officialDeepSeek: false,
    rateNote: {
      ko: "입력 $4 / 캐시 쓰기(5분) $5.00 / 캐시 읽기 $0.20 / 출력 $20 (1M 토큰, 표준).",
      en: "Input $4 / cache write (5 min) $5.00 / cache read $0.20 / output $20 per 1M tokens (standard).",
    },
  },
];

export function getCostModel(id: string | undefined): CostModel {
  return COST_MODELS.find((model) => model.id === id) ?? COST_MODELS.find((model) => model.id === "deepseek-peak")!;
}

export type TokenProfile = {
  inputM: number; // new / cache-miss input, millions of tokens
  cacheWriteM: number;
  cacheReadM: number;
  outputM: number;
};

// dev.to heavy subscription-usage profile (2026-12-19), used only as an illustrative default.
export const HEAVY_PROFILE: TokenProfile = {
  inputM: 4,
  cacheWriteM: 20,
  cacheReadM: 352,
  outputM: 6.4,
};

export const TOKEN_INPUT_LIMITS: Record<keyof TokenProfile, { min: number; max: number; step: number }> = {
  inputM: { min: 0, max: 50, step: 0.1 },
  cacheWriteM: { min: 0, max: 100, step: 0.1 },
  cacheReadM: { min: 0, max: 1000, step: 1 },
  outputM: { min: 0, max: 50, step: 0.1 },
};

export function sanitizeTokenValue(value: number, field: keyof TokenProfile): number {
  const limits = TOKEN_INPUT_LIMITS[field];
  if (!Number.isFinite(value)) return 0;
  return clampNumber(value, limits.min, limits.max);
}

export type MonthlyCostResult = {
  usd: number;
  usdRounded: number;
  krw: number;
  breakdown: {
    inputUsd: number;
    cacheWriteUsd: number;
    cacheReadUsd: number;
    outputUsd: number;
  };
};

export function computeMonthlyCost(modelId: string | undefined, profile: TokenProfile): MonthlyCostResult {
  const model = getCostModel(modelId);
  const inputUsd = profile.inputM * model.input;
  const cacheWriteUsd = profile.cacheWriteM * model.cacheWrite;
  const cacheReadUsd = profile.cacheReadM * model.cacheRead;
  const outputUsd = profile.outputM * model.output;
  const usd = inputUsd + cacheWriteUsd + cacheReadUsd + outputUsd;
  return {
    usd,
    usdRounded: Math.round(usd * 100) / 100,
    krw: usdToKrw(usd),
    breakdown: { inputUsd, cacheWriteUsd, cacheReadUsd, outputUsd },
  };
}

export type PlanCompareRow = {
  id: string;
  name: string;
  priceLabel: LText;
  note: LText;
  promoOrConflict?: boolean;
};

export const PLAN_COMPARE_ROWS: PlanCompareRow[] = [
  {
    id: "opencode-go",
    name: "OpenCode Go",
    priceLabel: { ko: "$10/월", en: "$10/mo" },
    note: {
      ko: "DeepSeek 1214 월 $100 상당 · 5h 20% / 주 50% 캡",
      en: "DeepSeek 1214 up to $100/mo value · 5h 20% / weekly 50% caps",
    },
  },
  {
    id: "vercel-pass",
    name: "Vercel Token Pass",
    priceLabel: { ko: "$5/월", en: "$5/mo" },
    note: {
      ko: "5h 캡: $10 또는 $20 (기준 풀 불명확) · 20% 캡",
      en: "5h cap: $10 or $20 (base pool unclear) · 20% cap",
    },
  },
  {
    id: "vercel-pass-plus",
    name: "Vercel Token Pass Plus",
    priceLabel: { ko: "$20/월", en: "$20/mo" },
    note: {
      ko: "월 $100 상당 · 5h 캡 없음",
      en: "Up to $100/mo value · no 5h cap",
    },
  },
  {
    id: "commandcode-goat",
    name: "Command Code GOAT",
    priceLabel: { ko: "$10/월", en: "$10/mo" },
    note: {
      ko: "처리 수수료 별도 · ZDR 시 기본 $20",
      en: "Processing fee excluded · base $20 under ZDR",
    },
  },
  {
    id: "opendesign-go",
    name: "OpenDesign Go",
    priceLabel: { ko: "$10/월", en: "$10/mo" },
    note: {
      ko: "프로모·자료마다 다름: 캡 $18/$55 vs $10/$30, go 서브도메인 단가도 다름 → 결제 화면 확인",
      en: "Promo/sources differ: caps $18/$55 vs $10/$30, go subdomain pricing differs → verify at checkout",
    },
    promoOrConflict: true,
  },
];

export type CapPlanId =
  | "opencode-go"
  | "vercel-pass"
  | "vercel-pass-plus"
  | "commandcode-goat";

export type CapPlan = {
  id: CapPlanId;
  name: string;
  priceUsd: number;
  monthlyUsd: number;
  cap5h: { min: number; max: number } | null;
  capWeekly: number | null;
  ambiguity5h: boolean;
  resetNote: LText;
  caveat: LText;
};

export const CAP_PLANS: CapPlan[] = [
  {
    id: "opencode-go",
    name: "OpenCode Go",
    priceUsd: 10,
    monthlyUsd: 100,
    cap5h: { min: 20, max: 20 },
    capWeekly: 50,
    ambiguity5h: false,
    resetNote: {
      ko: "월 한도 $100 상당 · 5시간 캡 20%($20) · 주간 캡 50%($50, 매주 월요일 00:00 UTC 리셋) · 월간 100%($100)",
      en: "$100 monthly value · 5h cap 20% ($20) · weekly cap 50% ($50, resets Monday 00:00 UTC) · monthly 100% ($100)",
    },
    caveat: {
      ko: "DeepSeek 1214 단독 사용 기준 월 $100 상당. 5h 20%·주 50% 캡 때문에 몰아쓰기 불가.",
      en: "$100/mo value when DeepSeek 1214 is used alone. 5h 20% and weekly 50% caps prevent burst usage.",
    },
  },
  {
    id: "vercel-pass",
    name: "Vercel Token Pass",
    priceUsd: 5,
    monthlyUsd: 50,
    cap5h: { min: 10, max: 20 },
    capWeekly: null,
    ambiguity5h: true,
    resetNote: {
      ko: "DeepSeek 1214 기준 월 $50 상당 · 5시간 캡 20% = $10 또는 $20(기준 풀 불명확: $50 기준 $10, $100 풀 기준 $20) · 게시된 주간 캡 없음",
      en: "$50/mo value for DeepSeek 1214 · 5h cap 20% = $10 or $20 (base pool unclear: $10 of $50, $20 of $100) · no published weekly cap",
    },
    caveat: {
      ko: "전용 키: 5h 캡에서 429, 월 소진 시 403, 폴백 없음. 표준 키는 AI Gateway 크레딧 자동 폴백(과금). Wafer 단일 제공사, 환불·이월 없음.",
      en: "Dedicated key: 429 at the 5h cap, 403 when monthly is exhausted, no fallback. Standard keys auto-fallback to AI Gateway credits (billed). Wafer is the sole provider; no refunds or rollover.",
    },
  },
  {
    id: "vercel-pass-plus",
    name: "Vercel Token Pass Plus",
    priceUsd: 20,
    monthlyUsd: 100,
    cap5h: null,
    capWeekly: null,
    ambiguity5h: false,
    resetNote: {
      ko: "DeepSeek 1214 기준 월 $100 상당 · 5시간 캡 없음 · 게시된 주간 캡 없음 · 월간 100%($100)",
      en: "$100/mo value for DeepSeek 1214 · no 5h cap · no published weekly cap · monthly 100% ($100)",
    },
    caveat: {
      ko: "캡 없는 명확한 옵션. 전용 키 403(월 소진) 폴백 없음, 환불·이월 없음, Wafer 단일.",
      en: "The unambiguous no-cap option. Dedicated key returns 403 at monthly exhaustion with no fallback; no refunds/rollover; Wafer sole provider.",
    },
  },
  {
    id: "commandcode-goat",
    name: "Command Code GOAT",
    priceUsd: 10,
    monthlyUsd: 100,
    cap5h: { min: 20, max: 20 },
    capWeekly: 50,
    ambiguity5h: false,
    resetNote: {
      ko: "월 $100 상당(부스트) · 5시간 캡 최대 $20 · 주간 캡 최대 $50(모델별 캡 구조) · 처리 수수료 별도",
      en: "Up to $100/mo value (boost) · 5h cap up to $20 · weekly cap up to $50 (per-model caps) · processing fee excluded",
    },
    caveat: {
      ko: "처리 수수료 요율은 아직 공개되지 않았습니다. ZDR(CMD_ZDR=1) 시 부스트 미적용 → 기본 $20. 1214 ZDR 포함 여부도 확인되지 않았습니다.",
      en: "Processing fee rate not published. Under ZDR (CMD_ZDR=1) the boost is dropped → base $20. Whether 1214 supports ZDR is not verified either.",
    },
  },
];

export const EXCLUDED_CAP_PLANS: { id: string; name: string; reason: LText }[] = [
  {
    id: "opendesign-go",
    name: "OpenDesign Go",
    reason: {
      ko: "제외: 자료마다 다름 — 5h $18·7일 $55(0.42x) vs 5h $10·7일 $30(billing help). 결제 화면에서 캡 확인 필요.",
      en: "Excluded: sources differ — 5h $18 / 7d $55 (0.42x) vs 5h $10 / 7d $30 (billing help). Verify caps at checkout.",
    },
  },
];

export function getCapPlan(id: string | undefined): CapPlan {
  return CAP_PLANS.find((plan) => plan.id === id) ?? CAP_PLANS[0];
}

export const CAP_SPEND_LIMITS = {
  spend5h: { min: 0, max: 60, step: 5 },
  weekly: { min: 0, max: 120, step: 5 },
} as const;

export type CostLabTab = "token" | "caps";

// Accepts the guide/contract value "cap" and the earlier "caps" alias.
export function normalizeCostLabTab(tab: string | undefined): CostLabTab {
  return tab === "cap" || tab === "caps" ? "caps" : "token";
}

export type CapStatus = "pass" | "cap5h" | "cap5h-ambiguous" | "weekly" | "month";

export type CapEvaluation = {
  plan: CapPlan;
  spend5h: number;
  weeklySpend: number;
  monthlySpend: number; // weekly spend input is treated as the monthly spend assumption (rough estimate)
  pct5h: number | null; // vs cap5h.max
  pct5hLow: number | null; // vs cap5h.min (differs only for ambiguous Token Pass $5)
  pctWeekly: number | null;
  pctMonthly: number;
  monthlyEstimate: boolean; // true when the plan has a weekly cap, so the monthly meter is info only
  status: CapStatus;
  breaches: string[];
};

export function stepSpend(current: number, delta: number, min: number, max: number): number {
  return clampNumber(current + delta, min, max);
}

export function fiveHourTone(planId: string | undefined, spend5hInput: number): "slate" | "blue" | "amber" | "rose" {
  const plan = getCapPlan(planId);
  if (!plan.cap5h) return "slate";
  const spend = clampNumber(spend5hInput, CAP_SPEND_LIMITS.spend5h.min, CAP_SPEND_LIMITS.spend5h.max);
  if (spend > plan.cap5h.max) return "rose";
  if (plan.ambiguity5h && spend > plan.cap5h.min) return "amber";
  return "blue";
}

export function evaluateCaps(planId: string | undefined, spend5hInput: number, weeklySpendInput: number): CapEvaluation {
  const plan = getCapPlan(planId);
  const spend5h = clampNumber(spend5hInput, CAP_SPEND_LIMITS.spend5h.min, CAP_SPEND_LIMITS.spend5h.max);
  const weeklySpend = clampNumber(weeklySpendInput, CAP_SPEND_LIMITS.weekly.min, CAP_SPEND_LIMITS.weekly.max);
  // There is no separate monthly slider: the weekly spend input is used as the monthly usage assumption.
  const monthlySpend = weeklySpend;

  let pct5h: number | null = null;
  let pct5hLow: number | null = null;
  let fiveStatus: "none" | "pass" | "exceeded" | "ambiguous" = "none";

  if (plan.cap5h) {
    pct5h = Math.round((spend5h / plan.cap5h.max) * 100);
    pct5hLow = Math.round((spend5h / plan.cap5h.min) * 100);
    if (spend5h > plan.cap5h.max) fiveStatus = "exceeded";
    else if (plan.ambiguity5h && spend5h > plan.cap5h.min) fiveStatus = "ambiguous";
    else fiveStatus = "pass";
  }

  const pctWeekly = plan.capWeekly !== null ? Math.round((weeklySpend / plan.capWeekly) * 100) : null;
  const pctMonthly = Math.round((monthlySpend / plan.monthlyUsd) * 100);

  const weeklyExceeded = plan.capWeekly !== null && weeklySpend > plan.capWeekly;
  // The monthly figure reuses the weekly input as a rough monthly estimate. When a weekly cap exists,
  // the weekly cap governs first and the monthly estimate is info only (never a "month exhausted" verdict).
  const monthlyEstimate = plan.capWeekly !== null;
  const monthExhausted = !monthlyEstimate && monthlySpend > plan.monthlyUsd;

  const breaches: string[] = [];
  if (weeklyExceeded) breaches.push("weekly");
  if (fiveStatus === "exceeded") breaches.push("cap5h");
  if (fiveStatus === "ambiguous") breaches.push("cap5h-ambiguous");
  if (monthExhausted) breaches.push("month");

  const status: CapStatus = weeklyExceeded
    ? "weekly"
    : fiveStatus === "exceeded"
      ? "cap5h"
      : fiveStatus === "ambiguous"
        ? "cap5h-ambiguous"
        : monthExhausted
          ? "month"
          : "pass";

  return {
    plan,
    spend5h,
    weeklySpend,
    monthlySpend,
    pct5h,
    pct5hLow,
    pctWeekly,
    pctMonthly,
    monthlyEstimate,
    status,
    breaches,
  };
}

export const CAP_DEFAULT_SPEND = { spend5h: 15, weekly: 30 } as const;

// ---------------------------------------------------------------------------
// 4. PrivacyBadgeMatrix
// ---------------------------------------------------------------------------

export type PrivacyFilter = "all" | "sensitive" | "zdr";
export type PrivacyCompat = "ok" | "caution" | "no";
export type VerificationTag = "official" | "public" | "needs-verification" | "sources-differ";

export type PrivacyRow = {
  id: string;
  name: string;
  zdrScope: LText;
  training: LText;
  region: LText;
  requiredSetting: LText;
  tag: VerificationTag;
  details: LText[];
  compat: { sensitive: PrivacyCompat; zdr: PrivacyCompat };
};

export const PRIVACY_ROWS: PrivacyRow[] = [
  {
    id: "vercel-token-pass",
    name: "Vercel Token Pass",
    zdrScope: {
      ko: "게이트웨이+Wafer ZDR(보존·학습 안 함) 문서화. 팀 ZDR 설정이 꺼져 있어도 Token Pass 요청에 적용.",
      en: "Gateway + Wafer ZDR (no retention, no training) documented. Applies to Token Pass requests even when the team ZDR toggle is off.",
    },
    training: {
      ko: "미사용(문서 기준)",
      en: "Not used (per docs)",
    },
    region: {
      ko: "Wafer가 서빙(미국·EU)",
      en: "Served by Wafer (US/EU)",
    },
    requiredSetting: {
      ko: "Token Pass 전용 키 사용(표준 키 자동 폴백 방지) + 팀 ZDR 토글 권장",
      en: "Use a Token Pass dedicated key (prevents standard-key fallback) + keep the team ZDR toggle on",
    },
    tag: "official",
    details: [
      {
        ko: "전용 키는 5h 캡에서 429, 월 소진 시 403으로 실패하며 폴백이 없습니다. 표준 키/OIDC 토큰은 AI Gateway 크레딧으로 자동 폴백되어 다른 제공사로 라우팅·과금될 수 있습니다.",
        en: "A dedicated key fails with 429 at the 5h cap and 403 at monthly exhaustion, with no fallback. Standard keys/OIDC tokens auto-fallback to AI Gateway credits, which can route to another provider and bill you.",
      },
      {
        ko: "ZDR 범위는 게이트웨이+Wafer 문서 기준이며, Wafer 단일 제공사·5시간 캡·환불·이월 없음은 별도 확인이 필요합니다.",
        en: "The ZDR scope is per the gateway + Wafer docs; Wafer-only serving, the 5-hour cap and no-refund/no-rollover terms need separate confirmation.",
      },
    ],
    compat: { sensitive: "ok", zdr: "ok" },
  },
  {
    id: "vercel-ai-gateway",
    name: "Vercel AI Gateway",
    zdrScope: {
      ko: "제공사별 ZDR 별도 토글. Standard ZDR = 제공사 자체 신고, Audited ZDR(2026-12-17 출시) = 감사 통과 제공사만(Standard는 하이퍼스케일러/프론티어랩, Strict는 독립 감사 제공사만, 첫 통과 Baseten·Modal).",
      en: "Per-provider ZDR toggle. Standard ZDR = provider self-report; Audited ZDR (launched 2026-12-17) = audited providers only (Standard: hyperscalers/frontier labs, Strict: independently audited only; first pass Baseten and Modal).",
    },
    training: {
      ko: "게이트웨이 자체는 요청 완료 후 삭제·미학습, 제공사 정책은 별도",
      en: "Gateway deletes after request and does not train; provider policies apply separately",
    },
    region: {
      ko: "Regional Hosting(US/EU 진입점), Regional Inference(US/EU/AU/JP 핀), 제공사 HQ 국가 필터, Allowlist",
      en: "Regional Hosting (US/EU entry points), Regional Inference (US/EU/AU/JP pin), provider HQ filter, allowlist",
    },
    requiredSetting: {
      ko: "제공사별 ZDR 토글 + (필요 시) Audited ZDR 유료 애드온 + No Fallback으로 폴백 차단",
      en: "Per-provider ZDR toggle + (if needed) paid Audited ZDR add-on + No Fallback to block fallback",
    },
    tag: "official",
    details: [
      {
        ko: "팀 전체 ZDR/Audited ZDR은 $0.10/1,000요청, No Fallback은 $0.20/1,000요청의 부가 요금이 있습니다. Standard 키 폴백을 켜 두면 ZDR 밖 제공사로 라우팅될 수 있습니다.",
        en: "Team-wide ZDR/Audited ZDR costs $0.10 per 1,000 requests and No Fallback costs $0.20 per 1,000 requests. Leaving standard-key fallback on can route outside ZDR.",
      },
      {
        ko: "1214 표준 ZDR 표: Yes 9곳(Relace, Parasail, Fireworks, Particle.AI, Baseten, Modal, Wafer, Runware, Together AI) / No 5곳(DeepSeek, Inference.net, Boundless, Pareto, DeepInfra). Audited ZDR은 별도로 더 작은 집합입니다.",
        en: "1214 standard ZDR table: Yes at 9 (Relace, Parasail, Fireworks, Particle.AI, Baseten, Modal, Wafer, Runware, Together AI) / No at 5 (DeepSeek, Inference.net, Boundless, Pareto, DeepInfra). Audited ZDR is a separate, smaller set.",
      },
    ],
    compat: { sensitive: "caution", zdr: "ok" },
  },
  {
    id: "opencode-go",
    name: "OpenCode Go",
    zdrScope: {
      ko: "DeepSeek 1214 0일 보존(ZDR 계약, 2026-12-31까지 유효)으로 문서화되어 있으나 zdr 플래그가 true/false로 흔들린 사례 보고(#70897).",
      en: "DeepSeek 1214 is documented as 0-day retention (ZDR contract valid until 2026-12-31), but issue #70897 reports the zdr flag flipping true/false.",
    },
    training: {
      ko: "기본 학습 엔드포인트 차단",
      en: "Training endpoints blocked by default",
    },
    region: {
      ko: "기본 EU/US만 허용. 1214는 Settings › Privacy에서 Global 리전 옵트인 필요. 중국 호스팅 옵트인이 꺼져 있는데도 호출이 성공한 사례 보고(#71643).",
      en: "EU/US only by default. 1214 requires a Global region opt-in in Settings › Privacy. Issue #71643 reports calls succeeding with China hosting opt-in off.",
    },
    requiredSetting: {
      ko: "Global 리전 옵트인 + 1214 zdr 플래그 확인 + 2026-12-31 이후 계약 갱신 여부 확인",
      en: "Global region opt-in + verify the 1214 zdr flag + check contract renewal after 2026-12-31",
    },
    tag: "public",
    details: [
      {
        ko: "OpenCode Console(종량제, 미국·EU)과 별개 상품입니다. #70897·#71643은 커뮤니티 이슈 보고이며, 실제 호스팅 국가·제공사와 12/31 이후 갱신 여부는 아직 확인되지 않았습니다.",
        en: "Separate product from OpenCode Console (usage-based, US/EU). #70897 and #71643 are community issue reports; actual hosting country/provider and renewal after 12/31 are not yet verified.",
      },
      {
        ko: "계약은 매월 갱신되며 2026-12-31까지 유효하다고 공식 표에 적혀 있습니다.",
        en: "The official table says the contract renews monthly and is valid through 2026-12-31.",
      },
    ],
    compat: { sensitive: "caution", zdr: "caution" },
  },
  {
    id: "opencode-console",
    name: "OpenCode Console",
    zdrScope: {
      ko: "전체 모델 미국·EU 호스팅, 제공사 ZDR·학습 미사용 원칙. 무료 모델·배치 등 예외가 있습니다.",
      en: "All models hosted in the US/EU; provider ZDR and no-training principle. Exceptions exist for free models, batch, etc.",
    },
    training: {
      ko: "미사용 원칙(무료 모델 일부 예외)",
      en: "No-training principle (some free-model exceptions)",
    },
    region: {
      ko: "미국·EU",
      en: "US/EU",
    },
    requiredSetting: {
      ko: "유료 모델 사용 + 무료 모델·배치 예외 여부 확인",
      en: "Use paid models + check free-model/batch exceptions",
    },
    tag: "official",
    details: [
      {
        ko: "Go 구독과 별개인 종량제 게이트웨이(구 Zen)입니다. 크레딧 구매 시 수수료 4.6% + $0.31. 무료 모델은 OpenCode 전용이며 데이터 정책 예외가 있을 수 있습니다.",
        en: "Usage-based gateway (formerly Zen), separate from the Go subscription. Credit purchases carry a 4.6% + $0.31 fee. Free models are OpenCode-only and may have data-policy exceptions.",
      },
    ],
    compat: { sensitive: "ok", zdr: "ok" },
  },
  {
    id: "opendesign",
    name: "OpenDesign",
    zdrScope: {
      ko: "자사 측 ZDR만 주장(프롬프트·응답 미저장). 상류 제공사 보존 정책은 별도이며 엔드투엔드 ZDR이 아니라고 공식 X가 명시.",
      en: "Company-side ZDR only (no prompt/response storage). Upstream provider retention applies separately, and official X states it is not end-to-end ZDR.",
    },
    training: {
      ko: "자사 모델 학습에 의도적으로 미사용(상류 정책 별도)",
      en: "Not intentionally used for own model training (upstream policies separate)",
    },
    region: {
      ko: "서버 위치 비공개(글로벌 클라우드, 역외 이전 가능)",
      en: "Server location unpublished (global cloud, cross-border transfer possible)",
    },
    requiredSetting: {
      ko: "상류 제공사·리전 확인 불가 → DPA·약관 별도 확인 필요",
      en: "Upstream provider/region cannot be verified → review DPA/terms separately",
    },
    tag: "public",
    details: [
      {
        ko: "공식 X(@OpenDesignHQ, 2026-10-21)가 '자사 측 ZDR은 지원하지만 모델 요청은 상류 제공사로 가며 그들의 보존 정책이 적용되고 엔드투엔드 ZDR 약속은 아니다'라고 밝혔습니다.",
        en: "Official X (@OpenDesignHQ, 2026-10-21) states it supports company-side ZDR, but model requests go to upstream providers under their retention policies and this is not an end-to-end ZDR promise.",
      },
      {
        ko: "go.open-design.ai의 'Prompt Storage Zero' 문구는 공식 요금표·프라이버시 정책에 동일 문구가 없습니다. 서버 위치는 아직 공개되지 않았습니다.",
        en: "The 'Prompt Storage Zero' wording on go.open-design.ai does not appear in the official pricing/privacy docs. Server location has not been published.",
      },
    ],
    compat: { sensitive: "no", zdr: "no" },
  },
  {
    id: "command-code",
    name: "Command Code",
    zdrScope: {
      ko: "기본 AI 요청 내용 최대 30일 보존, 무료 모델 세션은 모델 개선에 사용될 수 있음. ZDR은 요청 시 강제.",
      en: "AI request content retained up to 30 days by default; free-model sessions may be used for model improvement. ZDR must be forced per request.",
    },
    training: {
      ko: "기본 학습 가능(무료/프로모 모델), ZDR 시 학습 금지",
      en: "Training possible by default (free/promo models); blocked under ZDR",
    },
    region: {
      ko: "상용 모델은 미국(요청 시 EU), 오픈소스 모델은 미국·EU·싱가포르 라우팅",
      en: "Commercial models in the US (EU on request); open models routed to US/EU/Singapore",
    },
    requiredSetting: {
      ko: "CLI `CMD_ZDR=1` 또는 API `x-cmd-zdr: 1` (ZDR 불가 시 422 실패, 폴백 없음)",
      en: "CLI `CMD_ZDR=1` or API `x-cmd-zdr: 1` (fails 422 when no ZDR provider, no fallback)",
    },
    tag: "official",
    details: [
      {
        ko: "ZDR 시 부스트가 적용되지 않아 GOAT $100 → 기본 $20 한도로 내려갑니다. DeepSeek 1214 ZDR 포함 여부는 아직 확인되지 않았으며 처리 수수료 요율도 공개되지 않았습니다.",
        en: "Under ZDR the boost is dropped, so GOAT falls from $100 to the $20 base limit. Whether DeepSeek 1214 supports ZDR is not yet verified, and the processing-fee rate is not published either.",
      },
      {
        ko: "2026-12-23 00:00 UTC부터 GOAT/Pro/Max Provider API는 세션 ID 헤더가 없으면 400(session_id_required)입니다. 오픈모델은 Vercel·Cloudflare·OpenRouter 경유이며 실질 보존은 최종 상류에 달림.",
        en: "From 2026-12-23 00:00 UTC, the GOAT/Pro/Max Provider API returns 400 (session_id_required) without a session ID header. Open models route via Vercel, Cloudflare and OpenRouter, so actual retention depends on the final upstream.",
      },
    ],
    compat: { sensitive: "caution", zdr: "caution" },
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    zdrScope: {
      ko: "오퍼레이터는 프롬프트·완성 기본 미저장·미학습. 엔드포인트별 ZDR / Safety Retention / Retention and Training 등급으로 나뉨.",
      en: "Operator does not store/train on prompts/completions by default. Endpoints have tiers: ZDR / Safety Retention / Retention and Training.",
    },
    training: {
      ko: "오퍼레이터 기본 미학습, 호스트 등급에 따라 학습 가능",
      en: "Operator does not train by default; hosts may train depending on tier",
    },
    region: {
      ko: "EU/US 인리전 라우팅(Business/Enterprise)이 있으나 DeepSeek 1214는 EU 인리전 미지원",
      en: "EU/US in-region routing exists (Business/Enterprise), but DeepSeek 1214 has no EU in-region routing",
    },
    requiredSetting: {
      ko: "`provider.zdr: true` + ZDR 엔드포인트 핀 + 필요 시 계정 ZDR 설정",
      en: "`provider.zdr: true` + pin a ZDR endpoint + account ZDR setting if needed",
    },
    tag: "official",
    details: [
      {
        ko: "프롬프트 캐싱은 ZDR 위반으로 보지 않아 캐시 허용 엔드포인트로 라우팅될 수 있습니다. BYOK 키도 계정 ZDR/데이터 정책을 우회하지 못하며, 키에 ZDR 선언을 해도 OpenRouter는 검증하지 않습니다.",
        en: "Prompt caching is not treated as a ZDR violation, so requests may route to cache-enabled endpoints. BYOK keys do not bypass account ZDR/data policy, and OpenRouter does not verify ZDR claims on keys.",
      },
      {
        ko: "무료 플랜은 데이터 정책 라우팅이 빠지며, 카드 충전 수수료 5.5%($0.80 최소)가 있습니다.",
        en: "The free plan omits data-policy routing; card top-ups carry a 5.5% fee ($0.80 minimum).",
      },
    ],
    compat: { sensitive: "caution", zdr: "caution" },
  },
  {
    id: "deepseek-official",
    name: "DeepSeek 공식 API",
    zdrScope: {
      ko: "ZDR 없음. 입력을 모델 학습·개선에 사용할 수 있음(옵트아웃 권리 존재).",
      en: "No ZDR. Inputs may be used to train/improve models (opt-out right exists).",
    },
    training: {
      ko: "가능(옵트아웃 설정 존재)",
      en: "Possible (opt-out setting exists)",
    },
    region: {
      ko: "중화인민공화국 서버",
      en: "Servers in the People's Republic of China",
    },
    requiredSetting: {
      ko: "민감 코드·고객 데이터 사용 금지 → ZDR을 지원하는 다른 경로 사용",
      en: "Do not use for sensitive code/customer data → use another ZDR-capable path",
    },
    tag: "official",
    details: [
      {
        ko: "프라이버시 정책상 옵트아웃 권리가 있으나 중국 서버·데이터 주권 리스크는 별개입니다. 민감 코드에는 부적합합니다.",
        en: "The privacy policy offers an opt-out, but China-hosted servers and data-sovereignty risk remain separate. Unsuitable for sensitive code.",
      },
    ],
    compat: { sensitive: "no", zdr: "no" },
  },
  {
    id: "deepinfra",
    name: "DeepInfra",
    zdrScope: {
      ko: "모델 페이지 'Zero retention' 주장 vs Vercel AI Gateway ZDR 표 'No' 표기 — 출처 상충.",
      en: "Model page claims 'Zero retention' vs Vercel AI Gateway ZDR table says 'No' — sources conflict.",
    },
    training: {
      ko: "자료마다 달라 확인이 필요합니다",
      en: "Sources differ; needs verification",
    },
    region: {
      ko: "미국(자사 표기 기준, 세부 사항 확인 필요)",
      en: "US (per vendor page; details need verification)",
    },
    requiredSetting: {
      ko: "가입 전 약관·ZDR 범위 직접 확인 필요",
      en: "Verify terms and ZDR scope directly before signing up",
    },
    tag: "sources-differ",
    details: [
      {
        ko: "Vercel 표에는 No, DeepInfra 모델 페이지에는 Zero retention·fp8 표기가 있습니다. 51% 프로모션 종료일은 미공개입니다. 민감 코드 경로로 확정하기 전 추가 확인이 필요합니다.",
        en: "Vercel's table says No while DeepInfra's model page says Zero retention and fp8. The 51% promotion has no end date. Confirm further before relying on it for sensitive code.",
      },
    ],
    compat: { sensitive: "no", zdr: "no" },
  },
  {
    id: "fireworks",
    name: "Fireworks AI",
    zdrScope: {
      ko: "Vercel AI Gateway ZDR 표에서 Yes로 표기(표준 ZDR 기준).",
      en: "Listed as Yes in the Vercel AI Gateway ZDR table (standard ZDR).",
    },
    training: {
      ko: "표 기준 ZDR(학습 미사용)",
      en: "ZDR per table (no training)",
    },
    region: {
      ko: "서버리스 위치 비공개(US 전용 엔드포인트 별도)",
      en: "Serverless location unpublished (separate US-only endpoint)",
    },
    requiredSetting: {
      ko: "Vercel ZDR 토글 + Fireworks 약관·ZDR 범위 직접 확인",
      en: "Vercel ZDR toggle + verify Fireworks terms/ZDR scope directly",
    },
    tag: "official",
    details: [
      {
        ko: "Vercel 표에서 ZDR=Yes인 것은 확인되지만 Fireworks 자체 계약 조건은 별도 확인이 필요합니다. Standard $0.15/$0.60, US 엔드포인트 $0.1875/$0.75입니다.",
        en: "Vercel's table lists ZDR=Yes, but Fireworks' own contract terms need separate verification. Standard $0.15/$0.60; US endpoint $0.1875/$0.75.",
      },
    ],
    compat: { sensitive: "ok", zdr: "ok" },
  },
  {
    id: "together",
    name: "Together AI",
    zdrScope: {
      ko: "Vercel AI Gateway ZDR 표에서 Yes로 표기(표준 ZDR 기준).",
      en: "Listed as Yes in the Vercel AI Gateway ZDR table (standard ZDR).",
    },
    training: {
      ko: "표 기준 ZDR(학습 미사용)",
      en: "ZDR per table (no training)",
    },
    region: {
      ko: "미국 중심(US-only 엔드포인트 별도 +25%)",
      en: "US-centric (separate US-only endpoint, +25%)",
    },
    requiredSetting: {
      ko: "Vercel ZDR 토글 + Together 약관·ZDR 범위 직접 확인",
      en: "Vercel ZDR toggle + verify Together terms/ZDR scope directly",
    },
    tag: "official",
    details: [
      {
        ko: "Vercel 표 ZDR=Yes는 확인되지만 자체 계약 조건은 별도 확인이 필요합니다. 1214는 FP4 양자화로 표기되며 표준 $0.24/$0.96, US-only $0.30/$1.20입니다.",
        en: "Vercel's table lists ZDR=Yes, but its own contract terms need separate verification. 1214 is listed as FP4 quantized; standard $0.24/$0.96, US-only $0.30/$1.20.",
      },
    ],
    compat: { sensitive: "ok", zdr: "ok" },
  },
];

export function getPrivacyRow(id: string): PrivacyRow | undefined {
  return PRIVACY_ROWS.find((row) => row.id === id);
}

export type OrderedPrivacyRow = {
  row: PrivacyRow;
  compat: PrivacyCompat;
  dimmed: boolean;
  reason: LText | null;
};

const COMPAT_RANK: Record<PrivacyCompat, number> = { ok: 0, caution: 1, no: 2 };

export function privacyCompat(row: PrivacyRow, filter: PrivacyFilter): PrivacyCompat {
  if (filter === "all") return "ok";
  return row.compat[filter];
}

export function privacyReason(row: PrivacyRow, filter: PrivacyFilter): LText | null {
  if (filter === "all") return null;
  const compat = privacyCompat(row, filter);
  if (compat === "ok") {
    return {
      ko: `조건 충족: ${row.requiredSetting.ko}`,
      en: `Meets conditions: ${row.requiredSetting.en}`,
    };
  }
  if (compat === "caution") {
    return {
      ko: `조건부: ${row.requiredSetting.ko}`,
      en: `Conditional: ${row.requiredSetting.en}`,
    };
  }
  return {
    ko: `부적합: ${row.zdrScope.ko}`,
    en: `Not suitable: ${row.zdrScope.en}`,
  };
}

// Stable ordering: compatible rows first, incompatible rows last (kept visible + dimmed).
export function orderPrivacyRows(filter: PrivacyFilter, rows: PrivacyRow[] = PRIVACY_ROWS): OrderedPrivacyRow[] {
  const decorated = rows.map((row, index) => ({
    row,
    index,
    compat: privacyCompat(row, filter),
  }));
  if (filter !== "all") {
    decorated.sort((a, b) => {
      const rank = COMPAT_RANK[a.compat] - COMPAT_RANK[b.compat];
      return rank !== 0 ? rank : a.index - b.index;
    });
  }
  return decorated.map(({ row, compat }) => ({
    row,
    compat,
    dimmed: filter !== "all" && compat === "no",
    reason: privacyReason(row, filter),
  }));
}

export const PRIVACY_TAKEAWAY: LText = {
  ko: "민감 코드라면 조건이 문서에 가장 명시적인 경로는 Vercel Token Pass(전용 키)지만, Wafer 단일·5h 캡·환불 없음은 별도 확인",
  en: "For sensitive code, the path whose conditions are most explicitly documented is Vercel Token Pass (dedicated key), but Wafer-only serving, the 5h cap and no refunds need separate confirmation",
};

// ---------------------------------------------------------------------------
// 5. MigrationPlanner
// ---------------------------------------------------------------------------

export type MigrationSubscription =
  | "none"
  | "claude-pro"
  | "claude-max"
  | "chatgpt-plus"
  | "chatgpt-pro"
  | "copilot-pro"
  | "cursor-plus"
  | "google-ai-pro";

export type MigrationBudget = "under10" | "under20" | "under30" | "over30";
export type MigrationSensitivity = "public" | "personal" | "company";
export type MigrationIntensity = "light" | "medium" | "heavy";
export type MigrationNeed = "coding" | "design" | "hybrid";

export type MigrationInput = {
  subscription: MigrationSubscription;
  budget: MigrationBudget;
  sensitivity: MigrationSensitivity;
  intensity: MigrationIntensity;
  need: MigrationNeed;
};

export type PersonaId = "value" | "vercel-zdr" | "hybrid" | "design";

export type Persona = {
  id: PersonaId;
  title: LText;
  priceLabel: LText;
  priceRange: { min: number; max: number } | null; // null = hybrid (current + add-on)
  summary: LText;
  options: LText[];
  caveats: LText[];
};

export const MIGRATION_PERSONAS: Record<PersonaId, Persona> = {
  value: {
    id: "value",
    title: { ko: "가성비 단독", en: "Value-only" },
    priceLabel: { ko: "$5~$10/월", en: "$5–$10/mo" },
    priceRange: { min: 5, max: 10 },
    summary: {
      ko: "프론티어 구독을 빼고 오픈웨이트 정액/소액 경로 하나로 코딩을 처리합니다.",
      en: "Drop the frontier subscription and run coding through one low-cost open-weight plan.",
    },
    options: [
      { ko: "Vercel Token Pass $5 (ZDR 포함, 5h 캡 기준 풀 불명확)", en: "Vercel Token Pass $5 (ZDR included, 5h cap base pool unclear)" },
      { ko: "OpenCode Go $10 (DeepSeek 1214 월 $100 상당, 5h 20%·주 50% 캡)", en: "OpenCode Go $10 (DeepSeek 1214 up to $100/mo, 5h 20% and weekly 50% caps)" },
      { ko: "Command Code GOAT $10 (처리 수수료 별도, ZDR 시 기본 $20)", en: "Command Code GOAT $10 (processing fee excluded, $20 base under ZDR)" },
    ],
    caveats: [
      { ko: "OpenCode Go는 DeepSeek 1214 사용 시 Global 리전 옵트인 필요, ZDR 계약 2026-12-31까지, zdr 플래그 변동 보고.", en: "OpenCode Go needs Global region opt-in for DeepSeek 1214, the ZDR contract runs only through 2026-12-31, and the zdr flag has been reported unstable." },
      { ko: "Command Code GOAT + CMD_ZDR=1은 조건부: 1214 ZDR 포함 여부는 확인 필요, ZDR 시 $100 → $20 기본 한도, 처리 수수료 요율은 공개되지 않았습니다.", en: "Command Code GOAT + CMD_ZDR=1 is conditional: 1214 ZDR support needs verification, ZDR drops $100 → $20 base, processing-fee rate not published." },
      { ko: "Vercel Token Pass $5는 5h 캡이 $10 또는 $20으로 불명확하고 Wafer 단일·환불 없음.", en: "Vercel Token Pass $5 has an unclear 5h cap ($10 or $20), Wafer-only serving and no refunds." },
    ],
  },
  "vercel-zdr": {
    id: "vercel-zdr",
    title: { ko: "Vercel·ZDR", en: "Vercel · ZDR" },
    priceLabel: { ko: "$5~$20/월", en: "$5–$20/mo" },
    priceRange: { min: 5, max: 20 },
    summary: {
      ko: "게이트웨이 경유로 ZDR 조건이 문서에 비교적 명시적인 경로를 씁니다.",
      en: "Use the gateway route whose ZDR conditions are relatively explicit in the docs.",
    },
    options: [
      { ko: "Vercel Token Pass $5 (전용 키, 5h 캡 기준 풀 불명확)", en: "Vercel Token Pass $5 (dedicated key, 5h cap base pool unclear)" },
      { ko: "Vercel Token Pass Plus $20 (5h 캡 없음, 회사 민감 코드 우선 후보)", en: "Vercel Token Pass Plus $20 (no 5h cap, preferred for company-sensitive code)" },
    ],
    caveats: [
      { ko: "회사 민감 코드는 Token Pass Plus $20 또는 AI Gateway에서 제공사 ZDR 핀 + No Fallback + 폴백 주의. Standard ZDR은 자체 신고, Audited ZDR은 Baseten·Modal 등 감사 통과 제공사만.", en: "For company-sensitive code use Token Pass Plus $20, or pin provider ZDR + No Fallback on AI Gateway and watch for fallback. Standard ZDR is self-reported; Audited ZDR covers only audited providers such as Baseten and Modal." },
      { ko: "Token Pass 전용 키는 5h 캡 429·월 소진 403·폴백 없음, Wafer 단일, 환불·이월 없음. 표준 키는 AI Gateway 크레딧으로 자동 폴백될 수 있음.", en: "Token Pass dedicated keys hit 429 at the 5h cap and 403 at monthly exhaustion with no fallback; Wafer is the sole provider; no refunds/rollover. Standard keys can auto-fallback to AI Gateway credits." },
    ],
  },
  hybrid: {
    id: "hybrid",
    title: { ko: "하이브리드", en: "Hybrid" },
    priceLabel: { ko: "현재 구독 + $5~$10/월", en: "Current subscription + $5–$10/mo" },
    priceRange: null,
    summary: {
      ko: "프론티어 구독은 유지하고 어려운 작업·오버리지 회피용 보조 경로를 $5~$10만 추가합니다.",
      en: "Keep the frontier subscription and add one $5–$10 helper lane for hard tasks or overage avoidance.",
    },
    options: [
      { ko: "현재 구독 유지 + Vercel Token Pass $5 또는 OpenCode Go $10 보조", en: "Keep current subscription + Vercel Token Pass $5 or OpenCode Go $10 as a helper lane" },
      { ko: "다운그레이드(예: Max → Pro)로 차액을 보조 경로에 배정", en: "Downgrade (e.g. Max → Pro) and assign the difference to the helper lane" },
    ],
    caveats: [
      { ko: "이중 지출 경고: 구독을 유지한 채 API를 추가하면 지출은 늘어납니다. 티어 다운그레이드나 오버리지 회피가 있을 때만 의미가 있습니다.", en: "Double-spend warning: adding an API while keeping the subscription only raises spend. It pays off only with a tier downgrade or avoided overage." },
      { ko: "절감은 해지·다운그레이드한 다음 달부터 발생합니다. 4주 검증 전에 결제를 약정하지 않습니다.", en: "Savings start the month after cancelling/downgrading. Do not commit to annual billing before the 4-week check." },
    ],
  },
  design: {
    id: "design",
    title: { ko: "디자인 겸용", en: "Design + coding" },
    priceLabel: { ko: "$10~$30/월", en: "$10–$30/mo" },
    priceRange: { min: 10, max: 30 },
    summary: {
      ko: "OpenDesign Go $10으로 디자인 워크스페이스와 Coding Plan을 쓰고, 필요하면 프론티어 구독 $20을 선택적으로 더합니다.",
      en: "Use OpenDesign Go $10 for the design workspace and Coding Plan, optionally adding a $20 frontier subscription.",
    },
    options: [
      { ko: "OpenDesign Go $10 (Coding Plan 월 $220 상당·0.42x는 한시 프로모)", en: "OpenDesign Go $10 (Coding Plan up to $220/mo value, 0.42x is a temporary promo)" },
      { ko: "선택: 프론티어 구독 $20 추가(디자인 외 어려운 코딩용)", en: "Optional: add a $20 frontier subscription for hard coding beyond design" },
    ],
    caveats: [
      { ko: "OpenDesign은 자사 측 ZDR만 주장하며 엔드투엔드 ZDR이 아닙니다(공식 X). 서버 위치·라우팅 비공개 → 회사 민감 코드 경로로는 부적합.", en: "OpenDesign claims company-side ZDR only and is not end-to-end ZDR (official X). Server location/routing unpublished → unsuitable for company-sensitive code." },
      { ko: "캡은 자료마다 다름: 5h $18·7일 $55 vs 5h $10·7일 $30, go.open-design.ai 단가도 자료마다 다름 → 결제 화면 확인. 월 크레딧 이월 없음.", en: "Caps differ by source: 5h $18 / 7d $55 vs 5h $10 / 7d $30, and go.open-design.ai pricing also differs → verify at checkout. Monthly credits do not roll over." },
    ],
  },
};

export const MIGRATION_SUBSCRIPTIONS: {
  id: MigrationSubscription;
  label: string;
  priceUsd: number;
  note?: LText;
}[] = [
  { id: "none", label: "—", priceUsd: 0 },
  { id: "claude-pro", label: "Claude Pro", priceUsd: 20 },
  { id: "claude-max", label: "Claude Max", priceUsd: 100, note: { ko: "Max 5x 기준(Ultra $200 별도)", en: "Max 5x basis (Ultra $200 separate)" } },
  { id: "chatgpt-plus", label: "ChatGPT Plus", priceUsd: 20 },
  { id: "chatgpt-pro", label: "ChatGPT Pro", priceUsd: 100, note: { ko: "Pro 100 기준(Pro 100/200/500)", en: "Pro 100 basis (Pro 100/200/500)" } },
  { id: "copilot-pro", label: "GitHub Copilot Pro", priceUsd: 10 },
  { id: "cursor-plus", label: "Cursor (Grok Build) Plus", priceUsd: 8 },
  { id: "google-ai-pro", label: "Google AI Pro", priceUsd: 19.99 },
];

export function getSubscriptionPrice(id: MigrationSubscription): number {
  return MIGRATION_SUBSCRIPTIONS.find((item) => item.id === id)?.priceUsd ?? 0;
}

export const MIGRATION_BUDGETS: { id: MigrationBudget; label: LText }[] = [
  { id: "under10", label: { ko: "~$10/월", en: "up to $10/mo" } },
  { id: "under20", label: { ko: "~$20/월", en: "up to $20/mo" } },
  { id: "under30", label: { ko: "~$30/월", en: "up to $30/mo" } },
  { id: "over30", label: { ko: "$30+/월", en: "$30+/mo" } },
];

export const MIGRATION_SENSITIVITIES: { id: MigrationSensitivity; label: LText }[] = [
  { id: "public", label: { ko: "공개·실험 코드", en: "Public / experimental code" } },
  { id: "personal", label: { ko: "개인 코드", en: "Personal code" } },
  { id: "company", label: { ko: "회사·고객 민감 코드", en: "Company / customer sensitive code" } },
];

export const MIGRATION_INTENSITIES: { id: MigrationIntensity; label: LText }[] = [
  { id: "light", label: { ko: "가벼움 (주 몇 회)", en: "Light (a few times a week)" } },
  { id: "medium", label: { ko: "보통 (평일 사용)", en: "Medium (weekday use)" } },
  { id: "heavy", label: { ko: "무거움 (매일 장시간)", en: "Heavy (daily long sessions)" } },
];

export const MIGRATION_NEEDS: { id: MigrationNeed; label: LText }[] = [
  { id: "coding", label: { ko: "코딩 중심", en: "Coding-focused" } },
  { id: "design", label: { ko: "디자인·프로토타입 중심", en: "Design / prototyping-focused" } },
  { id: "hybrid", label: { ko: "코딩+하이브리드", en: "Coding + hybrid" } },
];

export const MIGRATION_DEFAULTS: MigrationInput = {
  subscription: "claude-pro",
  budget: "under20",
  sensitivity: "personal",
  intensity: "medium",
  need: "coding",
};

// Deterministic persona mapping. Exhaustive over all 8×4×3×3×3 input combinations.
export function recommendMigration(input: MigrationInput): { primary: PersonaId; alternative: PersonaId } {
  const hasSub = input.subscription !== "none";

  // Design need is served by the design combo unless company-sensitive code overrides it.
  if (input.need === "design" && input.sensitivity !== "company") {
    return { primary: "design", alternative: hasSub ? "hybrid" : "value" };
  }

  // Company-sensitive code always starts from the documented ZDR gateway path.
  if (input.sensitivity === "company") {
    const alternative: PersonaId = input.need === "design" ? "design" : hasSub ? "hybrid" : "value";
    return { primary: "vercel-zdr", alternative };
  }

  // No existing subscription: start with value-only; hybrid needs an existing subscription.
  if (!hasSub) {
    return { primary: "value", alternative: input.need === "design" ? "design" : "vercel-zdr" };
  }

  // Existing subscription + public/personal sensitivity.
  if (input.need === "hybrid") {
    return { primary: "hybrid", alternative: "vercel-zdr" };
  }
  if (input.intensity === "light" || input.budget === "under10") {
    return { primary: "value", alternative: "hybrid" };
  }
  if (input.budget === "under20") {
    return { primary: "vercel-zdr", alternative: "hybrid" };
  }
  return { primary: "hybrid", alternative: "vercel-zdr" };
}

export type MigrationCostSummary = {
  currentUsd: number;
  primaryRange: { min: number; max: number }; // total monthly spend of the primary combo
  savings: { min: number; max: number } | null; // null when no current subscription
  keepsSubscriptionAddsSpend: boolean; // true when primary is hybrid with an existing subscription
  alternativeSavings: { min: number; max: number } | null; // cancel/downgrade case when primary is hybrid
};

export function personaMonthlyRange(persona: PersonaId, currentUsd: number): { min: number; max: number } {
  if (persona === "hybrid") {
    return { min: currentUsd + 5, max: currentUsd + 10 };
  }
  const range = MIGRATION_PERSONAS[persona].priceRange!;
  return { min: range.min, max: range.max };
}

function savingsFrom(currentUsd: number, range: { min: number; max: number }): { min: number; max: number } {
  return {
    min: Math.max(0, currentUsd - range.max),
    max: Math.max(0, currentUsd - range.min),
  };
}

export function summarizeMigrationCost(input: MigrationInput): MigrationCostSummary {
  const currentUsd = getSubscriptionPrice(input.subscription);
  const { primary, alternative } = recommendMigration(input);
  const primaryRange = personaMonthlyRange(primary, currentUsd);
  const hasSub = input.subscription !== "none";
  if (!hasSub) {
    return {
      currentUsd: 0,
      primaryRange,
      savings: null,
      keepsSubscriptionAddsSpend: false,
      alternativeSavings: null,
    };
  }
  if (primary === "hybrid") {
    return {
      currentUsd,
      primaryRange,
      savings: savingsFrom(currentUsd, personaMonthlyRange(alternative, currentUsd)),
      keepsSubscriptionAddsSpend: true,
      alternativeSavings: savingsFrom(currentUsd, personaMonthlyRange(alternative, currentUsd)),
    };
  }
  return {
    currentUsd,
    primaryRange,
    savings: savingsFrom(currentUsd, primaryRange),
    keepsSubscriptionAddsSpend: false,
    alternativeSavings: null,
  };
}

export type ChecklistWeek = {
  week: number;
  title: LText;
  body: LText;
};

export const MIGRATION_CHECKLIST: ChecklistWeek[] = [
  {
    week: 1,
    title: { ko: "1주차 — 기준선 측정", en: "Week 1 — Baseline" },
    body: {
      ko: "지금 구독에서 과제 난이도×민감도를 기록하고 실제 작업 수·턴·토큰·비용을 남깁니다. 측정 없이 해지하지 않습니다.",
      en: "Log task difficulty × sensitivity on the current subscription and record actual task count, turns, tokens and cost. Do not cancel without a baseline.",
    },
  },
  {
    week: 2,
    title: { ko: "2주차 — 보조 레인 하나 추가", en: "Week 2 — Add one lane" },
    body: {
      ko: "오픈웨이트 경로 하나만 추가합니다. 2~3주차 스모크 기간(2주)이 유일한 이중 지출 기간입니다. 구독 유지 상태의 추가 지출은 절감이 아닙니다.",
      en: "Add only one open-weight lane. The week 2–3 smoke period (2 weeks) is the only double-spend period. Extra spend while keeping the subscription is not savings.",
    },
  },
  {
    week: 3,
    title: { ko: "3주차 — 라우팅·스모크 테스트", en: "Week 3 — Routing & smoke test" },
    body: {
      ko: "같은 하네스에서 실제 과제 10~30개로 스모크 테스트하고 턴·토큰·비용을 기록합니다. 2~3주차가 이중 지출 기간이며, 통계적 동등성이나 품질 동등성을 주장하지 않습니다.",
      en: "Run a smoke test on 10–30 real tasks in the same harness and log turns, tokens and cost. Weeks 2–3 are the double-spend period; do not claim statistical or quality parity.",
    },
  },
  {
    week: 4,
    title: { ko: "4주차 — 결정 주차: 해지·다운그레이드 + 롤백", en: "Week 4 — Decision week: cancel/downgrade + rollback" },
    body: {
      ko: "결정 주차입니다. 결과가 기준선을 넘을 때만 해지·다운그레이드하고 롤백 경로를 남깁니다. 절감은 해지·다운그레이드 후 다음 달부터 반영됩니다.",
      en: "Decision week. Cancel or downgrade only if results meet the baseline, and keep a rollback path. Savings apply from the following month after cancelling/downgrading.",
    },
  },
];
