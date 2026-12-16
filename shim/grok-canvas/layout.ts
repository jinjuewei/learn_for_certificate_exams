export type LayoutNodeIn = { id: string };
export type LayoutEdgeIn = { from: string; to: string };

export type LayoutOptions = {
  nodes: LayoutNodeIn[];
  edges: LayoutEdgeIn[];
  direction?: "vertical" | "horizontal";
  nodeWidth: number;
  nodeHeight: number;
  rankGap: number;
  nodeGap: number;
  padding: number;
};

export type LayoutNodeOut = {
  id: string;
  x: number;
  y: number;
  rank: number;
  order: number;
};

export type LayoutEdgeOut = {
  from: string;
  to: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  isBackEdge: boolean;
};

export type LayoutResult = {
  nodes: LayoutNodeOut[];
  edges: LayoutEdgeOut[];
  ranks: number;
  width: number;
  height: number;
};

/**
 * Layered DAG layout. In vertical mode, siblings share the same rank (y)
 * and sit side by side — what RankedDiagram expects.
 */
export function computeDAGLayout(options: LayoutOptions): LayoutResult {
  const {
    nodes,
    edges,
    direction = "vertical",
    nodeWidth,
    nodeHeight,
    rankGap,
    nodeGap,
    padding,
  } = options;

  const ids = nodes.map((n) => n.id);
  const idSet = new Set(ids);
  const children = new Map<string, string[]>();
  const parents = new Map<string, string[]>();
  for (const id of ids) {
    children.set(id, []);
    parents.set(id, []);
  }
  for (const e of edges) {
    if (!idSet.has(e.from) || !idSet.has(e.to)) continue;
    children.get(e.from)!.push(e.to);
    parents.get(e.to)!.push(e.from);
  }

  const rank = new Map<string, number>();
  const roots = ids.filter((id) => parents.get(id)!.length === 0);
  const start = roots.length > 0 ? roots : ids.slice(0, 1);

  for (const id of ids) rank.set(id, 0);
  const visiting = new Set<string>();
  const visited = new Set<string>();

  function dfs(id: string, depth: number) {
    if (visiting.has(id)) return;
    visiting.add(id);
    rank.set(id, Math.max(rank.get(id) ?? 0, depth));
    for (const child of children.get(id) ?? []) {
      dfs(child, depth + 1);
    }
    visiting.delete(id);
    visited.add(id);
  }

  for (const r of start) dfs(r, 0);
  for (const id of ids) {
    if (!visited.has(id)) dfs(id, 0);
  }

  // Tighten: each node's rank is 1 + max parent rank when parents exist
  let changed = true;
  let guard = 0;
  while (changed && guard < ids.length * 4) {
    changed = false;
    guard += 1;
    for (const id of ids) {
      const ps = parents.get(id) ?? [];
      if (ps.length === 0) continue;
      const next = Math.max(...ps.map((p) => rank.get(p) ?? 0)) + 1;
      if (next > (rank.get(id) ?? 0)) {
        rank.set(id, next);
        changed = true;
      }
    }
  }

  const maxRank = Math.max(0, ...ids.map((id) => rank.get(id) ?? 0));
  const byRank: string[][] = Array.from({ length: maxRank + 1 }, () => []);
  for (const id of ids) {
    byRank[rank.get(id) ?? 0].push(id);
  }

  // Order within rank: prefer parent-barycenter order
  for (let r = 1; r <= maxRank; r++) {
    byRank[r].sort((a, b) => {
      const pa = parents.get(a) ?? [];
      const pb = parents.get(b) ?? [];
      const mean = (ps: string[]) => {
        if (ps.length === 0) return 0;
        const positions = ps.map((p) => {
          const pr = rank.get(p) ?? 0;
          return byRank[pr].indexOf(p);
        });
        return positions.reduce((s, n) => s + n, 0) / positions.length;
      };
      return mean(pa) - mean(pb) || a.localeCompare(b);
    });
  }
  byRank[0].sort((a, b) => a.localeCompare(b));

  const order = new Map<string, number>();
  for (const row of byRank) {
    row.forEach((id, i) => order.set(id, i));
  }

  const maxOrder = Math.max(0, ...byRank.map((row) => row.length - 1));
  const contentW =
    (maxOrder + 1) * nodeWidth + Math.max(0, maxOrder) * nodeGap;
  const contentH =
    (maxRank + 1) * nodeHeight + Math.max(0, maxRank) * rankGap;

  const vertical = direction !== "horizontal";
  const positioned: LayoutNodeOut[] = [];

  for (const id of ids) {
    const r = rank.get(id) ?? 0;
    const o = order.get(id) ?? 0;
    const row = byRank[r];
    const rowWidth =
      row.length * nodeWidth + Math.max(0, row.length - 1) * nodeGap;
    const rowOffset = (contentW - rowWidth) / 2;

    if (vertical) {
      positioned.push({
        id,
        x: padding + rowOffset + o * (nodeWidth + nodeGap),
        y: padding + r * (nodeHeight + rankGap),
        rank: r,
        order: o,
      });
    } else {
      positioned.push({
        id,
        x: padding + r * (nodeWidth + rankGap),
        y: padding + rowOffset + o * (nodeHeight + nodeGap),
        rank: r,
        order: o,
      });
    }
  }

  const byId = new Map(positioned.map((n) => [n.id, n]));
  const edgeOut: LayoutEdgeOut[] = edges
    .filter((e) => byId.has(e.from) && byId.has(e.to))
    .map((e) => {
      const s = byId.get(e.from)!;
      const t = byId.get(e.to)!;
      const isBackEdge = (rank.get(e.to) ?? 0) <= (rank.get(e.from) ?? 0);
      if (vertical) {
        return {
          from: e.from,
          to: e.to,
          sourceX: s.x + nodeWidth / 2,
          sourceY: s.y + nodeHeight,
          targetX: t.x + nodeWidth / 2,
          targetY: t.y,
          isBackEdge,
        };
      }
      return {
        from: e.from,
        to: e.to,
        sourceX: s.x + nodeWidth,
        sourceY: s.y + nodeHeight / 2,
        targetX: t.x,
        targetY: t.y + nodeHeight / 2,
        isBackEdge,
      };
    });

  return {
    nodes: positioned,
    edges: edgeOut,
    ranks: maxRank + 1,
    width: contentW + padding * 2,
    height: contentH + padding * 2,
  };
}
