type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
};

type MergeDirection = "left" | "up";

type CellEntry = {
  node: HastNode;
  col: number;
  span: number;
  rowSpan: number;
  marker: MergeDirection | null;
};

// Markers must survive MDX parsing (`<<` is parsed as a JSX tag in MDX),
// and must be unlikely to appear as literal cell content in existing posts.
const LEFT_MARKERS = new Set(["[[←]]", "[[left]]"]);
const UP_MARKERS = new Set(["[[↑]]", "[[up]]", "[[^^]]"]);

function isElement(node: HastNode | undefined, tagName?: string): node is HastNode {
  return Boolean(
    node && node.type === "element" && (!tagName || node.tagName === tagName),
  );
}

function cellMarker(cell: HastNode): MergeDirection | null {
  // Only a plain text marker merges cells. Inline code such as `[[←]]`
  // remains literal content.
  const meaningfulChildren = (cell.children ?? []).filter(
    (child) => !(child.type === "text" && !(child.value ?? "").trim()),
  );
  if (meaningfulChildren.length !== 1) return null;
  const [only] = meaningfulChildren;
  if (only.type !== "text") return null;
  const value = (only.value ?? "").trim();
  if (LEFT_MARKERS.has(value)) return "left";
  if (UP_MARKERS.has(value)) return "up";
  return null;
}

function rowCells(row: HastNode) {
  return (row.children ?? []).filter(
    (child) => isElement(child, "th") || isElement(child, "td"),
  );
}

type TableRow = { row: HastNode; section: string };

function tableRows(table: HastNode): TableRow[] {
  const rows: TableRow[] = [];
  for (const child of table.children ?? []) {
    if (!isElement(child)) continue;
    if (
      child.tagName === "thead" ||
      child.tagName === "tbody" ||
      child.tagName === "tfoot"
    ) {
      for (const row of child.children ?? []) {
        if (isElement(row, "tr")) rows.push({ row, section: child.tagName });
      }
    } else if (child.tagName === "tr") {
      rows.push({ row: child, section: "tr" });
    }
  }
  return rows;
}

function mergeTable(table: HastNode) {
  const rows = tableRows(table);
  let grid: (CellEntry | undefined)[] = [];
  let previousSection: string | null = null;

  for (const { row, section } of rows) {
    const cells = rowCells(row);
    const entries: CellEntry[] = [];
    const horizontallyAbsorbed = new Set<HastNode>();

    cells.forEach((cell, col) => {
      const marker = cellMarker(cell);
      const previous = entries[entries.length - 1];
      if (marker === "left" && previous) {
        previous.span = col - previous.col + 1;
        horizontallyAbsorbed.add(cell);
        return;
      }
      // Consecutive upward markers cover the width of a merged cell above,
      // so `| [[↑]] | [[↑]] |` can continue a 2-column merged cell.
      if (marker === "up" && previous?.marker === "up") {
        previous.span = col - previous.col + 1;
        horizontallyAbsorbed.add(cell);
        return;
      }
      entries.push({
        node: cell,
        col,
        span: 1,
        rowSpan: 1,
        marker,
      });
    });

    if (horizontallyAbsorbed.size && row.children) {
      row.children = row.children.filter(
        (child) => !horizontallyAbsorbed.has(child),
      );
    }

    const canMergeUp = section !== "thead" && section === previousSection;
    const nextGrid: (CellEntry | undefined)[] = [];
    const verticallyAbsorbed = new Set<HastNode>();
    const rowSpanIncreased = new Set<CellEntry>();

    for (const entry of entries) {
      if (entry.marker === "up" && canMergeUp) {
        const above = grid[entry.col];
        if (
          above &&
          above.marker === null &&
          above.col === entry.col &&
          above.span === entry.span
        ) {
          if (!rowSpanIncreased.has(above)) {
            above.rowSpan += 1;
            rowSpanIncreased.add(above);
            above.node.properties = {
              ...above.node.properties,
              rowSpan: above.rowSpan,
            };
          }
          verticallyAbsorbed.add(entry.node);
          for (let offset = 0; offset < entry.span; offset++) {
            nextGrid[entry.col + offset] = above;
          }
          continue;
        }
      }

      if (entry.span > 1) {
        entry.node.properties = {
          ...entry.node.properties,
          colSpan: entry.span,
        };
      }
      for (let offset = 0; offset < entry.span; offset++) {
        nextGrid[entry.col + offset] = entry;
      }
    }

    if (verticallyAbsorbed.size && row.children) {
      row.children = row.children.filter(
        (child) => !verticallyAbsorbed.has(child),
      );
    }

    grid = nextGrid;
    previousSection = section;
  }
}

function visit(node: HastNode) {
  if (isElement(node, "table")) mergeTable(node);
  for (const child of node.children ?? []) visit(child);
}

/**
 * Adds GFM pipe-table cell merging without changing ordinary tables.
 *
 * - A cell containing `[[←]]` (or `[[left]]`) merges into the cell on its left.
 * - A cell containing `[[↑]]` (or `[[up]]` / `[[^^]]`) merges into the cell above.
 *
 * Existing tables without markers are left untouched.
 */
export function rehypeTableMerge() {
  return function (tree: HastNode) {
    visit(tree);
  };
}
