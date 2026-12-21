import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BENCHMARKS,
  CAP_PLANS,
  COST_MODELS,
  EXCLUDED_CAP_PLANS,
  HEAVY_PROFILE,
  LIMIT_PLANS,
  MIGRATION_CHECKLIST,
  MIGRATION_DEFAULTS,
  MIGRATION_INTENSITIES,
  MIGRATION_NEEDS,
  MIGRATION_PERSONAS,
  MIGRATION_SENSITIVITIES,
  MIGRATION_SUBSCRIPTIONS,
  MIGRATION_BUDGETS,
  PLAN_COMPARE_ROWS,
  PRIVACY_ROWS,
  PRIVACY_TAKEAWAY,
  USD_KRW,
  benchmarkBarPercent,
  benchmarkValueLabel,
  claudeSessionReset,
  computeMonthlyCost,
  evaluateCaps,
  fiveHourTone,
  formatKrw,
  formatUsd,
  getBenchmark,
  getCapPlan,
  getCostModel,
  getLimitPlan,
  getSubscriptionPrice,
  normalizeCostLabTab,
  orderPrivacyRows,
  privacyReason,
  recommendMigration,
  sanitizeTokenValue,
  stepSpend,
  summarizeMigrationCost,
  usdToKrw,
  type MigrationBudget,
  type MigrationInput,
  type MigrationIntensity,
  type MigrationNeed,
  type MigrationSensitivity,
  type MigrationSubscription,
  type PersonaId,
} from "../src/components/mdx/interactiveData";

// ---------------------------------------------------------------------------
// CostLab token calculator
// ---------------------------------------------------------------------------

test("token cost defaults match the heavy profile for all four models", () => {
  const expected: Record<string, { usd: string; krw: number; raw: number }> = {
    "deepseek-offpeak": { usd: "$8.50", krw: 11404, raw: 8.496 },
    "deepseek-peak": { usd: "$16.99", krw: 22807, raw: 16.992 },
    "gpt-sol": { usd: "$157.20", krw: 211000, raw: 157.2 },
    opus: { usd: "$314.40", krw: 422000, raw: 314.4 },
  };
  for (const model of COST_MODELS) {
    const result = computeMonthlyCost(model.id, HEAVY_PROFILE);
    const want = expected[model.id];
    assert.ok(want, `unexpected model ${model.id}`);
    assert.equal(formatUsd(result.usd), want.usd, model.id);
    assert.equal(result.krw, want.krw, model.id);
    assert.ok(Math.abs(result.usd - want.raw) < 1e-9, model.id);
    assert.equal(result.krw, usdToKrw(result.usd), model.id);
  }
});

test("default model is DeepSeek official peak and rate order is input/cacheWrite/cacheRead/output", () => {
  assert.equal(getCostModel(undefined).id, "deepseek-peak");
  assert.equal(getCostModel("nope").id, "deepseek-peak");
  const peak = getCostModel("deepseek-peak");
  assert.deepEqual([peak.input, peak.cacheWrite, peak.cacheRead, peak.output], [0.3, 0.3, 0.006, 1.2]);
  const off = getCostModel("deepseek-offpeak");
  assert.deepEqual([off.input, off.cacheWrite, off.cacheRead, off.output], [0.15, 0.15, 0.003, 0.6]);
  const sol = getCostModel("gpt-sol");
  assert.deepEqual([sol.input, sol.cacheWrite, sol.cacheRead, sol.output], [2, 2.5, 0.1, 10]);
  const opus = getCostModel("opus");
  assert.deepEqual([opus.input, opus.cacheWrite, opus.cacheRead, opus.output], [4, 5, 0.2, 20]);
});

test("token values are sanitized deterministically", () => {
  assert.equal(sanitizeTokenValue(Number.NaN, "inputM"), 0);
  assert.equal(sanitizeTokenValue(-5, "cacheReadM"), 0);
  assert.equal(sanitizeTokenValue(99999, "inputM"), 50);
  assert.equal(sanitizeTokenValue(12.5, "outputM"), 12.5);
  const zero = computeMonthlyCost("opus", { inputM: 0, cacheWriteM: 0, cacheReadM: 0, outputM: 0 });
  assert.equal(zero.usd, 0);
  assert.equal(zero.krw, 0);
});

test("KRW formatting is deterministic and grouped", () => {
  assert.equal(USD_KRW, 1342.24);
  assert.equal(formatKrw(26845), "₩26,845");
  assert.equal(formatKrw(422000), "₩422,000");
  assert.equal(usdToKrw(19.99), 26831);
});

// ---------------------------------------------------------------------------
// CostLab cap gauge
// ---------------------------------------------------------------------------

test("cap gauge default OpenCode Go 5h $15 / weekly $30 gives 75% / 60% / 30% pass", () => {
  const evalDefault = evaluateCaps(undefined, 15, 30);
  assert.equal(evalDefault.plan.id, "opencode-go");
  assert.equal(evalDefault.pct5h, 75);
  assert.equal(evalDefault.pctWeekly, 60);
  assert.equal(evalDefault.pctMonthly, 30);
  assert.equal(evalDefault.status, "pass");
  assert.deepEqual(evalDefault.breaches, []);
  assert.equal(getCapPlan("nope").id, "opencode-go");
  assert.equal(CAP_PLANS.length, 4);
});

test("cap boundaries pass at the cap and fail above it", () => {
  // OpenCode Go: 5h $20, weekly $50, monthly $100 (weekly input doubles as monthly estimate)
  assert.equal(evaluateCaps("opencode-go", 20, 50).status, "pass");
  assert.equal(evaluateCaps("opencode-go", 20.01, 50).status, "cap5h");
  assert.equal(evaluateCaps("opencode-go", 20, 50.01).status, "weekly");
  assert.equal(evaluateCaps("opencode-go", 20, 100).status, "weekly");
  // weekly/5h caps are judged before the monthly estimate; weekly > $100 must not read as month exhausted
  const multi = evaluateCaps("opencode-go", 25, 105);
  assert.equal(multi.status, "weekly");
  assert.deepEqual(multi.breaches, ["weekly", "cap5h"]);
  assert.equal(multi.monthlyEstimate, true);
  assert.equal(multi.pctMonthly, 105);
  const weeklyOnly = evaluateCaps("opencode-go", 5, 105);
  assert.equal(weeklyOnly.status, "weekly");
  assert.deepEqual(weeklyOnly.breaches, ["weekly"]);
  // monthly boundary is reachable without a weekly cap on Token Pass Plus
  assert.equal(evaluateCaps("vercel-pass-plus", 60, 100).status, "pass");
  const plusMonth = evaluateCaps("vercel-pass-plus", 60, 100.01);
  assert.equal(plusMonth.status, "month");
  assert.equal(plusMonth.monthlyEstimate, false);
  assert.deepEqual(plusMonth.breaches, ["month"]);
});

test("CostLab defaultTab accepts both cap and caps while token remains the default", () => {
  assert.equal(normalizeCostLabTab("cap"), "caps");
  assert.equal(normalizeCostLabTab("caps"), "caps");
  assert.equal(normalizeCostLabTab("token"), "token");
  assert.equal(normalizeCostLabTab(undefined), "token");
  assert.equal(normalizeCostLabTab("unknown"), "token");
});

test("5h meter tone turns rose above the ambiguous $20 upper bound and is slate with no 5h cap", () => {
  assert.equal(fiveHourTone("vercel-pass", 5), "blue");
  assert.equal(fiveHourTone("vercel-pass", 10), "blue");
  assert.equal(fiveHourTone("vercel-pass", 15), "amber");
  assert.equal(fiveHourTone("vercel-pass", 20), "amber");
  assert.equal(fiveHourTone("vercel-pass", 20.01), "rose");
  assert.equal(fiveHourTone("vercel-pass", 60), "rose");
  assert.equal(fiveHourTone("vercel-pass-plus", 30), "slate");
  assert.equal(fiveHourTone("opencode-go", 21), "rose");
});

test("Token Pass compare row carries the exact $10 또는 $20 (기준 풀 불명확) label", () => {
  const row = PLAN_COMPARE_ROWS.find((item) => item.id === "vercel-pass");
  assert.ok(row);
  assert.ok(row.note.ko.includes("$10 또는 $20 (기준 풀 불명확)"));
  assert.ok(row.note.en.includes("$10 or $20 (base pool unclear)"));
});

test("widget display strings contain no literal asterisks (lint_post.py --html safe)", () => {
  const displayData = {
    BENCHMARKS,
    CAP_PLANS,
    COST_MODELS,
    EXCLUDED_CAP_PLANS,
    LIMIT_PLANS,
    MIGRATION_CHECKLIST,
    MIGRATION_INTENSITIES,
    MIGRATION_NEEDS,
    MIGRATION_PERSONAS,
    MIGRATION_SENSITIVITIES,
    MIGRATION_SUBSCRIPTIONS,
    MIGRATION_BUDGETS,
    PLAN_COMPARE_ROWS,
    PRIVACY_ROWS,
    PRIVACY_TAKEAWAY,
  };
  const offenders: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (typeof value === "string") {
      if (value.includes("*")) offenders.push(`${path}: ${value}`);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`);
    }
  };
  walk(displayData, "displayData");
  assert.deepEqual(offenders, []);
  const openDesign = PLAN_COMPARE_ROWS.find((item) => item.id === "opendesign-go");
  assert.ok(openDesign);
  assert.equal(openDesign.name, "OpenDesign Go");
  assert.equal(openDesign.priceLabel.ko, "$10/월");
  assert.ok(openDesign.note.ko.startsWith("프로모·자료마다 다름:"));
  assert.ok(openDesign.note.en.startsWith("Promo/sources differ:"));
});

test("widget display data has no internal status labels or square-bracket tags", () => {
  const displayData = {
    BENCHMARKS,
    CAP_PLANS,
    COST_MODELS,
    EXCLUDED_CAP_PLANS,
    LIMIT_PLANS,
    MIGRATION_CHECKLIST,
    MIGRATION_INTENSITIES,
    MIGRATION_NEEDS,
    MIGRATION_PERSONAS,
    MIGRATION_SENSITIVITIES,
    MIGRATION_SUBSCRIPTIONS,
    MIGRATION_BUDGETS,
    PLAN_COMPARE_ROWS,
    PRIVACY_ROWS,
    PRIVACY_TAKEAWAY,
    privacyReasons: PRIVACY_ROWS.flatMap((row) =>
      (["sensitive", "zdr"] as const).map((filter) => privacyReason(row, filter)),
    ),
  };
  const banned: { label: string; pattern: RegExp }[] = [
    { label: "square bracket", pattern: /[\[\]]/ },
    { label: "internal Korean status label", pattern: /확인됨|출처 의존|미확인|문서 상충|연구 보고서/ },
    { label: "internal English status label", pattern: /\b(?:confirmed|unverified|source-dependent|docs? conflict|research reports?|verification tag)\b/i },
  ];
  const offenders: string[] = [];
  const walk = (value: unknown, path: string) => {
    if (typeof value === "string") {
      for (const { label, pattern } of banned) {
        if (pattern.test(value)) offenders.push(`${path} [${label}]: ${value}`);
      }
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (value && typeof value === "object") {
      for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`);
    }
  };
  walk(displayData, "displayData");
  assert.deepEqual(offenders, []);
  // Internal tag identifiers stay machine-readable and never carry Korean status labels.
  const allowedTags = new Set(["official", "public", "needs-verification", "sources-differ"]);
  assert.ok(PRIVACY_ROWS.every((row) => allowedTags.has(row.tag)));
  assert.ok(PRIVACY_ROWS.every((row) => !/[가-힣]/.test(row.tag)));
  assert.ok(PRIVACY_ROWS.some((row) => row.tag === "sources-differ"));
});

test("Token Pass $5 keeps the 5h $10/$20 ambiguity visible in status and percentages", () => {
  assert.equal(evaluateCaps("vercel-pass", 10, 30).status, "pass");
  const ambiguous = evaluateCaps("vercel-pass", 10.5, 30);
  assert.equal(ambiguous.status, "cap5h-ambiguous");
  assert.equal(ambiguous.pct5hLow, 105);
  assert.equal(ambiguous.pct5h, 53);
  assert.deepEqual(ambiguous.breaches, ["cap5h-ambiguous"]);
  assert.equal(evaluateCaps("vercel-pass", 20, 30).status, "cap5h-ambiguous");
  assert.equal(evaluateCaps("vercel-pass", 20.01, 30).status, "cap5h");
  // no published weekly cap, monthly $50
  assert.equal(evaluateCaps("vercel-pass", 5, 50).status, "pass");
  assert.equal(evaluateCaps("vercel-pass", 5, 50.01).status, "month");
  assert.equal(evaluateCaps("vercel-pass", 5, 30).pctWeekly, null);
});

test("Token Pass Plus has no 5h cap and Command Code GOAT uses $20/$50 caps", () => {
  const plus = evaluateCaps("vercel-pass-plus", 60, 100);
  assert.equal(plus.pct5h, null);
  assert.equal(plus.status, "pass");
  assert.equal(evaluateCaps("vercel-pass-plus", 60, 100.01).status, "month");
  const goat = evaluateCaps("commandcode-goat", 20, 50);
  assert.equal(goat.status, "pass");
  assert.equal(evaluateCaps("commandcode-goat", 21, 30).status, "cap5h");
  assert.equal(evaluateCaps("commandcode-goat", 15, 51).status, "weekly");
});

test("spend stepping clamps to slider limits", () => {
  assert.equal(stepSpend(15, -5, 0, 60), 10);
  assert.equal(stepSpend(15, 5, 0, 60), 20);
  assert.equal(stepSpend(0, -5, 0, 60), 0);
  assert.equal(stepSpend(58, 5, 0, 60), 60);
  assert.equal(evaluateCaps("opencode-go", -10, -10).spend5h, 0);
  assert.equal(evaluateCaps("opencode-go", 999, 999).weeklySpend, 120);
});

// ---------------------------------------------------------------------------
// LimitClock
// ---------------------------------------------------------------------------

test("Claude 5-hour window computes KST reset with midnight wrap", () => {
  assert.deepEqual(claudeSessionReset(9), {
    startHour: 9,
    endHour: 14,
    nextDay: false,
    startLabel: "09:00",
    endLabel: "14:00",
  });
  assert.deepEqual(claudeSessionReset(19), {
    startHour: 19,
    endHour: 0,
    nextDay: true,
    startLabel: "19:00",
    endLabel: "00:00",
  });
  assert.deepEqual(claudeSessionReset(22), {
    startHour: 22,
    endHour: 3,
    nextDay: true,
    startLabel: "22:00",
    endLabel: "03:00",
  });
  assert.equal(claudeSessionReset(23).endLabel, "04:00");
  assert.equal(claudeSessionReset(23).nextDay, true);
  assert.equal(claudeSessionReset(0).endLabel, "05:00");
  assert.equal(claudeSessionReset(0).nextDay, false);
  assert.equal(claudeSessionReset(24).startHour, 23);
  assert.equal(claudeSessionReset(-3).startHour, 0);
  assert.equal(claudeSessionReset(18.9).startHour, 18);
});

test("LimitClock has exactly the five default plans with verified prices and clock kinds", () => {
  assert.deepEqual(
    LIMIT_PLANS.map((plan) => [plan.id, plan.priceUsd, plan.clock, plan.absoluteDisclosed]),
    [
      ["claude-pro", 20, "claude", false],
      ["chatgpt-plus", 20, "unpublished", false],
      ["copilot-pro", 10, "monthly-utc", true],
      ["cursor-plus", 8, "weekly-unpublished", false],
      ["google-ai-pro", 19.99, "compute", false],
    ],
  );
  assert.equal(getLimitPlan(undefined).id, "claude-pro");
  assert.equal(getLimitPlan("unknown").id, "claude-pro");
  assert.equal(formatKrw(usdToKrw(getLimitPlan("claude-pro").priceUsd)), "₩26,845");
  assert.equal(formatKrw(usdToKrw(getLimitPlan("copilot-pro").priceUsd)), "₩13,422");
  assert.equal(formatKrw(usdToKrw(getLimitPlan("cursor-plus").priceUsd)), "₩10,738");
  assert.equal(formatKrw(usdToKrw(getLimitPlan("google-ai-pro").priceUsd)), "₩26,831");
});

// ---------------------------------------------------------------------------
// BenchmarkLens
// ---------------------------------------------------------------------------

test("benchmark tabs, rows and vendor flags match the report", () => {
  assert.deepEqual(
    BENCHMARKS.map((benchmark) => benchmark.id),
    ["tb41", "frontier", "aa-index", "agent-cost"],
  );
  assert.equal(getBenchmark(undefined).id, "tb41");
  assert.equal(getBenchmark("nope").id, "tb41");

  const tb = getBenchmark("tb41");
  const ds = tb.rows.find((row) => row.id === "deepseek-1214");
  assert.ok(ds);
  assert.equal(ds.vendor, 61.1);
  assert.equal(ds.independent, 53.0);
  assert.equal(benchmarkValueLabel(61.1, "tb41"), "61.10%");
  assert.equal(benchmarkValueLabel(53, "tb41"), "53.0%");
  // Vals rows are independent only, vendor pair is 미측정 (null, not 0)
  assert.equal(tb.rows.find((row) => row.id === "gpt-6.3-astra")?.vendor, null);
  assert.equal(tb.rows.find((row) => row.id === "gpt-6.3-astra")?.independent, 71.72);
  assert.equal(tb.rows.find((row) => row.id === "claude-opus-5.5")?.independent, 62.12);
  assert.equal(tb.rows.find((row) => row.id === "gpt-6.2-sol")?.independent, 58.08);
  assert.equal(tb.rows.find((row) => row.id === "kimi-k3.1-pro")?.independent, 64.14);

  const frontier = getBenchmark("frontier");
  assert.deepEqual(
    frontier.rows.map((row) => [row.id, row.independent]),
    [
      ["claude-fable-5.2", 48.8],
      ["claude-opus-5.5", 46.9],
      ["gpt-6.2-astra", 45.4],
      ["gemini-4-neon", 44.4],
      ["minimax-m4", 32.9],
      ["deepseek-1214", 28.4],
    ],
  );
  assert.equal(frontier.rows.find((row) => row.id === "claude-fable-5.2")?.vendor, 49.1);
  assert.equal(frontier.rows.find((row) => row.id === "gemini-4-neon")?.vendor, 46.2);

  const aa = getBenchmark("aa-index");
  assert.deepEqual(
    aa.rows.map((row) => [row.id, row.independent]),
    [
      ["claude-fable-5.2", 65],
      ["gpt-6.3-astra", 64],
      ["gemini-4-neon", 62],
      ["claude-opus-5.5", 59],
      ["gpt-6.2-sol", 57],
      ["deepseek-1214", 41],
    ],
  );
  // v5.1 (38) and Helium must not appear in the AA Index v5.0.2 tab
  assert.ok(aa.rows.every((row) => row.vendor === null));
  assert.ok(!aa.rows.some((row) => row.independent === 38));
  assert.ok(!aa.rows.some((row) => row.id.includes("helium")));

  const agent = getBenchmark("agent-cost");
  assert.deepEqual(
    agent.rows.map((row) => [row.model.ko, row.independent]),
    [
      ["Antigravity CLI + Gemini 4 Neon", 59],
      ["Claude Code + Claude Fable 5.2", 58],
      ["Codex + GPT-6.3 Astra", 55],
      ["Codex + GPT-6.2 Astra", 53],
      ["DeepSeek Harness + DeepSeek V4.1 Flash 1214", 49],
    ],
  );
  assert.equal(agent.rows.find((row) => row.id === "deepseek-harness-1214")?.costSub?.ko, "$0.43/작업");
  // $12.61 belongs to Claude Code + Opus 5.5 (Mova comparison), not Fable 5.2.
  // Only the DeepSeek row carries a task-cost sub-label; no non-DeepSeek row may claim a cost.
  const fableRow = agent.rows.find((row) => row.id === "claude-code-fable");
  assert.ok(fableRow);
  assert.equal(fableRow.costSub, undefined);
  assert.equal(fableRow.note, undefined);
  for (const row of agent.rows) {
    if (row.id === "deepseek-harness-1214") continue;
    assert.equal(row.costSub, undefined, `${row.id} must not carry a task cost`);
    assert.ok(!JSON.stringify(row).includes("12.61"), `${row.id} must not mention $12.61`);
  }
  assert.equal(agent.rows.find((row) => row.id === "claude-code-fable")?.independent, 58);
  assert.equal(benchmarkValueLabel(59, "agent-cost"), "59");
  assert.equal(benchmarkValueLabel(61.1, "agent-cost"), "61.1");
});

test("migration checklist limits double-spend to the week 2-3 smoke period and keeps week 4 as decision week", () => {
  const byWeek = new Map(MIGRATION_CHECKLIST.map((item) => [item.week, item]));
  assert.equal(MIGRATION_CHECKLIST.length, 4);
  const week2 = byWeek.get(2)!;
  const week3 = byWeek.get(3)!;
  const week4 = byWeek.get(4)!;
  assert.ok(week2.body.ko.includes("2~3주차"));
  assert.ok(week2.body.ko.includes("2주"));
  assert.ok(week2.body.ko.includes("유일한 이중 지출"));
  assert.ok(week3.body.ko.includes("2~3주차"));
  assert.ok(week4.body.ko.includes("결정 주차"));
  assert.ok(week4.body.ko.includes("다음 달"));
  const allText = MIGRATION_CHECKLIST.map((item) => `${item.title.ko} ${item.body.ko}`).join(" ");
  assert.ok(!allText.includes("최대 2주로 제한"));
  assert.ok(!allText.includes("청구 중단"));
  assert.ok(!allText.includes("청구를 중단"));
  assert.ok(!week4.body.en.toLowerCase().includes("stop"));
  assert.ok(week2.body.en.includes("only double-spend period"));
});

test("benchmark bar percentages clamp to 0..100 and never render missing values", () => {
  assert.equal(benchmarkBarPercent(50, 100), 50);
  assert.equal(benchmarkBarPercent(150, 100), 100);
  assert.equal(benchmarkBarPercent(-5, 100), 0);
  assert.equal(benchmarkBarPercent(Number.NaN, 100), 0);
  for (const benchmark of BENCHMARKS) {
    for (const row of benchmark.rows) {
      assert.ok(row.vendor !== null || row.independent !== null, `${benchmark.id}/${row.id} has no data`);
      if (row.vendor !== null) assert.ok(row.vendor > 0);
      if (row.independent !== null) assert.ok(row.independent > 0);
    }
  }
});

// ---------------------------------------------------------------------------
// PrivacyBadgeMatrix
// ---------------------------------------------------------------------------

test("privacy matrix has the 11 required rows in base order", () => {
  assert.deepEqual(
    PRIVACY_ROWS.map((row) => row.id),
    [
      "vercel-token-pass",
      "vercel-ai-gateway",
      "opencode-go",
      "opencode-console",
      "opendesign",
      "command-code",
      "openrouter",
      "deepseek-official",
      "deepinfra",
      "fireworks",
      "together",
    ],
  );
  const all = orderPrivacyRows("all");
  assert.equal(all.length, 11);
  assert.ok(all.every((item) => !item.dimmed && item.reason === null));
  assert.deepEqual(all.map((item) => item.row.id), PRIVACY_ROWS.map((row) => row.id));
});

test("privacy filters reorder compatible rows to the top and dim incompatible rows with reasons", () => {
  const sensitive = orderPrivacyRows("sensitive");
  assert.equal(sensitive.length, 11);
  assert.deepEqual(
    sensitive.map((item) => [item.row.id, item.compat, item.dimmed]),
    [
      ["vercel-token-pass", "ok", false],
      ["opencode-console", "ok", false],
      ["fireworks", "ok", false],
      ["together", "ok", false],
      ["vercel-ai-gateway", "caution", false],
      ["opencode-go", "caution", false],
      ["command-code", "caution", false],
      ["openrouter", "caution", false],
      ["opendesign", "no", true],
      ["deepseek-official", "no", true],
      ["deepinfra", "no", true],
    ],
  );
  for (const item of sensitive) {
    assert.ok(item.reason, `${item.row.id} missing reason`);
    assert.ok(item.reason!.ko.length > 0);
  }
  assert.ok(sensitive.find((item) => item.row.id === "deepseek-official")?.reason?.ko.includes("부적합"));

  const zdr = orderPrivacyRows("zdr");
  assert.deepEqual(
    zdr.map((item) => item.row.id),
    [
      "vercel-token-pass",
      "vercel-ai-gateway",
      "opencode-console",
      "fireworks",
      "together",
      "opencode-go",
      "command-code",
      "openrouter",
      "opendesign",
      "deepseek-official",
      "deepinfra",
    ],
  );
  assert.deepEqual(
    zdr.filter((item) => item.dimmed).map((item) => item.row.id),
    ["opendesign", "deepseek-official", "deepinfra"],
  );
  // ordering is stable and does not mutate the source rows
  assert.deepEqual(orderPrivacyRows("sensitive").map((item) => item.row.id), sensitive.map((item) => item.row.id));
  assert.equal(PRIVACY_ROWS[0].id, "vercel-token-pass");
});

test("privacy takeaway avoids safety-ranking language", () => {
  assert.ok(PRIVACY_TAKEAWAY.ko.includes("Vercel Token Pass(전용 키)"));
  assert.ok(PRIVACY_TAKEAWAY.ko.includes("Wafer 단일"));
  assert.ok(!PRIVACY_TAKEAWAY.ko.includes("가장 안전"));
  assert.ok(!PRIVACY_TAKEAWAY.ko.includes("엔드투엔드"));
  const rowText = PRIVACY_ROWS.map((row) => [row.zdrScope.ko, ...row.details.map((d) => d.ko)].join(" ")).join(" ");
  assert.ok(!rowText.includes("가장 안전"));
  assert.ok(!rowText.includes("엔드투엔드 계약"));
  assert.ok(!PRIVACY_TAKEAWAY.ko.includes("가장 안전"));
  assert.ok(!PRIVACY_TAKEAWAY.ko.includes("엔드투엔드 계약"));
});

// ---------------------------------------------------------------------------
// MigrationPlanner
// ---------------------------------------------------------------------------

const SUBSCRIPTIONS: MigrationSubscription[] = [
  "none",
  "claude-pro",
  "claude-max",
  "chatgpt-plus",
  "chatgpt-pro",
  "copilot-pro",
  "cursor-plus",
  "google-ai-pro",
];
const BUDGETS: MigrationBudget[] = ["under10", "under20", "under30", "over30"];
const SENSITIVITIES: MigrationSensitivity[] = ["public", "personal", "company"];
const INTENSITIES: MigrationIntensity[] = ["light", "medium", "heavy"];
const NEEDS: MigrationNeed[] = ["coding", "design", "hybrid"];
const PERSONAS: PersonaId[] = ["value", "vercel-zdr", "hybrid", "design"];

test("migration recommendation is exhaustive and deterministic across all 864 combinations", () => {
  let count = 0;
  for (const subscription of SUBSCRIPTIONS) {
    for (const budget of BUDGETS) {
      for (const sensitivity of SENSITIVITIES) {
        for (const intensity of INTENSITIES) {
          for (const need of NEEDS) {
            const input: MigrationInput = { subscription, budget, sensitivity, intensity, need };
            const first = recommendMigration(input);
            const second = recommendMigration(input);
            assert.deepEqual(first, second);
            assert.ok(PERSONAS.includes(first.primary));
            assert.ok(PERSONAS.includes(first.alternative));
            assert.notEqual(first.primary, first.alternative, JSON.stringify(input));
            // hybrid only makes sense as a primary when a subscription exists
            if (first.primary === "hybrid") assert.notEqual(subscription, "none");
            // company-sensitive never recommends design or value as primary
            if (sensitivity === "company") assert.equal(first.primary, "vercel-zdr");
            // no subscription never recommends hybrid as primary
            if (subscription === "none") assert.notEqual(first.primary, "hybrid");
            // design need (non-company) always starts with design combo
            if (need === "design" && sensitivity !== "company") assert.equal(first.primary, "design");
            count += 1;
          }
        }
      }
    }
  }
  assert.equal(count, 8 * 4 * 3 * 3 * 3);
});

test("migration default (claude-pro + personal + medium + coding, ~$20) picks Vercel·ZDR then hybrid", () => {
  const result = recommendMigration(MIGRATION_DEFAULTS);
  assert.deepEqual(result, { primary: "vercel-zdr", alternative: "hybrid" });
  const cost = summarizeMigrationCost(MIGRATION_DEFAULTS);
  assert.equal(cost.currentUsd, 20);
  assert.deepEqual(cost.primaryRange, { min: 5, max: 20 });
  assert.deepEqual(cost.savings, { min: 0, max: 15 });
  assert.equal(cost.keepsSubscriptionAddsSpend, false);
});

test("migration cost summary handles none, hybrid double-spend and company-sensitive cases", () => {
  const none = summarizeMigrationCost({ ...MIGRATION_DEFAULTS, subscription: "none" });
  assert.equal(none.currentUsd, 0);
  assert.equal(none.savings, null);
  assert.deepEqual(none.primaryRange, { min: 5, max: 10 });

  const hybrid = summarizeMigrationCost({
    ...MIGRATION_DEFAULTS,
    subscription: "claude-pro",
    budget: "over30",
  });
  assert.deepEqual(recommendMigration({ ...MIGRATION_DEFAULTS, subscription: "claude-pro", budget: "over30" }), {
    primary: "hybrid",
    alternative: "vercel-zdr",
  });
  assert.equal(hybrid.keepsSubscriptionAddsSpend, true);
  assert.deepEqual(hybrid.primaryRange, { min: 25, max: 30 });
  assert.deepEqual(hybrid.savings, { min: 0, max: 15 });

  const company = recommendMigration({
    subscription: "none",
    budget: "under20",
    sensitivity: "company",
    intensity: "medium",
    need: "coding",
  });
  assert.deepEqual(company, { primary: "vercel-zdr", alternative: "value" });

  const companyDesign = recommendMigration({
    subscription: "claude-pro",
    budget: "under30",
    sensitivity: "company",
    intensity: "medium",
    need: "design",
  });
  assert.deepEqual(companyDesign, { primary: "vercel-zdr", alternative: "design" });

  const light = recommendMigration({
    subscription: "claude-pro",
    budget: "under20",
    sensitivity: "personal",
    intensity: "light",
    need: "coding",
  });
  assert.deepEqual(light, { primary: "value", alternative: "hybrid" });

  const maxValue = summarizeMigrationCost({
    subscription: "claude-max",
    budget: "under10",
    sensitivity: "personal",
    intensity: "medium",
    need: "coding",
  });
  assert.equal(maxValue.currentUsd, 100);
  assert.deepEqual(maxValue.savings, { min: 90, max: 95 });

  // savings never go negative even when the new option can cost more than the current plan
  const cursor = summarizeMigrationCost({
    subscription: "cursor-plus",
    budget: "under20",
    sensitivity: "personal",
    intensity: "medium",
    need: "coding",
  });
  assert.equal(cursor.currentUsd, 8);
  assert.deepEqual(cursor.savings, { min: 0, max: 3 });

  assert.equal(getSubscriptionPrice("google-ai-pro"), 19.99);
  assert.equal(getSubscriptionPrice("none"), 0);
});
