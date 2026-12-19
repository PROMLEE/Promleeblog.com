import type { ReactNode } from "react";
import styles from "./VisualBlocks.module.css";

export type Tone = "default" | "blue" | "emerald" | "amber" | "rose" | "slate";

const TONE_CLASS: Record<Tone, string> = {
  default: styles.toneDefault,
  blue: styles.toneBlue,
  emerald: styles.toneEmerald,
  amber: styles.toneAmber,
  rose: styles.toneRose,
  slate: styles.toneSlate,
};

function normalizeTone(tone?: string): Tone {
  return tone && Object.prototype.hasOwnProperty.call(TONE_CLASS, tone)
    ? (tone as Tone)
    : "default";
}

export function KpiGrid({
  title,
  caption,
  columns,
  children,
}: {
  title?: string;
  caption?: string;
  columns?: 2 | 3 | 4 | "2" | "3" | "4";
  children: ReactNode;
}) {
  const col = Number(columns) === 3 ? 3 : Number(columns) === 4 ? 4 : 2;
  const colClass =
    col === 3 ? styles.kpiCols3 : col === 4 ? styles.kpiCols4 : styles.kpiCols2;
  return (
    <figure
      className={`not-prose ${styles.wrap}`}
      data-mdx-visual="kpi-grid"
    >
      {title ? (
        <header className={styles.header}>
          <p className={styles.title}>{title}</p>
        </header>
      ) : null}
      <div className={`${styles.grid} ${colClass}`}>{children}</div>
      {caption ? (
        <figcaption className={styles.caption}>{caption}</figcaption>
      ) : null}
    </figure>
  );
}

export function KpiCard({
  label,
  value,
  sub,
  badge,
  tone,
}: {
  label: string;
  value: string;
  sub?: string;
  badge?: string;
  tone?: Tone;
}) {
  const t = normalizeTone(tone);
  return (
    <section
      className={`${styles.card} ${TONE_CLASS[t]}${t !== "default" ? ` ${styles.cardAccent}` : ""}`}
    >
      <div className={styles.kpiTop}>
        <p className={styles.kpiLabel}>{label}</p>
        {badge ? <span className={styles.badge}>{badge}</span> : null}
      </div>
      <p className={styles.kpiValue}>{value}</p>
      {sub ? <p className={styles.kpiSub}>{sub}</p> : null}
    </section>
  );
}

export function BarChart({
  title,
  caption,
  children,
}: {
  title?: string;
  caption?: string;
  children: ReactNode;
}) {
  return (
    <figure
      className={`not-prose ${styles.wrap} ${styles.panel}`}
      data-mdx-visual="bar-chart"
    >
      {title ? (
        <header className={styles.panelHeader}>
          <p className={styles.panelTitle}>{title}</p>
        </header>
      ) : null}
      <div className={styles.barBody}>{children}</div>
      {caption ? (
        <figcaption className={styles.caption}>{caption}</figcaption>
      ) : null}
    </figure>
  );
}

export function BarGroup({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.barGroup}>
      <header className={styles.groupHeader}>
        <p className={styles.groupTitle}>{title}</p>
        {note ? <p className={styles.groupNote}>{note}</p> : null}
      </header>
      <div className={styles.barList}>{children}</div>
    </section>
  );
}

export function BarItem({
  label,
  display,
  percent,
  sub,
  tone,
  highlight,
}: {
  label: string;
  display: string;
  percent: number | string;
  sub?: string;
  tone?: Tone;
  highlight?: boolean;
}) {
  const raw = Number(percent);
  const pct = Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
  const t: Tone = tone ? normalizeTone(tone) : highlight ? "blue" : "slate";
  return (
    <div
      className={`${styles.barItem} ${TONE_CLASS[t]}${highlight ? ` ${styles.barHighlight}` : ""}`}
    >
      <div className={styles.barRow}>
        <p className={styles.barLabel}>{label}</p>
        <p className={styles.barDisplay}>{display}</p>
      </div>
      <div
        className={styles.barTrack}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${label}: ${display}`}
      >
        <div className={styles.barFill} style={{ width: `${pct}%` }} />
      </div>
      {sub ? <p className={styles.barSub}>{sub}</p> : null}
    </div>
  );
}

export function CompareGrid({
  title,
  caption,
  columns,
  children,
}: {
  title?: string;
  caption?: string;
  columns?: 2 | 3 | "2" | "3";
  children: ReactNode;
}) {
  const col = Number(columns) === 3 ? 3 : 2;
  return (
    <figure
      className={`not-prose ${styles.wrap}`}
      data-mdx-visual="compare-grid"
    >
      {title ? (
        <header className={styles.header}>
          <p className={styles.title}>{title}</p>
        </header>
      ) : null}
      <div
        className={`${styles.grid} ${col === 3 ? styles.compareCols3 : styles.compareCols2}`}
      >
        {children}
      </div>
      {caption ? (
        <figcaption className={styles.caption}>{caption}</figcaption>
      ) : null}
    </figure>
  );
}

export function CompareCard({
  title,
  badge,
  tone,
  children,
}: {
  title: string;
  badge?: string;
  tone?: Tone;
  children: ReactNode;
}) {
  const t = normalizeTone(tone);
  return (
    <section
      className={`${styles.card} ${styles.compareCard} ${TONE_CLASS[t]}${t !== "default" ? ` ${styles.cardAccent}` : ""}`}
    >
      <header className={styles.compareHeader}>
        <p className={styles.compareTitle}>{title}</p>
        {badge ? <span className={styles.badge}>{badge}</span> : null}
      </header>
      <div className={styles.compareBody}>{children}</div>
    </section>
  );
}
