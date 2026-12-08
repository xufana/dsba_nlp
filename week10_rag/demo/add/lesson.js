/* Схемы и измерения для блока RAG. */
(function () {
  const LD = JSON.parse(document.getElementById("add-data").textContent);
  const { svg, txt, box, line, MONO, tint, axes, dot } = IR_FIGURES;
  const V = QUIZ.values, f3 = x => x.toFixed(3);
  V.n_posts = LD.n_posts; V.n_golden = LD.n_golden; V.n_noanswer = LD.n_noanswer;
  V.g_min = f3(LD.top1_golden_min); V.n_max = f3(LD.top1_noanswer_max); V.gap = f3(LD.top1_golden_min - LD.top1_noanswer_max);

  QUIZ.figs.blame = host => {
    const W = 760, H = 214, s = svg(host, W, H);
    txt(s, 340, 22, "Ответ верный", { "text-anchor": "middle", "font-size": 12.5, "font-weight": 600 });
    txt(s, 610, 22, "Ответ неверный", { "text-anchor": "middle", "font-size": 12.5, "font-weight": 600 });
    txt(s, 14, 78, "Нужный фрагмент", { "font-size": 12.5, "font-weight": 600 }); txt(s, 14, 94, "есть в промпте", { "font-size": 12.5, "font-weight": 600 });
    txt(s, 14, 162, "Нет нужного фрагмента", { "font-size": 12.5, "font-weight": 600 });
    const cell = (x, y, c, a, b) => { box(s, x, y, 260, 76, { fill: tint(c, 16), stroke: `var(${c})` }); txt(s, x + 12, y + 30, a, { "font-size": 13, "font-weight": 600, fill: `var(${c})` }); txt(s, x + 12, y + 52, b, { "font-size": 12, fill: "var(--ink-2)" }); };
    cell(220, 40, "--good", "Ответ есть в контексте", "Поиск и генерация сработали");
    cell(484, 40, "--cls-1", "Ошибка генерации", "Промпт, модель, позиция, шум");
    cell(220, 126, "--cls-3", "Ответ без опоры на контекст", "Модель могла знать ответ");
    cell(484, 126, "--bad", "Нужно проверить поиск", "Если ответа в коллекции нет: отказ");
  };

  QUIZ.figs.strip = host => {
    const W = 640, H = 170, s = svg(host, W, H), g = LD.top1_golden, na = LD.top1_noanswer, all = g.concat(na);
    const lo = Math.floor(Math.min(...all) * 20) / 20, hi = Math.ceil(Math.max(...all) * 20) / 20;
    const ticks = []; for (let t = lo; t <= hi + 1e-9; t += 0.05) ticks.push(+t.toFixed(2));
    const { X } = axes(s, { x0: 150, x1: 620, y0: 20, y1: 130, xmin: lo, xmax: hi, ymin: 0, ymax: 1, xt: ticks, xfmt: v => v.toFixed(2), xl: "лучшее косинусное сходство по постам" });
    const row = (vals, y, c) => { const used = []; vals.slice().sort((a, b) => a - b).forEach(v => { let k = 0; while (used.some(u => Math.abs(u[0] - X(v)) < 9 && u[1] === k)) k++; used.push([X(v), k]);
      dot(s, X(v), y + 10 * (k % 3) - 10, 5, c, { opacity: 0.85 }); }); };
    txt(s, 10, 60, `с ответом (${g.length})`, { "font-size": 12, fill: "var(--good)" }); row(g, 52, "var(--good)");
    txt(s, 10, 110, `без ответа (${na.length})`, { "font-size": 12, fill: "var(--bad)" }); row(na, 102, "var(--bad)");
    [LD.top1_golden_min, LD.top1_noanswer_max].forEach(v => line(s, X(v), 24, X(v), 128, { stroke: "var(--ink-3)", "stroke-dasharray": "2 3" }));
    txt(s, X(LD.top1_golden_min) + 6, 22, `зазор ${V.gap}`, { ...MONO, "font-size": 11, fill: "var(--ink-2)" });
  };
})();
