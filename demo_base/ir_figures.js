/* Общие примитивы схем поиска и RAG. */
const IR_FIGURES = (() => {
  const NS = "http://www.w3.org/2000/svg";
  const PAINT = { fill: 1, stroke: 1 };
  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag); let style = "";
    for (const k in attrs) { const v = attrs[k]; if (PAINT[k] && typeof v === "string" && (v.startsWith("var(") || v.startsWith("color-mix("))) style += `${k}:${v};`; else n.setAttribute(k, v); }
    if (style) n.setAttribute("style", style);
    if (text != null) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  const svg = (host, w, h) => el("svg", { viewBox: `0 0 ${w} ${h}`, width: "100%", preserveAspectRatio: "xMidYMid meet", style: `max-width:${w}px` }, host);
  const txt = (p, x, y, s, a) => el("text", Object.assign({ x, y, "font-size": 12, fill: "var(--ink)" }, a || {}), p, s);
  const box = (p, x, y, w, h, a) => el("rect", Object.assign({ x, y, width: w, height: h, rx: 3, fill: "var(--panel-sunk)", stroke: "var(--rule-strong)", "stroke-width": 1 }, a || {}), p);
  const line = (p, x1, y1, x2, y2, a) => el("line", Object.assign({ x1, y1, x2, y2, stroke: "var(--rule-strong)", "stroke-width": 1 }, a || {}), p);
  const MONO = { "font-family": "var(--mono)" };
  const tint = (v, p) => `color-mix(in srgb, var(${v}) ${p}%, var(--panel))`;
  const SMALL = { "font-size": 11, fill: "var(--ink-3)" };
  /* Линейные оси и логарифмическая шкала по X. */
  function axes(s, o) {
    const lg = Math.log2;
    const X = v => o.x0 + (o.xlog ? (lg(v) - lg(o.xmin)) / (lg(o.xmax) - lg(o.xmin)) : (v - o.xmin) / (o.xmax - o.xmin)) * (o.x1 - o.x0);
    const Y = v => o.y1 - (v - o.ymin) / (o.ymax - o.ymin) * (o.y1 - o.y0);
    (o.yt || []).forEach(v => { line(s, o.x0, Y(v), o.x1, Y(v), { stroke: "var(--rule)", "stroke-dasharray": "2 3" });
      txt(s, o.x0 - 6, Y(v) + 4, (o.yfmt || String)(v), { "text-anchor": "end", ...MONO, ...SMALL }); });
    (o.xt || []).forEach(v => txt(s, X(v), o.y1 + 16, (o.xfmt || String)(v), { "text-anchor": "middle", ...MONO, ...SMALL }));
    line(s, o.x0, o.y1, o.x1, o.y1);
    if (o.xl) txt(s, (o.x0 + o.x1) / 2, o.y1 + 33, o.xl, { "text-anchor": "middle", "font-size": 11.5, fill: "var(--ink-3)" });
    if (o.yl) txt(s, o.x0 - 40, o.y0 - 8, o.yl, { "font-size": 11.5, fill: "var(--ink-3)" });
    return { X, Y };
  }
  const dot = (s, x, y, r, f, a) => el("circle", Object.assign({ cx: x, cy: y, r, fill: f }, a || {}), s);
  return { el, svg, txt, box, line, MONO, tint, SMALL, axes, dot };
})();
