import type MarkdownIt from "markdown-it";

interface FlowNode {
  id: string;
  label: string;
  subgraph?: string;
}

interface FlowEdge {
  from: string;
  to: string;
  label?: string;
  dashed: boolean;
}

interface FlowSubgraph {
  id: string;
  label: string;
  nodeIds: string[];
}

interface ParsedFlowchart {
  direction: "LR" | "TB";
  nodes: Map<string, FlowNode>;
  edges: FlowEdge[];
  subgraphs: Map<string, FlowSubgraph>;
  order: string[];
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stripQuotes(str: string): string {
  const t = str.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

function estimateTextWidth(text: string, fontSize = 13.5): number {
  let units = 0;
  for (const ch of text) {
    if (/[\u2E80-\u9FFF\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFFEF]/.test(ch)) {
      units += 1.05;
    } else if (/[A-ZMW]/.test(ch)) {
      units += 0.68;
    } else if (/[il1.,:;!| ]/.test(ch)) {
      units += 0.36;
    } else {
      units += 0.58;
    }
  }
  return Math.ceil(units * fontSize);
}

function parseNodeToken(raw: string): { id: string; label?: string } | null {
  const s = raw.trim();
  if (!s) return null;
  const m = s.match(/^([A-Za-z0-9_-]+)\s*(?:\[(.*)\]|\((.*)\)|\{(.*)\})?$/);
  if (!m) return null;
  const id = m[1];
  const rawLabel = m[2] ?? m[3] ?? m[4];
  return { id, label: rawLabel !== undefined ? stripQuotes(rawLabel) : undefined };
}

export function parseMermaidFlowchart(source: string): ParsedFlowchart | null {
  const lines = source
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("%%"));

  if (lines.length === 0) return null;
  const header = lines[0].match(/^(?:flowchart|graph)\s+(LR|RL|TB|TD|BT)\b/i);
  if (!header) return null;

  const rawDir = header[1].toUpperCase();
  const direction: "LR" | "TB" = rawDir === "LR" || rawDir === "RL" ? "LR" : "TB";

  const nodes = new Map<string, FlowNode>();
  const edges: FlowEdge[] = [];
  const subgraphs = new Map<string, FlowSubgraph>();
  const order: string[] = [];
  let activeSubgraph: FlowSubgraph | null = null;

  function ensureNode(id: string, label?: string) {
    const existing = nodes.get(id);
    if (existing) {
      if (label && existing.label === id) existing.label = label;
      if (activeSubgraph && !existing.subgraph) {
        existing.subgraph = activeSubgraph.id;
        if (!activeSubgraph.nodeIds.includes(id)) activeSubgraph.nodeIds.push(id);
      }
      return;
    }
    const node: FlowNode = {
      id,
      label: label ?? id,
      subgraph: activeSubgraph?.id
    };
    nodes.set(id, node);
    order.push(id);
    if (activeSubgraph && !activeSubgraph.nodeIds.includes(id)) {
      activeSubgraph.nodeIds.push(id);
    }
  }

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];

    const subMatch = line.match(/^subgraph\s+([A-Za-z0-9_-]+)(?:\s*\[(.*)\])?$/);
    if (subMatch) {
      const id = subMatch[1];
      const label = subMatch[2] ? stripQuotes(subMatch[2]) : id;
      activeSubgraph = { id, label, nodeIds: [] };
      subgraphs.set(id, activeSubgraph);
      continue;
    }

    if (line === "end") {
      activeSubgraph = null;
      continue;
    }

    // Parse chained edges: A -->|lbl| B -.-> C
    const arrowRe = /(-\.->|-->)(?:\|([^|]*)\|)?/g;
    if (arrowRe.test(line)) {
      arrowRe.lastIndex = 0;
      const parts: { nodeRaw: string; arrow?: { dashed: boolean; label?: string } }[] = [];
      let lastIdx = 0;
      let m: RegExpExecArray | null;
      while ((m = arrowRe.exec(line)) !== null) {
        parts.push({
          nodeRaw: line.slice(lastIdx, m.index).trim(),
          arrow: {
            dashed: m[1] === "-.->",
            label: m[2] !== undefined ? stripQuotes(m[2]) : undefined
          }
        });
        lastIdx = arrowRe.lastIndex;
      }
      parts.push({ nodeRaw: line.slice(lastIdx).trim() });

      for (let p = 0; p < parts.length - 1; p++) {
        const fromParsed = parseNodeToken(parts[p].nodeRaw);
        const toParsed = parseNodeToken(parts[p + 1].nodeRaw);
        if (!fromParsed || !toParsed) continue;
        if (!subgraphs.has(fromParsed.id)) ensureNode(fromParsed.id, fromParsed.label);
        if (!subgraphs.has(toParsed.id)) ensureNode(toParsed.id, toParsed.label);
        edges.push({
          from: fromParsed.id,
          to: toParsed.id,
          label: parts[p].arrow?.label,
          dashed: Boolean(parts[p].arrow?.dashed)
        });
      }
      continue;
    }

    const single = parseNodeToken(line);
    if (single) {
      ensureNode(single.id, single.label);
    }
  }

  return { direction, nodes, edges, subgraphs, order };
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function renderMermaidFlowchartSvg(source: string): string | null {
  const parsed = parseMermaidFlowchart(source);
  if (!parsed || parsed.nodes.size === 0) return null;

  const { direction, nodes, edges, subgraphs, order } = parsed;
  const NODE_H = 42;
  const PAD_X = 24;
  const PAD_Y = 24;
  const LAYER_GAP_LR = 58;
  const ROW_GAP_LR = 24;
  const LAYER_GAP_TB = 44;
  const COL_GAP_TB = 28;
  const SUB_PAD_X = 20;
  const SUB_PAD_TOP = 32;
  const SUB_PAD_BOTTOM = 16;

  const nodeWidths = new Map<string, number>();
  for (const [id, node] of nodes) {
    nodeWidths.set(id, Math.max(72, estimateTextWidth(node.label) + 28));
  }

  const boxes = new Map<string, Box>();
  const subBoxes = new Map<string, Box>();
  let totalW = 0;
  let totalH = 0;

  if (subgraphs.size > 0 && direction === "TB") {
    // Vertical stack of subgraphs (e.g. RNN vs LSTM comparison)
    let curY = PAD_Y;
    let maxSubW = 0;
    const subLayouts: { id: string; sub: FlowSubgraph; w: number; h: number; nodeBoxes: [string, Box][] }[] = [];

    for (const [subId, sub] of subgraphs) {
      const innerWidths = sub.nodeIds.map((nid) => nodeWidths.get(nid) ?? 96);
      const titleW = estimateTextWidth(sub.label, 12) + 32;
      const contentW = Math.max(titleW, ...innerWidths, 180);
      const subW = contentW + SUB_PAD_X * 2;
      const nodeBoxes: [string, Box][] = [];
      let ny = SUB_PAD_TOP;
      for (const nid of sub.nodeIds) {
        const nw = nodeWidths.get(nid) ?? 96;
        nodeBoxes.push([nid, { x: (subW - nw) / 2, y: ny, w: nw, h: NODE_H }]);
        ny += NODE_H + 14;
      }
      const subH = ny - 14 + SUB_PAD_BOTTOM;
      maxSubW = Math.max(maxSubW, subW);
      subLayouts.push({ id: subId, sub, w: subW, h: subH, nodeBoxes });
    }

    // Check extra gap if edge between subgraphs has a label
    const hasSubEdgeLabel = edges.some((e) => subgraphs.has(e.from) && e.label);
    const subGap = hasSubEdgeLabel ? 56 : 42;

    for (const sl of subLayouts) {
      const offsetX = PAD_X + (maxSubW - sl.w) / 2;
      subBoxes.set(sl.id, { x: offsetX, y: curY, w: sl.w, h: sl.h });
      for (const [nid, nb] of sl.nodeBoxes) {
        boxes.set(nid, { x: offsetX + nb.x, y: curY + nb.y, w: nb.w, h: nb.h });
      }
      curY += sl.h + subGap;
    }

    totalW = maxSubW + PAD_X * 2;
    totalH = curY - subGap + PAD_Y;
  } else {
    // Assign topological layers via longest path from roots
    const layer = new Map<string, number>();
    for (const id of order) layer.set(id, 0);

    for (let iter = 0; iter < order.length; iter++) {
      let changed = false;
      for (const e of edges) {
        if (!nodes.has(e.from) || !nodes.has(e.to)) continue;
        const nextLayer = (layer.get(e.from) ?? 0) + 1;
        if (nextLayer > (layer.get(e.to) ?? 0)) {
          layer.set(e.to, nextLayer);
          changed = true;
        }
      }
      if (!changed) break;
    }

    const byLayer = new Map<number, string[]>();
    for (const id of order) {
      const l = layer.get(id) ?? 0;
      const list = byLayer.get(l) ?? [];
      list.push(id);
      byLayer.set(l, list);
    }

    const sortedLayers = [...byLayer.keys()].sort((a, b) => a - b);

    if (direction === "LR") {
      // Compute dynamic gap between adjacent layers based on edge labels
      const layerGapAfter = new Map<number, number>();
      for (const e of edges) {
        const lf = layer.get(e.from);
        const lt = layer.get(e.to);
        if (lf === undefined || lt === undefined || lt !== lf + 1) continue;
        const needed = e.label ? Math.max(LAYER_GAP_LR, estimateTextWidth(e.label, 11.5) + 40) : LAYER_GAP_LR;
        layerGapAfter.set(lf, Math.max(layerGapAfter.get(lf) ?? LAYER_GAP_LR, needed));
      }

      const layerMaxW = new Map<number, number>();
      let maxColH = 0;
      for (const l of sortedLayers) {
        const ids = byLayer.get(l)!;
        const mw = Math.max(...ids.map((id) => nodeWidths.get(id) ?? 72));
        layerMaxW.set(l, mw);
        const colH = ids.length * NODE_H + (ids.length - 1) * ROW_GAP_LR;
        maxColH = Math.max(maxColH, colH);
      }

      // Check if any edge jumps across layers (needs extra vertical curve headroom below)
      const hasSkipEdge = edges.some((e) => {
        const lf = layer.get(e.from);
        const lt = layer.get(e.to);
        return lf !== undefined && lt !== undefined && lt - lf > 1;
      });
      const extraBottom = hasSkipEdge ? 38 : 0;

      let curX = PAD_X;
      for (const l of sortedLayers) {
        const ids = byLayer.get(l)!;
        const mw = layerMaxW.get(l)!;
        const colH = ids.length * NODE_H + (ids.length - 1) * ROW_GAP_LR;
        let curY = PAD_Y + (maxColH - colH) / 2;
        for (const id of ids) {
          const nw = nodeWidths.get(id) ?? 72;
          boxes.set(id, { x: curX + (mw - nw) / 2, y: curY, w: nw, h: NODE_H });
          curY += NODE_H + ROW_GAP_LR;
        }
        curX += mw + (layerGapAfter.get(l) ?? LAYER_GAP_LR);
      }

      totalW = curX - (layerGapAfter.get(sortedLayers[sortedLayers.length - 1]) ?? LAYER_GAP_LR) + PAD_X;
      totalH = maxColH + PAD_Y * 2 + extraBottom;
    } else {
      // TB layout
      let maxRowW = 0;
      for (const l of sortedLayers) {
        const ids = byLayer.get(l)!;
        const rowW =
          ids.reduce((acc, id) => acc + (nodeWidths.get(id) ?? 72), 0) +
          (ids.length - 1) * COL_GAP_TB;
        maxRowW = Math.max(maxRowW, rowW);
      }

      let curY = PAD_Y;
      for (const l of sortedLayers) {
        const ids = byLayer.get(l)!;
        const rowW =
          ids.reduce((acc, id) => acc + (nodeWidths.get(id) ?? 72), 0) +
          (ids.length - 1) * COL_GAP_TB;
        let curX = PAD_X + (maxRowW - rowW) / 2;
        for (const id of ids) {
          const nw = nodeWidths.get(id) ?? 72;
          boxes.set(id, { x: curX, y: curY, w: nw, h: NODE_H });
          curX += nw + COL_GAP_TB;
        }
        curY += NODE_H + LAYER_GAP_TB;
      }

      totalW = maxRowW + PAD_X * 2;
      totalH = curY - LAYER_GAP_TB + PAD_Y;
    }
  }

  const markerId = `mmd-arrow-${Math.abs(hashString(source)).toString(36)}`;
  const svgParts: string[] = [];

  svgParts.push(
    `<svg class="mermaid-svg" viewBox="0 0 ${Math.ceil(totalW)} ${Math.ceil(totalH)}" width="${Math.ceil(totalW)}" height="${Math.ceil(totalH)}" role="img" aria-label="Flowchart diagram" xmlns="http://www.w3.org/2000/svg">`,
    `<defs>`,
    `<marker id="${markerId}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">`,
    `<path d="M 1 1.5 L 8.5 5 L 1 8.5 z" class="mermaid-svg__arrow-head" />`,
    `</marker>`,
    `</defs>`
  );

  // 1. Subgraphs
  for (const [subId, sub] of subgraphs) {
    const b = subBoxes.get(subId);
    if (!b) continue;
    svgParts.push(
      `<g class="mermaid-svg__subgraph">`,
      `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="8" class="mermaid-svg__sub-box" />`,
      `<text x="${b.x + 14}" y="${b.y + 20}" class="mermaid-svg__sub-title">${escapeXml(sub.label)}</text>`,
      `</g>`
    );
  }

  // 2. Edges
  for (const e of edges) {
    const fromBox = boxes.get(e.from) ?? subBoxes.get(e.from);
    const toBox = boxes.get(e.to) ?? subBoxes.get(e.to);
    if (!fromBox || !toBox) continue;

    let pathD = "";
    let labelX = 0;
    let labelY = 0;

    if (direction === "LR") {
      const sameRow = Math.abs(fromBox.y - toBox.y) < 4;
      const horizontalDist = toBox.x - (fromBox.x + fromBox.w);
      const isSkip = sameRow && horizontalDist > 90;

      if (isSkip) {
        // Draw smooth lower arc to avoid crossing intermediate nodes
        const x1 = fromBox.x + fromBox.w * 0.55;
        const y1 = fromBox.y + fromBox.h;
        const x2 = toBox.x + toBox.w * 0.45;
        const y2 = toBox.y + toBox.h;
        const dropY = Math.max(y1, y2) + 34;
        pathD = `M ${x1} ${y1} C ${x1} ${dropY}, ${x2} ${dropY}, ${x2} ${y2 + 3}`;
        labelX = (x1 + x2) / 2;
        labelY = dropY - 2;
      } else {
        const x1 = fromBox.x + fromBox.w;
        const y1 = fromBox.y + fromBox.h / 2;
        const x2 = toBox.x - 2;
        const y2 = toBox.y + toBox.h / 2;
        if (Math.abs(y1 - y2) < 2) {
          pathD = `M ${x1} ${y1} L ${x2} ${y2}`;
        } else {
          const midX = (x1 + x2) / 2;
          pathD = `M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`;
        }
        labelX = (x1 + x2) / 2;
        labelY = (y1 + y2) / 2 - 9;
      }
    } else {
      const x1 = fromBox.x + fromBox.w / 2;
      const y1 = fromBox.y + fromBox.h;
      const x2 = toBox.x + toBox.w / 2;
      const y2 = toBox.y - 2;
      if (Math.abs(x1 - x2) < 2) {
        pathD = `M ${x1} ${y1} L ${x2} ${y2}`;
      } else {
        const midY = (y1 + y2) / 2;
        pathD = `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`;
      }
      labelX = (x1 + x2) / 2;
      labelY = (y1 + y2) / 2;
    }

    const cls = e.dashed ? "mermaid-svg__edge mermaid-svg__edge--dashed" : "mermaid-svg__edge";
    svgParts.push(
      `<path d="${pathD}" class="${cls}" marker-end="url(#${markerId})" />`
    );

    if (e.label) {
      const lw = estimateTextWidth(e.label, 11.5) + 14;
      const lh = 20;
      svgParts.push(
        `<rect x="${labelX - lw / 2}" y="${labelY - lh / 2}" width="${lw}" height="${lh}" rx="10" class="mermaid-svg__edge-pill" />`,
        `<text x="${labelX}" y="${labelY + 4}" text-anchor="middle" class="mermaid-svg__edge-label">${escapeXml(e.label)}</text>`
      );
    }
  }

  // 3. Nodes
  for (const id of order) {
    const node = nodes.get(id);
    const b = boxes.get(id);
    if (!node || !b) continue;
    const isAccent = /[✓]/.test(node.label);
    const isWarn = /[✗]/.test(node.label);
    const nodeCls = isAccent
      ? "mermaid-svg__node mermaid-svg__node--ok"
      : isWarn
        ? "mermaid-svg__node mermaid-svg__node--warn"
        : "mermaid-svg__node";
    svgParts.push(
      `<g class="${nodeCls}">`,
      `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="7" class="mermaid-svg__node-box" />`,
      `<text x="${b.x + b.w / 2}" y="${b.y + b.h / 2 + 5}" text-anchor="middle" class="mermaid-svg__node-text">${escapeXml(node.label)}</text>`,
      `</g>`
    );
  }

  svgParts.push(`</svg>`);
  return `<figure class="mermaid-svg-figure" v-pre>${svgParts.join("")}</figure>\n`;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h;
}

export function mermaidSvgMarkdownPlugin(md: MarkdownIt) {
  const defaultFence = md.renderer.rules.fence;
  md.renderer.rules.fence = (tokens, idx, options, env, self) => {
    const token = tokens[idx];
    const lang = token.info.trim().split(/\s+/)[0]?.toLowerCase();
    if (lang === "mermaid") {
      const rendered = renderMermaidFlowchartSvg(token.content);
      if (rendered) return rendered;
    }
    return defaultFence
      ? defaultFence(tokens, idx, options, env, self)
      : self.renderToken(tokens, idx, options);
  };
}
