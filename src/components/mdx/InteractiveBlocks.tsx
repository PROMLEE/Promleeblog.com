"use client";

import { useId, useState, type ReactNode } from "react";
import type { Locale } from "@/lib/i18n/routing";
import styles from "./InteractiveBlocks.module.css";
import {
  BENCHMARKS,
  CAP_DEFAULT_SPEND,
  CAP_PLANS,
  CAP_SPEND_LIMITS,
  COST_MODELS,
  EXCLUDED_CAP_PLANS,
  FX_DATE,
  HEAVY_PROFILE,
  LIMIT_CLOCK_DEFAULT_HOUR,
  LIMIT_PLANS,
  MIGRATION_BUDGETS,
  MIGRATION_CHECKLIST,
  MIGRATION_DEFAULTS,
  MIGRATION_INTENSITIES,
  MIGRATION_NEEDS,
  MIGRATION_PERSONAS,
  MIGRATION_SENSITIVITIES,
  MIGRATION_SUBSCRIPTIONS,
  PLAN_COMPARE_ROWS,
  PRIVACY_TAKEAWAY,
  TOKEN_INPUT_LIMITS,
  USD_KRW,
  benchmarkBarPercent,
  benchmarkSourceTag,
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
  pick,
  recommendMigration,
  sanitizeTokenValue,
  stepSpend,
  summarizeMigrationCost,
  usdToKrw,
  type BenchmarkId,
  type CapEvaluation,
  type CapPlanId,
  type CapStatus,
  type CostLabTab,
  type CostModelId,
  type LText,
  type LimitClockKind,
  type LimitPlanId,
  type MigrationBudget,
  type MigrationIntensity,
  type MigrationNeed,
  type MigrationSensitivity,
  type MigrationSubscription,
  type PersonaId,
  type PrivacyFilter,
  type PrivacyRow,
  type TokenProfile,
} from "./interactiveData";

function useTr(locale: Locale) {
  return (ko: string, en: string) => (locale === "ko" ? ko : en);
}

function useL(locale: Locale) {
  return (text: LText) => pick(locale, text);
}

function Details({ summary, children, open }: { summary: string; children: ReactNode; open?: boolean }) {
  return (
    <details className={styles.details} open={open}>
      <summary className={styles.summary}>{summary}</summary>
      <div className={styles.detailsBody}>{children}</div>
    </details>
  );
}

function NoscriptNote({ children }: { children: ReactNode }) {
  return <noscript><p className={styles.noscript}>{children}</p></noscript>;
}

function Meter({
  label,
  valueText,
  percent,
  note,
  tone = "blue",
  unavailableText,
}: {
  label: string;
  valueText: string;
  percent: number | null;
  note?: string;
  tone?: "blue" | "emerald" | "amber" | "rose" | "slate";
  unavailableText?: string;
}) {
  const toneClass =
    tone === "emerald"
      ? styles.toneEmerald
      : tone === "amber"
        ? styles.toneAmber
        : tone === "rose"
          ? styles.toneRose
          : tone === "slate"
            ? styles.toneSlate
            : styles.toneBlue;
  const width = percent === null ? 0 : Math.max(0, Math.min(100, percent));
  return (
    <div className={`${styles.meter} ${toneClass}`}>
      <div className={styles.meterHead}>
        <span className={styles.meterLabel}>{label}</span>
        <span className={styles.meterValue}>{valueText}</span>
      </div>
      {percent === null ? (
        <p className={styles.meterUnavailable}>{unavailableText}</p>
      ) : (
        <div
          className={styles.track}
          role="progressbar"
          aria-valuenow={Math.max(0, Math.min(100, Math.round(percent)))}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${label}: ${valueText}`}
        >
          <div className={styles.fill} style={{ width: `${width}%` }} />
        </div>
      )}
      {note ? <p className={styles.meterNote}>{note}</p> : null}
    </div>
  );
}

/* ========================================================================== */
/* 1. LimitClock                                                              */
/* ========================================================================== */

export type LimitClockProps = {
  defaultPlan?: LimitPlanId;
  title?: string;
  caption?: string;
  locale?: Locale;
};

function clockKindText(kind: LimitClockKind, tr: (ko: string, en: string) => string): string {
  switch (kind) {
    case "claude":
      return tr("첫 메시지 시각 + 5시간", "First message + 5 hours");
    case "unpublished":
      return tr("시작 규칙 비공개", "Start rule unpublished");
    case "monthly-utc":
      return tr("매월 1일 00:00 UTC", "1st of month 00:00 UTC");
    case "weekly-unpublished":
      return tr("주간 요일·시각 비공개", "Weekly day/time unpublished");
    case "compute":
      return tr("컴퓨트·작업량 기준", "Compute/workload based");
  }
}

export function LimitClock({ defaultPlan, title, caption, locale = "ko" }: LimitClockProps) {
  const tr = useTr(locale);
  const L = useL(locale);
  const [planId, setPlanId] = useState<LimitPlanId>(getLimitPlan(defaultPlan).id);
  const [hour, setHour] = useState<number>(LIMIT_CLOCK_DEFAULT_HOUR);
  const rangeId = useId();
  const numId = useId();
  const plan = getLimitPlan(planId);
  const reset = claudeSessionReset(hour);
  const isClaude = plan.clock === "claude";

  const resetResult = isClaude
    ? reset.nextDay
      ? tr(
          `첫 메시지 ${reset.startLabel} → 5시간 뒤 다음 날 ${reset.endLabel} 초기화`,
          `First message ${reset.startLabel} → resets next day at ${reset.endLabel}`,
        )
      : tr(
          `첫 메시지 ${reset.startLabel} → 5시간 뒤 ${reset.endLabel} 초기화`,
          `First message ${reset.startLabel} → resets at ${reset.endLabel}`,
        )
    : plan.clock === "unpublished"
      ? tr(
          "첫 메시지 시각 기준 규칙 비공개 — 리셋 시각을 계산하지 않습니다.",
          "First-message clock rule unpublished — reset time is not calculated.",
        )
      : plan.clock === "monthly-utc"
        ? tr(
            "매월 1일 00:00 UTC(= KST 09:00)에 초기화, 이월 없음.",
            "Resets on the 1st at 00:00 UTC (= 09:00 KST), no rollover.",
          )
        : plan.clock === "weekly-unpublished"
          ? tr(
              "주간 리셋 요일·시각 비공개 — 고정 리셋 시각을 계산하지 않습니다.",
              "Weekly reset day/time unpublished — no fixed reset time is calculated.",
            )
          : tr(
              "컴퓨트·작업량 기준 5시간 갱신 — 첫 메시지 시각으로 계산하지 않습니다.",
              "Compute/workload-based 5-hour refresh — not calculated from a first-message clock.",
            );

  return (
    <figure className={`not-prose ${styles.wrap}`} data-mdx-visual="limit-clock">
      <header className={styles.header}>
        <p className={styles.kicker}>{tr("한도 단위·리셋 시계", "Limit unit & reset clock")}</p>
        <p className={styles.title}>{title ?? tr("구독 한도 시계", "Subscription limit clock")}</p>
      </header>

      <div className={styles.tabs} role="group" aria-label={tr("플랜 선택", "Choose plan")}>
        {LIMIT_PLANS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.tab}
            aria-pressed={item.id === planId}
            onClick={() => setPlanId(item.id)}
          >
            <span className={styles.tabName}>{item.name}</span>
            <span className={styles.tabSub}>
              {formatUsd(item.priceUsd)} · {formatKrw(usdToKrw(item.priceUsd))}
            </span>
          </button>
        ))}
      </div>

      <div className={styles.panel}>
        <div className={styles.planTop}>
          <div>
            <p className={styles.planName}>{plan.name}</p>
            <p className={styles.planPrice}>
              {formatUsd(plan.priceUsd)}/{tr("월", "mo")} ·{" "}
              {tr("참고 ", "ref. ")}
              {formatKrw(usdToKrw(plan.priceUsd))}
            </p>
          </div>
          <span className={styles.badgeSlate}>{clockKindText(plan.clock, tr)}</span>
        </div>

        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>{tr("한도 단위", "Limit unit")}</dt>
            <dd>{L(plan.limitUnit)}</dd>
          </div>
          <div className={styles.fact}>
            <dt>{tr("리셋 규칙", "Reset rule")}</dt>
            <dd>{L(plan.resetRule)}</dd>
          </div>
          <div className={styles.fact}>
            <dt>{tr("절대량 공개", "Absolute amount disclosed?")}</dt>
            <dd>
              <strong>{plan.absoluteDisclosed ? tr("공개", "Disclosed") : tr("비공개", "Not disclosed")}</strong>
              {" — "}
              {L(plan.disclosureNote)}
            </dd>
          </div>
          <div className={styles.fact}>
            <dt>{tr("추가 메모", "Notes")}</dt>
            <dd>{L(plan.extra)}</dd>
          </div>
        </dl>

        {isClaude ? (
          <div className={styles.controlBox}>
            <label className={styles.controlLabel} htmlFor={rangeId}>
              {tr("첫 메시지 시각 (KST)", "First message hour (KST)")}
            </label>
            <div className={styles.rangeRow}>
              <input
                id={rangeId}
                className={styles.range}
                type="range"
                min={0}
                max={23}
                step={1}
                value={hour}
                onChange={(event) => setHour(Math.trunc(Number(event.target.value)))}
                aria-label={tr("첫 메시지 시각 0시에서 23시", "First message hour 0 to 23")}
              />
              <div className={styles.numWrap}>
                <input
                  id={numId}
                  className={styles.numInput}
                  type="number"
                  min={0}
                  max={23}
                  step={1}
                  value={hour}
                  onChange={(event) => {
                    const raw = event.target.value;
                    const next = raw === "" ? 0 : Number(raw);
                    setHour(Math.max(0, Math.min(23, Number.isFinite(next) ? Math.trunc(next) : 0)));
                  }}
                  aria-label={tr("첫 메시지 시각 직접 입력", "First message hour numeric input")}
                />
                <span className={styles.numUnit}>{tr("시", "h")}</span>
              </div>
            </div>
            <p className={styles.hint}>
              {tr(
                "5시간 창은 첫 메시지 시각부터 5시간 뒤 자정을 넘어가도 이어집니다. 주간 한도는 계정별 고정 요일·시각에 별도 초기화되며, 5시간 리셋이 주간 한도를 되돌리지 않습니다.",
                "The 5-hour window runs 5 hours from the first message and wraps past midnight. The weekly limit resets separately on an account-specific fixed day/time; a 5-hour reset does not restore it.",
              )}
            </p>
          </div>
        ) : (
          <p className={styles.noteStrong}>
            {plan.clock === "unpublished"
              ? tr("첫 메시지 시각 기준 규칙 비공개", "First-message clock rule unpublished")
              : plan.clock === "weekly-unpublished"
                ? tr("주간 리셋 요일·시각 비공개", "Weekly reset day/time unpublished")
                : plan.clock === "monthly-utc"
                  ? tr("매월 1일 00:00 UTC 고정 초기화", "Fixed reset: 1st of month 00:00 UTC")
                  : tr("컴퓨트·작업량 기준 — 절대 수치 비공개", "Compute/workload based — absolute figure unpublished")}
          </p>
        )}

        <div className={styles.result} aria-live="polite">
          <p className={styles.resultLabel}>{tr("계산 결과", "Result")}</p>
          <p className={styles.resultValue}>{resetResult}</p>
          {isClaude ? (
            <p className={styles.resultSub}>
              {tr("주간 한도: 계정별 고정 요일·시각 리셋(비공개) — 5시간 리셋과 별개", "Weekly limit: account-specific fixed day/time (unpublished) — separate from the 5-hour reset")}
            </p>
          ) : null}
        </div>
      </div>

      <Details summary={tr("전체 5개 플랜 한도 표 보기", "Show full 5-plan limit table")}>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{tr("플랜", "Plan")}</th>
                <th>{tr("월 가격", "Monthly price")}</th>
                <th>{tr("한도 단위", "Limit unit")}</th>
                <th>{tr("리셋", "Reset")}</th>
                <th>{tr("절대량", "Absolute amount")}</th>
              </tr>
            </thead>
            <tbody>
              {LIMIT_PLANS.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.name}</th>
                  <td>
                    {formatUsd(item.priceUsd)}
                    <br />
                    {formatKrw(usdToKrw(item.priceUsd))}
                  </td>
                  <td>{L(item.limitUnit)}</td>
                  <td>{L(item.resetRule)}</td>
                  <td>{item.absoluteDisclosed ? tr("공개", "Disclosed") : tr("비공개", "Not disclosed")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Details>

      <NoscriptNote>
        {tr(
          "서버가 렌더링한 기본값(Claude Pro, 첫 메시지 09:00 → 14:00 초기화)과 위 전체 플랜 표가 JavaScript 없이도 그대로 보입니다. JavaScript가 있으면 플랜 탭과 첫 메시지 시각 슬라이더를 조작할 수 있습니다.",
          "The server-rendered default (Claude Pro, first message 09:00 → 14:00 reset) and the full plan table above remain visible without JavaScript. JavaScript enables the plan tabs and first-message hour slider.",
        )}
      </NoscriptNote>

      <figcaption className={styles.caption}>
        {caption ??
          tr(
            `가격·한도 기준일 2026-12-22 · 환율 1 USD = ${USD_KRW.toLocaleString("en-US")} KRW(${FX_DATE}) · 세금·수수료 별도 · 원화는 참고용`,
            `Prices/limits as of 2026-12-22 · FX 1 USD = ${USD_KRW.toLocaleString("en-US")} KRW (${FX_DATE}) · taxes/fees excluded · KRW for reference only`,
          )}
      </figcaption>
    </figure>
  );
}

/* ========================================================================== */
/* 2. BenchmarkLens                                                           */
/* ========================================================================== */

export type BenchmarkLensProps = {
  defaultBenchmark?: BenchmarkId;
  includeVendor?: boolean;
  title?: string;
  caption?: string;
  locale?: Locale;
};

export function BenchmarkLens({
  defaultBenchmark,
  includeVendor = true,
  title,
  caption,
  locale = "ko",
}: BenchmarkLensProps) {
  const tr = useTr(locale);
  const L = useL(locale);
  const [benchId, setBenchId] = useState<BenchmarkId>(getBenchmark(defaultBenchmark).id);
  const [showVendor, setShowVendor] = useState<boolean>(includeVendor);
  const bench = getBenchmark(benchId);

  return (
    <figure className={`not-prose ${styles.wrap}`} data-mdx-visual="benchmark-lens">
      <header className={styles.header}>
        <p className={styles.kicker}>{tr("벤치마크 렌즈", "Benchmark lens")}</p>
        <p className={styles.title}>{title ?? tr("같은 모델, 다른 하네스", "Same model, different harness")}</p>
      </header>

      <div className={styles.tabs} role="group" aria-label={tr("벤치마크 선택", "Choose benchmark")}>
        {BENCHMARKS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.tab}
            aria-pressed={item.id === benchId}
            onClick={() => setBenchId(item.id)}
          >
            <span className={styles.tabName}>{item.tabLabel}</span>
          </button>
        ))}
      </div>

      <div className={styles.toolbar}>
        <button
          type="button"
          className={styles.toggleBtn}
          aria-pressed={showVendor}
          onClick={() => setShowVendor((value) => !value)}
        >
          {tr("벤더 발표 포함", "Include vendor reports")} · {showVendor ? tr("켜짐", "on") : tr("꺼짐", "off")}
        </button>
        <span className={styles.legend}>
          <span className={`${styles.tag} ${styles.tagVendor}`}>{tr("벤더", "Vendor")}</span>
          <span className={`${styles.tag} ${styles.tagIndependent}`}>{tr("독립", "Independent")}</span>
        </span>
      </div>

      <div className={styles.panel} aria-live="polite">
        <p className={styles.panelTitle}>{L(bench.title)}</p>
        <ul className={styles.benchList}>
          {bench.rows.map((row) => {
            const hasVendor = row.vendor !== null;
            const hasIndependent = row.independent !== null;
            const rowCost = row.costSub ? L(row.costSub) : null;
            return (
              <li key={row.id} className={styles.benchRow}>
                <div className={styles.benchHead}>
                  <p className={styles.benchModel}>{L(row.model)}</p>
                  {rowCost ? <span className={styles.costSub}>{rowCost}</span> : null}
                </div>

                {showVendor ? (
                  <div className={styles.benchSlot}>
                    <span className={`${styles.tag} ${styles.tagVendor}`}>{L(benchmarkSourceTag("vendor"))}</span>
                    {hasVendor ? (
                      <>
                        <div className={styles.track} aria-hidden="true">
                          <div
                            className={`${styles.fill} ${styles.fillVendor}`}
                            style={{ width: `${benchmarkBarPercent(row.vendor as number, bench.max)}%` }}
                          />
                        </div>
                        <span className={styles.benchValue}>
                          {benchmarkValueLabel(row.vendor as number, bench.id)}
                        </span>
                      </>
                    ) : (
                      <span className={styles.unmeasured}>{tr("미측정", "Not measured")}</span>
                    )}
                  </div>
                ) : null}
                {showVendor && hasVendor && row.vendorNote ? (
                  <p className={styles.benchNote}>{L(row.vendorNote)}</p>
                ) : null}

                <div className={styles.benchSlot}>
                  <span className={`${styles.tag} ${styles.tagIndependent}`}>{L(benchmarkSourceTag("independent"))}</span>
                  {hasIndependent ? (
                    <>
                      <div className={styles.track} aria-hidden="true">
                        <div
                          className={`${styles.fill} ${styles.fillIndependent}`}
                          style={{ width: `${benchmarkBarPercent(row.independent as number, bench.max)}%` }}
                        />
                      </div>
                      <span className={styles.benchValue}>
                        {benchmarkValueLabel(row.independent as number, bench.id)}
                      </span>
                    </>
                  ) : (
                    <span className={styles.unmeasured}>{tr("미측정", "Not measured")}</span>
                  )}
                </div>
                {hasIndependent && row.independentNote ? (
                  <p className={styles.benchNote}>{L(row.independentNote)}</p>
                ) : null}

                {row.note ? <p className={styles.benchNoteStrong}>{L(row.note)}</p> : null}
              </li>
            );
          })}
        </ul>
        <p className={styles.hint}>
          {tr(
            "값이 없는 칸은 0이 아니라 '미측정'으로 두고 막대를 그리지 않습니다. 태스크 비용은 보조 텍스트이며 별도 축이 아닙니다.",
            "Missing values are shown as 'Not measured' with no bar, never as 0. Task cost is a sub-label, not a second axis.",
          )}
        </p>
      </div>

      <Details summary={tr("전체 벤치마크 표 보기", "Show full benchmark table")}>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{tr("벤치마크", "Benchmark")}</th>
                <th>{tr("모델/하네스", "Model/harness")}</th>
                <th>{tr("출처", "Source")}</th>
                <th>{tr("점수", "Score")}</th>
                <th>{tr("메모·비용", "Note / cost")}</th>
              </tr>
            </thead>
            <tbody>
              {BENCHMARKS.flatMap((item) =>
                item.rows.flatMap((row) => {
                  const cells: ReactNode[] = [];
                  if (row.vendor !== null) {
                    cells.push(
                      <tr key={`${item.id}-${row.id}-vendor`}>
                        <th scope="row">{item.tabLabel}</th>
                        <td>{L(row.model)}</td>
                        <td>{tr("벤더", "Vendor")}</td>
                        <td>{benchmarkValueLabel(row.vendor, item.id)}</td>
                        <td>{row.vendorNote ? L(row.vendorNote) : "—"}</td>
                      </tr>,
                    );
                  }
                  if (row.independent !== null) {
                    cells.push(
                      <tr key={`${item.id}-${row.id}-independent`}>
                        <th scope="row">{item.tabLabel}</th>
                        <td>{L(row.model)}</td>
                        <td>{tr("독립", "Independent")}</td>
                        <td>{benchmarkValueLabel(row.independent, item.id)}</td>
                        <td>
                          {row.independentNote ? L(row.independentNote) : "—"}
                          {row.costSub ? ` · ${L(row.costSub)}` : ""}
                        </td>
                      </tr>,
                    );
                  }
                  return cells;
                }),
              )}
            </tbody>
          </table>
        </div>
      </Details>

      <NoscriptNote>
        {tr(
          "서버가 렌더링한 기본값(TB 4.1, 벤더+독립)과 위 전체 벤치마크 표가 JavaScript 없이도 그대로 보입니다. JavaScript가 있으면 벤치마크 탭과 벤더 발표 포함 토글을 조작할 수 있습니다.",
          "The server-rendered default (TB 4.1, vendor + independent) and the full benchmark table above remain visible without JavaScript. JavaScript enables the benchmark tabs and vendor-report toggle.",
        )}
      </NoscriptNote>

      <figcaption className={styles.caption}>
        {caption ? `${caption} ` : ""}
        {L(bench.caption)}
      </figcaption>
    </figure>
  );
}

/* ========================================================================== */
/* 3. CostLab                                                                 */
/* ========================================================================== */

export type CostLabProps = {
  defaultTab?: "token" | "caps" | "cap";
  defaultModel?: CostModelId;
  defaultPlan?: CapPlanId;
  title?: string;
  caption?: string;
  locale?: Locale;
};

const TOKEN_FIELDS: { field: keyof TokenProfile; ko: string; en: string }[] = [
  { field: "inputM", ko: "신규 입력 (M 토큰)", en: "New input (M tokens)" },
  { field: "cacheWriteM", ko: "캐시 쓰기 (M 토큰)", en: "Cache write (M tokens)" },
  { field: "cacheReadM", ko: "캐시 읽기 (M 토큰)", en: "Cache read (M tokens)" },
  { field: "outputM", ko: "출력 (M 토큰)", en: "Output (M tokens)" },
];

function capStatusText(status: CapStatus, tr: (ko: string, en: string) => string): string {
  switch (status) {
    case "pass":
      return tr("한도 이내 (pass)", "Within caps (pass)");
    case "cap5h":
      return tr("5시간 캡 초과", "5-hour cap exceeded");
    case "cap5h-ambiguous":
      return tr("5시간 캡 기준 불명확 — $10 기준 초과 / $20 기준 이내", "5-hour cap base unclear — over $10 base / within $20 base");
    case "weekly":
      return tr("주간 캡 초과", "Weekly cap exceeded");
    case "month":
      return tr("월 한도 소진", "Monthly allowance exhausted");
  }
}

function capStatusTone(status: CapStatus): "emerald" | "amber" | "rose" {
  if (status === "pass") return "emerald";
  if (status === "cap5h-ambiguous") return "amber";
  return "rose";
}

function CapGaugePanel({ locale, tr, evaluation }: { locale: Locale; tr: (ko: string, en: string) => string; evaluation: CapEvaluation }) {
  const L = useL(locale);
  const { plan } = evaluation;
  const fiveCap = plan.cap5h;
  const fiveNote =
    plan.ambiguity5h && fiveCap
      ? tr(
          `기준 풀 불명확: $10 기준 ${evaluation.pct5hLow}% / $20 기준 ${evaluation.pct5h}% (20% 캡)`,
          `Base pool unclear: ${evaluation.pct5hLow}% of $10 / ${evaluation.pct5h}% of $20 (20% cap)`,
        )
      : fiveCap
        ? tr(`캡 $${fiveCap.max}`, `Cap $${fiveCap.max}`)
        : undefined;
  const fiveValue =
    fiveCap === null
      ? tr("5시간 캡 없음", "No 5-hour cap")
      : plan.ambiguity5h
        ? `${formatUsd(evaluation.spend5h)} / ${formatUsd(fiveCap.min)}~${formatUsd(fiveCap.max)}`
        : `${formatUsd(evaluation.spend5h)} / ${formatUsd(fiveCap.max)}`;

  const weeklyValue =
    plan.capWeekly === null
      ? `${formatUsd(evaluation.weeklySpend)} / ${tr("게시 캡 없음", "no published cap")}`
      : `${formatUsd(evaluation.weeklySpend)} / ${formatUsd(plan.capWeekly)}`;

  const fiveTone = fiveHourTone(plan.id, evaluation.spend5h);
  const weeklyTone = plan.capWeekly === null ? "slate" : evaluation.weeklySpend > plan.capWeekly ? "rose" : "blue";
  const monthlyTone = evaluation.monthlyEstimate
    ? "slate"
    : evaluation.monthlySpend > plan.monthlyUsd
      ? "rose"
      : "blue";

  return (
    <div className={styles.meterStack} aria-live="polite">
      <div className={styles.statusRow}>
        <span className={`${styles.statusBadge} ${styles[`status_${capStatusTone(evaluation.status)}`]}`}>
          {capStatusText(evaluation.status, tr)}
        </span>
        {plan.ambiguity5h ? (
          <span className={`${styles.tag} ${styles.tagAmber}`}>{tr("$10 또는 $20 (기준 풀 불명확)", "$10 or $20 (base pool unclear)")}</span>
        ) : null}
      </div>
      <Meter
        label={tr("5시간 지출", "5-hour spend")}
        valueText={fiveValue}
        percent={evaluation.pct5h}
        tone={fiveTone}
        note={fiveNote}
        unavailableText={tr("5시간 캡 없음", "No 5-hour cap")}
      />
      <Meter
        label={tr("주간 지출", "Weekly spend")}
        valueText={weeklyValue}
        percent={evaluation.pctWeekly}
        tone={weeklyTone}
        note={plan.capWeekly === null ? tr("게시된 주간 캡 없음", "No published weekly cap") : tr(`캡 $${plan.capWeekly}`, `Cap $${plan.capWeekly}`)}
        unavailableText={tr("게시된 주간 캡 없음", "No published weekly cap")}
      />
      <Meter
        label={tr("월 누적(주간 입력 기준 추정)", "Monthly total (estimated from weekly input)")}
        valueText={`${formatUsd(evaluation.monthlySpend)} / ${formatUsd(plan.monthlyUsd)} (${tr("추정", "est.")})`}
        percent={evaluation.pctMonthly}
        tone={monthlyTone}
        note={
          evaluation.monthlyEstimate
            ? tr(
                `주간 지출 입력값을 월 누적으로 가정한 참고용 추정입니다. 이 플랜은 주간 캡($${plan.capWeekly})이 우선 적용되며 월간 수치는 상태 판정에 사용하지 않습니다.`,
                `Info-only estimate that treats weekly spend as the monthly total. This plan applies its weekly cap ($${plan.capWeekly}) first; the monthly figure is not used for the status verdict.`,
              )
            : tr(
                "주간 캡이 없어 주간 입력값을 월 누적으로 가정한 추정치가 월 한도 기준이 됩니다.",
                "There is no weekly cap, so the monthly limit is judged from this estimate that treats weekly input as the monthly total.",
              )
        }
      />
      {plan.ambiguity5h ? (
        <p className={styles.noteStrong}>
          {tr(
            "Vercel Token Pass $5의 5시간 캡은 월 허용량의 20%인데, 기준 풀이 $50(DeepSeek 1214 기준)이면 $10, $100(최대 풀)이면 $20입니다. 어느 쪽인지 문서로 확정되지 않아 두 값을 모두 표시합니다.",
            "Token Pass $5's 5-hour cap is 20% of the monthly allowance: $10 if the base is $50 (DeepSeek 1214 value) or $20 if it is the $100 maximum pool. The docs do not resolve this, so both values are shown.",
          )}
        </p>
      ) : null}
      <p className={styles.note}>{L(plan.caveat)}</p>
    </div>
  );
}

export function CostLab({
  defaultTab,
  defaultModel,
  defaultPlan,
  title,
  caption,
  locale = "ko",
}: CostLabProps) {
  const tr = useTr(locale);
  const L = useL(locale);
  const [tab, setTab] = useState<CostLabTab>(normalizeCostLabTab(defaultTab));
  const [modelId, setModelId] = useState<CostModelId>(getCostModel(defaultModel).id);
  const [profile, setProfile] = useState<TokenProfile>({ ...HEAVY_PROFILE });
  const [capPlanId, setCapPlanId] = useState<CapPlanId>(getCapPlan(defaultPlan).id);
  const [spend5h, setSpend5h] = useState<number>(CAP_DEFAULT_SPEND.spend5h);
  const [weekly, setWeekly] = useState<number>(CAP_DEFAULT_SPEND.weekly);
  const idBase = useId();

  const model = getCostModel(modelId);
  const result = computeMonthlyCost(modelId, profile);
  const offPeak = computeMonthlyCost("deepseek-offpeak", profile);
  const peak = computeMonthlyCost("deepseek-peak", profile);
  const capPlan = getCapPlan(capPlanId);
  const fiveHourDisabled = capPlan.cap5h === null;
  const evaluation = evaluateCaps(capPlanId, spend5h, weekly);

  const updateProfile = (field: keyof TokenProfile, value: number) => {
    setProfile((prev) => ({ ...prev, [field]: sanitizeTokenValue(value, field) }));
  };

  return (
    <figure className={`not-prose ${styles.wrap}`} data-mdx-visual="cost-lab">
      <header className={styles.header}>
        <p className={styles.kicker}>{tr("비용 실험실", "Cost lab")}</p>
        <p className={styles.title}>{title ?? tr("토큰 비용 계산기 & 캡 게이지", "Token cost calculator & cap gauge")}</p>
      </header>

      <div className={styles.tabs} role="group" aria-label={tr("탭 선택", "Choose tab")}>
        <button type="button" className={styles.tab} aria-pressed={tab === "token"} onClick={() => setTab("token")}>
          <span className={styles.tabName}>{tr("토큰 비용 계산기", "Token cost calculator")}</span>
        </button>
        <button type="button" className={styles.tab} aria-pressed={tab === "caps"} onClick={() => setTab("caps")}>
          <span className={styles.tabName}>{tr("캡 게이지", "Cap gauge")}</span>
        </button>
      </div>

      {tab === "token" ? (
        <div className={styles.panel}>
          <p className={styles.subHeading}>{tr("모델 단가 선택 (USD / 1M 토큰)", "Choose model rates (USD / 1M tokens)")}</p>
          <div className={styles.tabs} role="group" aria-label={tr("모델 선택", "Choose model")}>
            {COST_MODELS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.tab}
                aria-pressed={item.id === modelId}
                onClick={() => setModelId(item.id)}
              >
                <span className={styles.tabName}>{L(item.shortLabel)}</span>
              </button>
            ))}
          </div>
          <p className={styles.rateNote}>{L(model.rateNote)}</p>
          {model.officialDeepSeek ? (
            <p className={styles.noteStrong}>
              {tr(
                "DeepSeek 공식 API(캐시 쓰기 별도 없음 → 입력가로 가정). 피크: 평일 01–04·06–10 UTC(KST 10–13·15–19), 오프피크는 피크의 50%입니다.",
                "DeepSeek official API (no separate cache-write fee → assumed at input rate). Peak: weekdays 01–04 and 06–10 UTC (KST 10–13, 15–19); off-peak is 50% of peak.",
              )}
            </p>
          ) : null}

          <div className={styles.fieldGrid}>
            {TOKEN_FIELDS.map(({ field, ko, en }) => {
              const limits = TOKEN_INPUT_LIMITS[field];
              const rangeId = `${idBase}-${field}-range`;
              const numId = `${idBase}-${field}-num`;
              return (
                <div key={field} className={styles.field}>
                  <label className={styles.controlLabel} htmlFor={rangeId}>
                    {tr(ko, en)}
                  </label>
                  <div className={styles.rangeRow}>
                    <input
                      id={rangeId}
                      className={styles.range}
                      type="range"
                      min={limits.min}
                      max={limits.max}
                      step={limits.step}
                      value={profile[field]}
                      onChange={(event) => updateProfile(field, Number(event.target.value))}
                      aria-label={tr(`${ko} 슬라이더`, `${en} slider`)}
                    />
                    <input
                      id={numId}
                      className={styles.numInput}
                      type="number"
                      min={limits.min}
                      max={limits.max}
                      step={limits.step}
                      value={profile[field]}
                      onChange={(event) => {
                        const raw = event.target.value;
                        updateProfile(field, raw === "" ? 0 : Number(raw));
                      }}
                      aria-label={tr(`${ko} 숫자 입력`, `${en} numeric input`)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className={styles.result} aria-live="polite">
            <p className={styles.resultLabel}>{tr("월 API 비용 (추정)", "Monthly API cost (estimate)")}</p>
            <p className={styles.resultValue}>
              {formatUsd(result.usd)} <span className={styles.resultKrw}>{formatKrw(result.krw)}</span>
            </p>
            <p className={styles.resultSub}>
              {tr("내역: ", "Breakdown: ")}
              {tr("신규 입력", "new input")} {formatUsd(result.breakdown.inputUsd)} ·{" "}
              {tr("캐시 쓰기", "cache write")} {formatUsd(result.breakdown.cacheWriteUsd)} ·{" "}
              {tr("캐시 읽기", "cache read")} {formatUsd(result.breakdown.cacheReadUsd)} ·{" "}
              {tr("출력", "output")} {formatUsd(result.breakdown.outputUsd)}
            </p>
            {model.officialDeepSeek ? (
              <p className={styles.resultSub}>
                {tr("같은 사용량 기준: ", "Same usage: ")}
                {tr("오프피크", "off-peak")} {formatUsd(offPeak.usd)} · {tr("피크", "peak")} {formatUsd(peak.usd)} (
                {formatKrw(offPeak.krw)} / {formatKrw(peak.krw)})
              </p>
            ) : null}
            <p className={styles.assumption}>
              {tr(
                "사용량 가정: dev.to 중량 프로필, 실제와 다름 [출처 의존: 사용량 가정] · 캐시 쓰기 20M은 DeepSeek에서 입력가로 가정",
                "Usage assumption: dev.to heavy profile, not actual usage [source-dependent usage assumption] · 20M cache write is assumed at input rate for DeepSeek",
              )}
            </p>
          </div>

          <p className={styles.noteStrong}>
            {tr(
              "DeepSeek 공식 API는 중국 서버·학습 가능성이 있어 민감 코드에는 부적합합니다. 민감 코드는 P4(프라이버시) 경로를 사용하세요.",
              "DeepSeek official API is China-hosted and may train on inputs, so it is unsuitable for sensitive code. Use a P4 (privacy) path for sensitive code.",
            )}
          </p>

          <p className={styles.subHeading}>{tr("구독 단순 가격 비교 (달러 상한 아님)", "Simple subscription price comparison (not dollar caps)")}</p>
          <p className={styles.note}>
            {tr(
              "단순 가격 비교, 구독은 달러 상한이 아님 — 특정 구독을 추천하거나 최저가를 고르는 표가 아니며, 구독은 사용량·캡·모델에 따라 가치가 달라집니다.",
              "Simple price comparison; a subscription is not a dollar cap — this table does not recommend a subscription or rank lowest price, and value depends on usage, caps and models.",
            )}
          </p>
          <ul className={styles.planList}>
            {PLAN_COMPARE_ROWS.map((row) => (
              <li key={row.id} className={styles.planRow}>
                <span className={styles.planRowName}>{row.name}</span>
                <span className={styles.planRowPrice}>{L(row.priceLabel)}</span>
                <span className={styles.planRowNote}>{L(row.note)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className={styles.panel}>
          <div className={styles.tabs} role="group" aria-label={tr("캡 플랜 선택", "Choose cap plan")}>
            {CAP_PLANS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={styles.tab}
                aria-pressed={item.id === capPlanId}
                onClick={() => setCapPlanId(item.id)}
              >
                <span className={styles.tabName}>{item.name}</span>
                <span className={styles.tabSub}>
                  {formatUsd(item.priceUsd)}/{tr("월", "mo")}
                </span>
              </button>
            ))}
          </div>

          <div className={styles.excludedBox}>
            {EXCLUDED_CAP_PLANS.map((item) => (
              <p key={item.id} className={styles.excludedRow}>
                <span className={`${styles.tag} ${styles.tagRose}`}>{tr("제외", "Excluded")}</span>{" "}
                <strong>{item.name}</strong> — {L(item.reason)}
              </p>
            ))}
          </div>

          <div className={styles.planTop}>
            <div>
              <p className={styles.planName}>{capPlan.name}</p>
              <p className={styles.planPrice}>
                {formatUsd(capPlan.priceUsd)}/{tr("월", "mo")} · {tr("명목 월 ", "nominal monthly ")}
                {formatUsd(capPlan.monthlyUsd)} · {formatKrw(usdToKrw(capPlan.priceUsd))}
              </p>
            </div>
            {capPlan.ambiguity5h ? (
              <span className={`${styles.tag} ${styles.tagAmber}`}>{tr("$10 또는 $20 (기준 풀 불명확)", "$10 or $20 (base pool unclear)")}</span>
            ) : null}
          </div>
          <p className={styles.rateNote}>{L(capPlan.resetNote)}</p>

          <div className={styles.sliderGrid}>
            <div className={styles.field}>
              <label className={styles.controlLabel} htmlFor={`${idBase}-spend5h`}>
                {tr("5시간 지출 ($)", "5-hour spend ($)")}
              </label>
              <div className={styles.spendRow}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={fiveHourDisabled}
                  onClick={() =>
                    setSpend5h((value) =>
                      stepSpend(value, -5, CAP_SPEND_LIMITS.spend5h.min, CAP_SPEND_LIMITS.spend5h.max),
                    )
                  }
                  aria-label={tr("5시간 지출 $5 줄이기", "Decrease 5-hour spend by $5")}
                >
                  −$5
                </button>
                <input
                  id={`${idBase}-spend5h`}
                  className={styles.range}
                  type="range"
                  min={CAP_SPEND_LIMITS.spend5h.min}
                  max={CAP_SPEND_LIMITS.spend5h.max}
                  step={1}
                  value={spend5h}
                  disabled={fiveHourDisabled}
                  onChange={(event) => setSpend5h(Number(event.target.value))}
                  aria-label={tr("5시간 지출 슬라이더", "5-hour spend slider")}
                />
                <button
                  type="button"
                  className={styles.stepBtn}
                  disabled={fiveHourDisabled}
                  onClick={() =>
                    setSpend5h((value) =>
                      stepSpend(value, 5, CAP_SPEND_LIMITS.spend5h.min, CAP_SPEND_LIMITS.spend5h.max),
                    )
                  }
                  aria-label={tr("5시간 지출 $5 늘리기", "Increase 5-hour spend by $5")}
                >
                  +$5
                </button>
                <output className={styles.spendValue}>{formatUsd(spend5h)}</output>
              </div>
              {fiveHourDisabled ? (
                <p className={styles.hint}>
                  {tr(
                    "이 플랜은 5시간 캡이 없어 5시간 지출 입력이 비활성화됩니다.",
                    "This plan has no 5-hour cap, so the 5-hour spend input is disabled.",
                  )}
                </p>
              ) : null}
            </div>

            <div className={styles.field}>
              <label className={styles.controlLabel} htmlFor={`${idBase}-weekly`}>
                {tr("주간 지출 ($)", "Weekly spend ($)")}
              </label>
              <div className={styles.spendRow}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() =>
                    setWeekly((value) =>
                      stepSpend(value, -5, CAP_SPEND_LIMITS.weekly.min, CAP_SPEND_LIMITS.weekly.max),
                    )
                  }
                  aria-label={tr("주간 지출 $5 줄이기", "Decrease weekly spend by $5")}
                >
                  −$5
                </button>
                <input
                  id={`${idBase}-weekly`}
                  className={styles.range}
                  type="range"
                  min={CAP_SPEND_LIMITS.weekly.min}
                  max={CAP_SPEND_LIMITS.weekly.max}
                  step={1}
                  value={weekly}
                  onChange={(event) => setWeekly(Number(event.target.value))}
                  aria-label={tr("주간 지출 슬라이더", "Weekly spend slider")}
                />
                <button
                  type="button"
                  className={styles.stepBtn}
                  onClick={() =>
                    setWeekly((value) =>
                      stepSpend(value, 5, CAP_SPEND_LIMITS.weekly.min, CAP_SPEND_LIMITS.weekly.max),
                    )
                  }
                  aria-label={tr("주간 지출 $5 늘리기", "Increase weekly spend by $5")}
                >
                  +$5
                </button>
                <output className={styles.spendValue}>{formatUsd(weekly)}</output>
              </div>
            </div>
          </div>

          <CapGaugePanel locale={locale} tr={tr} evaluation={evaluation} />
        </div>
      )}

      <Details summary={tr("캡·단가 전체 표 보기", "Show full cap & rate table")}>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{tr("플랜", "Plan")}</th>
                <th>{tr("월 요금", "Monthly price")}</th>
                <th>{tr("명목 월 한도", "Nominal monthly")}</th>
                <th>{tr("5시간 캡", "5-hour cap")}</th>
                <th>{tr("주간 캡", "Weekly cap")}</th>
                <th>{tr("비고", "Notes")}</th>
              </tr>
            </thead>
            <tbody>
              {CAP_PLANS.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.name}</th>
                  <td>{formatUsd(item.priceUsd)}</td>
                  <td>{formatUsd(item.monthlyUsd)}</td>
                  <td>
                    {item.cap5h === null
                      ? tr("없음", "None")
                      : item.ambiguity5h
                        ? `$${item.cap5h.min} ${tr("또는", "or")} $${item.cap5h.max}`
                        : `$${item.cap5h.max} (20%)`}
                  </td>
                  <td>{item.capWeekly === null ? tr("게시 없음", "Not published") : `$${item.capWeekly} (50%)`}</td>
                  <td>{L(item.resetNote)}</td>
                </tr>
              ))}
              {EXCLUDED_CAP_PLANS.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{item.name}</th>
                  <td>$10</td>
                  <td>{tr("문서 상충", "Docs conflict")}</td>
                  <td>{tr("$18 또는 $10", "$18 or $10")}</td>
                  <td>{tr("$55 또는 $30 (7일)", "$55 or $30 (7d)")}</td>
                  <td>{L(item.reason)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{tr("모델", "Model")}</th>
                <th>{tr("입력", "Input")}</th>
                <th>{tr("캐시 쓰기", "Cache write")}</th>
                <th>{tr("캐시 읽기", "Cache read")}</th>
                <th>{tr("출력", "Output")}</th>
              </tr>
            </thead>
            <tbody>
              {COST_MODELS.map((item) => (
                <tr key={item.id}>
                  <th scope="row">{L(item.label)}</th>
                  <td>{formatUsd(item.input)}</td>
                  <td>{formatUsd(item.cacheWrite)}</td>
                  <td>{formatUsd(item.cacheRead)}</td>
                  <td>{formatUsd(item.output)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Details>

      <NoscriptNote>
        {tr(
          "서버가 렌더링한 기본값(OpenCode Go, 5시간 $15·주간 $30 → 75%/60%/30% 통과)과 위 캡·단가 표가 JavaScript 없이도 그대로 보입니다. JavaScript가 있으면 계산기/캡 탭과 모델 선택·지출 슬라이더를 조작할 수 있습니다.",
          "The server-rendered default (OpenCode Go, 5h $15 / weekly $30 → 75%/60%/30% pass) and the cap/rate tables above remain visible without JavaScript. JavaScript enables the calculator/caps tabs, model buttons and spend sliders.",
        )}
      </NoscriptNote>

      <figcaption className={styles.caption}>
        {caption ? `${caption} ` : ""}
        {tr(
          `기준일 2026-12-22 · 환율 1 USD = ${USD_KRW.toLocaleString("en-US")} KRW(${FX_DATE}) · 세금·수수료 별도 · 계산값은 단순 산술 추정`,
          `As of 2026-12-22 · FX 1 USD = ${USD_KRW.toLocaleString("en-US")} KRW (${FX_DATE}) · taxes/fees excluded · simple arithmetic estimate`,
        )}
      </figcaption>
    </figure>
  );
}

/* ========================================================================== */
/* 4. PrivacyBadgeMatrix                                                      */
/* ========================================================================== */

export type PrivacyBadgeMatrixProps = {
  defaultFilter?: PrivacyFilter;
  title?: string;
  caption?: string;
  locale?: Locale;
};

function tagClass(tag: PrivacyRow["tag"]): string {
  switch (tag) {
    case "확인됨":
      return styles.tagEmerald;
    case "출처 의존":
      return styles.tagAmber;
    case "문서 상충":
      return styles.tagRose;
    default:
      return styles.tagSlate;
  }
}

function tagLabel(tag: PrivacyRow["tag"], tr: (ko: string, en: string) => string): string {
  switch (tag) {
    case "확인됨":
      return tr("확인됨", "Confirmed");
    case "출처 의존":
      return tr("출처 의존", "Source-dependent");
    case "문서 상충":
      return tr("문서 상충", "Docs conflict");
    default:
      return tr("미확인", "Unverified");
  }
}

function normalizePrivacyFilter(filter: string | undefined): PrivacyFilter {
  return filter === "sensitive" || filter === "zdr" ? filter : "all";
}

export function PrivacyBadgeMatrix({
  defaultFilter,
  title,
  caption,
  locale = "ko",
}: PrivacyBadgeMatrixProps) {
  const tr = useTr(locale);
  const L = useL(locale);
  const [filter, setFilter] = useState<PrivacyFilter>(normalizePrivacyFilter(defaultFilter));
  const ordered = orderPrivacyRows(filter);
  const filters: { id: PrivacyFilter; label: string }[] = [
    { id: "all", label: tr("전체", "All") },
    { id: "sensitive", label: tr("민감 코드", "Sensitive code") },
    { id: "zdr", label: tr("ZDR", "ZDR") },
  ];

  return (
    <figure className={`not-prose ${styles.wrap}`} data-mdx-visual="privacy-matrix">
      <header className={styles.header}>
        <p className={styles.kicker}>{tr("데이터 주권 매트릭스", "Data sovereignty matrix")}</p>
        <p className={styles.title}>{title ?? tr("어디까지가 ZDR인가", "How far does ZDR actually go?")}</p>
      </header>

      <div className={styles.tabs} role="group" aria-label={tr("필터 선택", "Choose filter")}>
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            className={styles.tab}
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
          >
            <span className={styles.tabName}>{item.label}</span>
          </button>
        ))}
      </div>

      <div className={styles.takeaway} aria-live="polite">
        <p className={styles.takeawayLabel}>{tr("핵심 요약", "Takeaway")}</p>
        <p className={styles.takeawayText}>{L(PRIVACY_TAKEAWAY)}</p>
        {filter !== "all" ? (
          <p className={styles.takeawaySub}>
            {tr(
              "조건을 충족하는 경로를 위로 정렬하고, 부적합한 경로는 이유와 함께 흐리게 남겨 두었습니다. 안전 점수는 매기지 않습니다.",
              "Paths meeting the conditions are sorted to the top; unsuitable paths stay visible, dimmed, with the reason. No safety score is assigned.",
            )}
          </p>
        ) : null}
      </div>

      <ul className={styles.privacyList}>
        {ordered.map(({ row, dimmed, reason }) => (
          <li
            key={row.id}
            className={`${styles.privacyRow}${dimmed ? ` ${styles.dimmed}` : ""}`}
            data-privacy-row={row.id}
          >
            <div className={styles.privacyHead}>
              <p className={styles.privacyName}>{row.name}</p>
              <span className={`${styles.tag} ${tagClass(row.tag)}`}>{tagLabel(row.tag, tr)}</span>
            </div>
            {reason ? (
              <p className={dimmed ? styles.reasonNo : styles.reason}>
                {L(reason)}
              </p>
            ) : null}
            <dl className={styles.facts}>
              <div className={styles.fact}>
                <dt>{tr("ZDR 범위", "ZDR scope")}</dt>
                <dd>{L(row.zdrScope)}</dd>
              </div>
              <div className={styles.fact}>
                <dt>{tr("학습 사용", "Training")}</dt>
                <dd>{L(row.training)}</dd>
              </div>
              <div className={styles.fact}>
                <dt>{tr("리전", "Region")}</dt>
                <dd>{L(row.region)}</dd>
              </div>
              <div className={styles.fact}>
                <dt>{tr("필수 설정", "Required setting")}</dt>
                <dd>{L(row.requiredSetting)}</dd>
              </div>
            </dl>
            <Details summary={tr("조치·주의사항 보기", "Show actions & caveats")}>
              <ul className={styles.detailList}>
                {row.details.map((detail, index) => (
                  <li key={index}>{L(detail)}</li>
                ))}
              </ul>
            </Details>
          </li>
        ))}
      </ul>

      <NoscriptNote>
        {tr(
          "서버가 렌더링한 기본값(전체 필터)의 11개 행과 각 행의 조치·주의사항이 JavaScript 없이도 그대로 보입니다. JavaScript가 있으면 전체/민감 코드/ZDR 필터를 조작할 수 있습니다.",
          "The server-rendered default (all filter) shows all 11 rows and every row's actions/caveats without JavaScript. JavaScript enables the all/sensitive-code/ZDR filters.",
        )}
      </NoscriptNote>

      <figcaption className={styles.caption}>
        {caption ??
          tr(
            "기준일 2026-12-22 · 각 행의 검증 태그는 연구 보고서 기준(확인됨/출처 의존/미확인/문서 상충)이며 해당 행 ZDR 주장의 대표(지배적) 상태를 뜻합니다 · 세부 항목별 태그는 펼침 메모를 따릅니다 · ZDR 주장은 주체·범위·조건과 함께 읽어야 합니다",
            "As of 2026-12-22 · each row's verification tag follows the research reports (confirmed / source-dependent / unverified / docs conflict) and represents the dominant status of that row's ZDR claim · per-item tags follow the expandable notes · read every ZDR claim with its subject, scope and conditions",
          )}
      </figcaption>
    </figure>
  );
}

/* ========================================================================== */
/* 5. MigrationPlanner                                                        */
/* ========================================================================== */

export type MigrationPlannerProps = {
  defaultSubscription?: MigrationSubscription;
  defaultBudget?: MigrationBudget;
  defaultSensitivity?: MigrationSensitivity;
  defaultIntensity?: MigrationIntensity;
  defaultNeed?: MigrationNeed;
  title?: string;
  caption?: string;
  locale?: Locale;
};

function PersonaCard({
  personaId,
  L,
  badge,
}: {
  personaId: PersonaId;
  L: (text: LText) => string;
  badge: string;
}) {
  const persona = MIGRATION_PERSONAS[personaId];
  return (
    <section className={styles.personaCard}>
      <div className={styles.personaHead}>
        <p className={styles.personaTitle}>{L(persona.title)}</p>
        <span className={`${styles.tag} ${styles.tagBlue}`}>{badge}</span>
      </div>
      <p className={styles.personaPrice}>{L(persona.priceLabel)}</p>
      <p className={styles.personaSummary}>{L(persona.summary)}</p>
      <ul className={styles.detailList}>
        {persona.options.map((option, index) => (
          <li key={index}>{L(option)}</li>
        ))}
      </ul>
      <ul className={`${styles.detailList} ${styles.caveatList}`}>
        {persona.caveats.map((caveat, index) => (
          <li key={index}>{L(caveat)}</li>
        ))}
      </ul>
    </section>
  );
}

export function MigrationPlanner({
  defaultSubscription,
  defaultBudget,
  defaultSensitivity,
  defaultIntensity,
  defaultNeed,
  title,
  caption,
  locale = "ko",
}: MigrationPlannerProps) {
  const tr = useTr(locale);
  const L = useL(locale);
  const idBase = useId();

  const initialSubscription = MIGRATION_SUBSCRIPTIONS.some((item) => item.id === defaultSubscription)
    ? (defaultSubscription as MigrationSubscription)
    : MIGRATION_DEFAULTS.subscription;
  const initialBudget = MIGRATION_BUDGETS.some((item) => item.id === defaultBudget)
    ? (defaultBudget as MigrationBudget)
    : MIGRATION_DEFAULTS.budget;
  const initialSensitivity = MIGRATION_SENSITIVITIES.some((item) => item.id === defaultSensitivity)
    ? (defaultSensitivity as MigrationSensitivity)
    : MIGRATION_DEFAULTS.sensitivity;
  const initialIntensity = MIGRATION_INTENSITIES.some((item) => item.id === defaultIntensity)
    ? (defaultIntensity as MigrationIntensity)
    : MIGRATION_DEFAULTS.intensity;
  const initialNeed = MIGRATION_NEEDS.some((item) => item.id === defaultNeed)
    ? (defaultNeed as MigrationNeed)
    : MIGRATION_DEFAULTS.need;

  const [subscription, setSubscription] = useState<MigrationSubscription>(initialSubscription);
  const [budget, setBudget] = useState<MigrationBudget>(initialBudget);
  const [sensitivity, setSensitivity] = useState<MigrationSensitivity>(initialSensitivity);
  const [intensity, setIntensity] = useState<MigrationIntensity>(initialIntensity);
  const [need, setNeed] = useState<MigrationNeed>(initialNeed);

  const input = { subscription, budget, sensitivity, intensity, need };
  const { primary, alternative } = recommendMigration(input);
  const cost = summarizeMigrationCost(input);
  const currentPrice = getSubscriptionPrice(subscription);
  const hasSub = subscription !== "none";
  const primaryPersona = MIGRATION_PERSONAS[primary];
  const alternativePersona = MIGRATION_PERSONAS[alternative];

  return (
    <figure className={`not-prose ${styles.wrap}`} data-mdx-visual="migration-planner">
      <header className={styles.header}>
        <p className={styles.kicker}>{tr("이전 플래너", "Migration planner")}</p>
        <p className={styles.title}>{title ?? tr("내 조건으로 조합 찾기", "Find a combo for your situation")}</p>
      </header>

      <div className={styles.plannerGrid}>
        <div className={styles.field}>
          <label className={styles.controlLabel} htmlFor={`${idBase}-subscription`}>
            {tr("1. 지금 쓰는 구독", "1. Current subscription")}
          </label>
          <select
            id={`${idBase}-subscription`}
            className={styles.select}
            value={subscription}
            onChange={(event) => setSubscription(event.target.value as MigrationSubscription)}
          >
            {MIGRATION_SUBSCRIPTIONS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.id === "none"
                  ? tr("구독 없음", "No subscription")
                  : `${item.label} — ${formatUsd(item.priceUsd)}/${tr("월", "mo")}`}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.controlLabel} htmlFor={`${idBase}-sensitivity`}>
            {tr("2. 코드 민감도", "2. Code sensitivity")}
          </label>
          <select
            id={`${idBase}-sensitivity`}
            className={styles.select}
            value={sensitivity}
            onChange={(event) => setSensitivity(event.target.value as MigrationSensitivity)}
          >
            {MIGRATION_SENSITIVITIES.map((item) => (
              <option key={item.id} value={item.id}>
                {L(item.label)}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.controlLabel} htmlFor={`${idBase}-intensity`}>
            {tr("3. 사용 강도", "3. Usage intensity")}
          </label>
          <select
            id={`${idBase}-intensity`}
            className={styles.select}
            value={intensity}
            onChange={(event) => setIntensity(event.target.value as MigrationIntensity)}
          >
            {MIGRATION_INTENSITIES.map((item) => (
              <option key={item.id} value={item.id}>
                {L(item.label)}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.controlLabel} htmlFor={`${idBase}-need`}>
            {tr("4. 주 용도", "4. Main need")}
          </label>
          <select
            id={`${idBase}-need`}
            className={styles.select}
            value={need}
            onChange={(event) => setNeed(event.target.value as MigrationNeed)}
          >
            {MIGRATION_NEEDS.map((item) => (
              <option key={item.id} value={item.id}>
                {L(item.label)}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.controlLabel} htmlFor={`${idBase}-budget`}>
            {tr("월 예산 상한 (구독+보조 합계)", "Monthly budget cap (subscription + add-on)")}
          </label>
          <select
            id={`${idBase}-budget`}
            className={styles.select}
            value={budget}
            onChange={(event) => setBudget(event.target.value as MigrationBudget)}
          >
            {MIGRATION_BUDGETS.map((item) => (
              <option key={item.id} value={item.id}>
                {L(item.label)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.result} aria-live="polite">
        <p className={styles.resultLabel}>{tr("추천 조합", "Recommended combo")}</p>
        <p className={styles.resultValue}>
          {tr("주 선택: ", "Primary: ")}
          {L(primaryPersona.title)} · {tr("대안: ", "Alternative: ")}
          {L(alternativePersona.title)}
        </p>
        {hasSub ? (
          <>
            <p className={styles.resultSub}>
              {tr("현재 월 비용: ", "Current monthly cost: ")}
              {formatUsd(currentPrice)} ({formatKrw(usdToKrw(currentPrice))})
            </p>
            {primary === "hybrid" ? (
              <p className={styles.resultSub}>
                {tr(
                  `주 선택 유지 시 월 ${formatUsd(cost.primaryRange.min)}~${formatUsd(cost.primaryRange.max)} — 추가 지출 ${formatUsd(5)}~${formatUsd(10)}/월(이중 지출 경고).`,
                  `Keeping the primary costs ${formatUsd(cost.primaryRange.min)}–${formatUsd(cost.primaryRange.max)}/mo — an extra ${formatUsd(5)}–${formatUsd(10)}/mo (double-spend warning).`,
                )}
              </p>
            ) : (
              <p className={styles.resultSub}>
                {tr("주 선택 예상 월 비용: ", "Primary estimated monthly cost: ")}
                {formatUsd(cost.primaryRange.min)}~{formatUsd(cost.primaryRange.max)} (
                {formatKrw(usdToKrw(cost.primaryRange.min))}~{formatKrw(usdToKrw(cost.primaryRange.max))})
              </p>
            )}
            {cost.savings ? (
              <p className={styles.resultValue}>
                {tr(
                  `해지·다운그레이드 시, 4주 검증 후 다음 달부터 절감 범위: ${formatUsd(cost.savings.min)}~${formatUsd(cost.savings.max)}/월`,
                  `If you cancel/downgrade, savings from the month after the 4-week check: ${formatUsd(cost.savings.min)}–${formatUsd(cost.savings.max)}/mo`,
                )}
              </p>
            ) : null}
            {primary === "hybrid" ? (
              <p className={styles.resultSub}>
                {tr(
                  `대안(${L(alternativePersona.title)})으로 바로 전환 시 절감 범위: ${formatUsd(cost.alternativeSavings?.min ?? 0)}~${formatUsd(cost.alternativeSavings?.max ?? 0)}/월`,
                  `Switching to the alternative (${L(alternativePersona.title)}) gives a savings range of ${formatUsd(cost.alternativeSavings?.min ?? 0)}–${formatUsd(cost.alternativeSavings?.max ?? 0)}/mo`,
                )}
              </p>
            ) : null}
          </>
        ) : (
          <p className={styles.resultSub}>
            {tr("현재 구독 없음 — 신규 월 비용만 표시: ", "No current subscription — new monthly cost only: ")}
            {formatUsd(cost.primaryRange.min)}~{formatUsd(cost.primaryRange.max)} (
            {formatKrw(usdToKrw(cost.primaryRange.min))}~{formatKrw(usdToKrw(cost.primaryRange.max))})
          </p>
        )}
        <p className={styles.assumption}>
          {tr(
            "가정: 월 고정가, 세금·수수료·환율 제외, 프로모션·캡·실사용량에 따라 달라짐. 요금 인상·절감률을 보장하지 않으며 새 가격 사실은 P3/P4 범위만 사용합니다.",
            "Assumptions: fixed monthly prices, taxes/fees/FX excluded, varies with promos, caps and actual usage. No rate or savings percentage is promised; no new price facts beyond P3/P4.",
          )}
        </p>
      </div>

      <div className={styles.personaGrid}>
        <PersonaCard personaId={primary} L={L} badge={tr("주 선택", "Primary")} />
        <PersonaCard personaId={alternative} L={L} badge={tr("대안", "Alternative")} />
      </div>

      <section className={styles.checklistBox}>
        <p className={styles.subHeading}>{tr("4주 검증 체크리스트", "4-week verification checklist")}</p>
        <ol className={styles.checklist}>
          {MIGRATION_CHECKLIST.map((item) => (
            <li key={item.week}>
              <strong>{L(item.title)}</strong> — {L(item.body)}
            </li>
          ))}
        </ol>
      </section>

      <Details summary={tr("4개 페르소나 전체 카드 보기", "Show all four persona cards")}>
        <div className={styles.personaGrid}>
          {(Object.keys(MIGRATION_PERSONAS) as PersonaId[]).map((personaId) => (
            <PersonaCard
              key={personaId}
              personaId={personaId}
              L={L}
              badge={L(MIGRATION_PERSONAS[personaId].priceLabel)}
            />
          ))}
        </div>
        <p className={styles.note}>
          {tr(
            "결정 규칙: 회사 민감 코드는 Vercel·ZDR 우선(디자인 겸용이면 대안에 디자인), 디자인 중심은 디자인 겸용, 구독 없음은 가성비 단독, 구독 보유 + 개인/공개는 강도·예산에 따라 가성비 단독/Vercel·ZDR/하이브리드로 갈립니다.",
            "Decision rule: company-sensitive code prefers Vercel·ZDR (design as alternative if design-focused); design-first goes to design combo; no subscription goes to value-only; existing subscription + personal/public splits into value-only, Vercel·ZDR or hybrid by intensity and budget.",
          )}
        </p>
      </Details>

      <NoscriptNote>
        {tr(
          "서버가 렌더링한 기본값(Claude Pro + 개인 + 보통 + 코딩 + ~$20 예산 → 주 선택 Vercel·ZDR, 대안 하이브리드)과 위 페르소나·체크리스트가 JavaScript 없이도 그대로 보입니다. JavaScript가 있으면 구독·민감도·강도·용도·예산 선택을 바꿀 수 있습니다.",
          "The server-rendered default (Claude Pro + personal + medium + coding + ~$20 budget → primary Vercel·ZDR, alternative hybrid) plus the personas and checklist above remain visible without JavaScript. JavaScript enables changing the subscription, sensitivity, intensity, need and budget selectors.",
        )}
      </NoscriptNote>

      <figcaption className={styles.caption}>
        {caption ??
          tr(
            "기준일 2026-12-22 · 4주는 검증 기간이며 절감은 해지·다운그레이드 후 다음 달부터 · 구독 유지 + API 추가는 절감이 아님",
            "As of 2026-12-22 · the 4 weeks are a verification period; savings start the month after cancelling/downgrading · keeping a subscription while adding an API is not savings",
          )}
      </figcaption>
    </figure>
  );
}
