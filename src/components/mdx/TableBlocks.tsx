import type { ComponentPropsWithoutRef } from "react";
import styles from "./TableBlocks.module.css";

function normalizeAlign(align?: string | null): "left" | "center" | "right" {
  if (align === "center" || align === "right") return align;
  return "left";
}

function alignmentFromStyle(style: unknown): "left" | "center" | "right" | undefined {
  if (!style) return undefined;
  if (typeof style === "string") {
    const match = /text-align\s*:\s*(left|center|right)/i.exec(style);
    return match
      ? (match[1].toLowerCase() as "left" | "center" | "right")
      : undefined;
  }
  if (typeof style === "object" && "textAlign" in style) {
    const value = (style as { textAlign?: unknown }).textAlign;
    if (value === "left" || value === "center" || value === "right") {
      return value;
    }
  }
  return undefined;
}

function alignClass(align?: string | null) {
  const normalized = normalizeAlign(align);
  if (normalized === "center") return styles.alignCenter;
  if (normalized === "right") return styles.alignRight;
  return styles.alignLeft;
}

function joinClasses(...values: Array<string | undefined | false>) {
  return values.filter(Boolean).join(" ");
}

export function MdxTable({
  children,
  className,
  scrollLabel = "Scrollable table",
  ...props
}: ComponentPropsWithoutRef<"table"> & { scrollLabel?: string }) {
  return (
    <div
      className={styles.wrap}
      role="region"
      aria-label={scrollLabel}
      tabIndex={0}
    >
      <table {...props} className={joinClasses(styles.table, className)}>
        {children}
      </table>
    </div>
  );
}

export function MdxThead({
  className,
  ...props
}: ComponentPropsWithoutRef<"thead">) {
  return <thead {...props} className={className} />;
}

export function MdxTbody({
  className,
  ...props
}: ComponentPropsWithoutRef<"tbody">) {
  return <tbody {...props} className={className} />;
}

export function MdxTfoot({
  className,
  ...props
}: ComponentPropsWithoutRef<"tfoot">) {
  return <tfoot {...props} className={className} />;
}

export function MdxTr({
  className,
  ...props
}: ComponentPropsWithoutRef<"tr">) {
  return <tr {...props} className={className} />;
}

export function MdxCaption({
  className,
  ...props
}: ComponentPropsWithoutRef<"caption">) {
  return <caption {...props} className={className} />;
}

type ExtraCellAttributes = {
  colspan?: number | string;
  rowspan?: number | string;
};

function resolveSpan(
  camelCase: number | undefined,
  lowercase: number | string | undefined,
) {
  if (camelCase !== undefined) return camelCase;
  if (lowercase === undefined) return undefined;
  const parsed = Number(lowercase);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function MdxTh({
  align,
  style,
  className,
  children,
  colspan,
  rowspan,
  colSpan,
  rowSpan,
  ...props
}: ComponentPropsWithoutRef<"th"> & ExtraCellAttributes) {
  const resolvedAlign = align ?? alignmentFromStyle(style);
  const normalized = normalizeAlign(resolvedAlign);
  return (
    <th
      {...props}
      style={style}
      colSpan={resolveSpan(colSpan, colspan)}
      rowSpan={resolveSpan(rowSpan, rowspan)}
      data-align={normalized}
      className={joinClasses(alignClass(resolvedAlign), className)}
    >
      {children}
    </th>
  );
}

export function MdxTd({
  align,
  style,
  className,
  children,
  colspan,
  rowspan,
  colSpan,
  rowSpan,
  ...props
}: ComponentPropsWithoutRef<"td"> & ExtraCellAttributes) {
  const resolvedAlign = align ?? alignmentFromStyle(style);
  const normalized = normalizeAlign(resolvedAlign);
  return (
    <td
      {...props}
      style={style}
      colSpan={resolveSpan(colSpan, colspan)}
      rowSpan={resolveSpan(rowSpan, rowspan)}
      data-align={normalized}
      className={joinClasses(alignClass(resolvedAlign), className)}
    >
      {children}
    </td>
  );
}
