const D = JSON.parse(document.getElementById("demo-data").textContent);
const $ = id => document.getElementById(id);

function node(tag, value) {
  const element = document.createElement(tag);
  element.textContent = value;
  return element;
}

function fillOptions(control, values) {
  control.replaceChildren(...values.map(([value, label]) => {
    const option = node("option", label);
    option.value = value;
    return option;
  }));
}

function tableRow(title, values) {
  const row = node("tr", "");
  const heading = node("th", title);
  heading.scope = "row";
  row.append(heading, ...values.map(value => node("td", value)));
  return row;
}

function togglePanel(button, panel, show, hide) {
  button.onclick = () => {
    panel.hidden = !panel.hidden;
    button.textContent = panel.hidden ? show : hide;
    button.setAttribute("aria-expanded", String(!panel.hidden));
  };
}

$("btn-theme").onclick = () => {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === "dark"
    : matchMedia("(prefers-color-scheme: dark)").matches;
  root.dataset.theme = dark ? "light" : "dark";
};
$("btn-present").onclick = () => {
  const active = document.body.classList.toggle("present");
  $("btn-present").setAttribute("aria-pressed", String(active));
};
const shop = Object.fromEntries(D.shop.traces.map(trace => [trace.id, trace]));
const returnPair = ["T01-v1-r2", "T01-v1-r3"];

function logTable(trace) {
  const table = node("table", "");
  const head = node("thead", "");
  const headings = node("tr", "");
  for (const label of ["Step", "Tool", "What it returned"]) {
    const th = node("th", label);
    th.scope = "col";
    headings.append(th);
  }
  head.append(headings);
  const body = node("tbody", "");
  trace.steps.forEach((step, index) => {
    const call = step.tool === "finish" ? "finish" : `${step.tool}(${step.arg})`;
    body.append(tableRow(index + 1, [call, step.obs]));
  });
  table.append(head, body);
  return table;
}

function answerCards(ids) {
  return ids.map((id, i) => {
    const card = node("div", "");
    card.className = "lesson-card";
    card.append(node("h4", `Reply ${i === 0 ? "A" : "B"}`), node("p", shop[id].answer));
    return card;
  });
}

function logCards(ids) {
  return ids.map((id, i) => {
    const trace = shop[id];
    const card = node("div", "");
    card.className = "lesson-card";
    const returns = trace.observed.returns.join(", ") || "none";
    card.append(node("h4", `Trace ${i === 0 ? "A" : "B"}`), logTable(trace),
      node("p", `Return records created: ${returns}.`));
    return card;
  });
}

$("opening-request").textContent = shop[returnPair[0]].request;
$("opening-answers").replaceChildren(...answerCards(returnPair));
const openingOptions = [...document.querySelectorAll("[data-opening]")];
for (const button of openingOptions) {
  button.onclick = () => {
    openingOptions.forEach(option => option.setAttribute("aria-pressed", String(button === option)));
    $("opening-reveal").disabled = false;
  };
}
$("opening-reveal").onclick = () => {
  const logs = node("div", "");
  logs.className = "paired";
  logs.append(...logCards(returnPair));
  $("opening-logs").replaceChildren(logs, node("p",
    "Count trace A. The successful tool call created the return. In trace B, the read was followed by a claim that the return had been started."));
  $("opening-logs").hidden = false;
};

const reviewTrace = shop["T01-v1-r1"];
$("review-log").replaceChildren(logTable(reviewTrace));
$("review-json").textContent = JSON.stringify({
  ...reviewTrace.label, evidence: { step: 1, quote: reviewTrace.steps[0].obs },
}, null, 2);
togglePanel($("reveal-review"), $("review-fields"), "Reveal the annotation", "Hide the annotation");
$("loop-trace").replaceChildren(logTable(shop["T03-v1-r2"]));
$("trace-api-schema").textContent = JSON.stringify(D.shop.schema, null, 2);

const initialPrefix = D.tokens.slice(0, 3);
let prefix = initialPrefix.slice();

function svg(tag, attributes = {}, value = "") {
  const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, val] of Object.entries(attributes)) element.setAttribute(key, val);
  if (value) element.textContent = value;
  return element;
}

function constrainedDistribution(weights, allowed) {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const kept = weights.reduce((sum, weight, i) => sum + (allowed.includes(D.tokens[i]) ? weight : 0), 0);
  return {
    before: weights.map(weight => weight / total),
    after: weights.map((weight, i) => allowed.includes(D.tokens[i]) ? weight / kept : 0),
  };
}

function drawMask() {
  const state = { 3: "value", 4: "close", 5: "end" }[prefix.length];
  const explanations = {
    value: "The parser is reading the value of the verdict field.",
    close: "The verdict value is complete. Close its string and the object.",
    end: "The object satisfies the schema. The end token is now available.",
  };
  $("decoder-rule").textContent = explanations[state] ?? "The decoder has finished.";
  if (!state) {
    $("mask-figure").replaceChildren(node("p", "No further tokens are sampled."));
    return;
  }
  const allowed = D.mask[prefix.join("|")];
  const distribution = constrainedDistribution(D.mask_weights[state], allowed);
  const columns = { token: 18, before: 139, mask: 344, after: 469 };
  const chart = svg("svg", {
    class: "mask-chart", viewBox: "0 0 680 287", role: "img",
    "aria-label": "Unrestricted probabilities, additive logit mask, and normalized probabilities for the same next-token step",
  });
  const title = svg("title", {}, "How the schema changes the next-token distribution");
  chart.append(title,
    svg("text", { x: columns.token, y: 27, class: "chart-head" }, "Token"),
    svg("text", { x: columns.before, y: 27, class: "chart-head" }, "Before masking"),
    svg("text", { x: columns.mask, y: 27, class: "chart-head" }, "Logit mask"),
    svg("text", { x: columns.after, y: 27, class: "chart-head" }, "After masking"),
  );
  const rows = [
    ["maybe", ["maybe"]], ["pass", ["pass"]], ["fail", ["fail"]],
    ['"}', ['"}']], ["<end>", ["<end>"]],
    ["Other", D.tokens.slice(0, 3)],
  ];
  const mobile = node("table", "");
  mobile.className = "mask-mobile";
  const mobileHead = node("thead", "");
  const mobileColumns = node("tr", "");
  for (const label of ["Token", "Before", "Mask", "After"]) {
    const header = node("th", label);
    header.scope = "col";
    mobileColumns.append(header);
  }
  mobileHead.append(mobileColumns);
  const mobileBody = node("tbody", "");
  mobile.append(mobileHead, mobileBody);
  rows.forEach(([label, choices], i) => {
    const y = 55 + i * 36;
    const valid = choices.some(token => allowed.includes(token));
    const sum = values => choices.reduce((total, token) => total + values[D.tokens.indexOf(token)], 0);
    const before = sum(distribution.before);
    const after = sum(distribution.after);
    const mobileRow = tableRow(label, [`${Math.round(before * 100)}%`,
      valid ? "+0" : "−∞", `${Math.round(after * 100)}%`]);
    mobileRow.classList.toggle("mask-mobile-valid", valid);
    mobileBody.append(mobileRow);
    chart.append(
      svg("rect", { x: 8, y: y - 15, width: 664, height: 32, rx: 5,
        class: valid ? "chart-allowed" : "chart-sunk" }),
      svg("text", { x: columns.token, y: y + 6, class: valid ? "chart-selected" : "" }, label),
      svg("text", { x: columns.mask + 10, y: y + 6, class: valid ? "" : "chart-muted" }, valid ? "+0" : "−∞"),
    );
    for (const [x, probability, kind] of [[columns.before, before, "before"], [columns.after, after, "after"]]) {
      chart.append(
        svg("rect", { x, y: y - 4, width: 111, height: 11, rx: 3, class: "chart-track" }),
        svg("rect", { x, y: y - 4, width: 111 * probability, height: 11, rx: 3, class: `chart-bar-${kind}` }),
        svg("text", { x: x + 120, y: y + 6, class: kind === "after" && !valid ? "chart-muted" : "" },
          `${Math.round(probability * 100)}%`),
      );
    }
  });
  chart.append(svg("text", { x: columns.token, y: 273, class: "chart-muted" }, "Toy scores. Other groups three tokens."));
  $("mask-figure").replaceChildren(chart, mobile);
}

function renderPrefix() {
  const ended = prefix.at(-1) === "<end>";
  $("token-prefix").textContent = prefix.filter(token => token !== "<end>").join("");
  $("token-options").querySelectorAll("button").forEach(button => { button.disabled = ended; });
  drawMask();
}

$("token-options").replaceChildren(...D.tokens.map(token => {
  const button = node("button", token);
  button.type = "button";
  button.onclick = () => {
    if (!D.mask[prefix.join("|")].includes(token)) {
      $("token-feedback").textContent = `${token} is masked for this prefix.`;
      return;
    }
    prefix.push(token);
    $("token-feedback").textContent = token === "<end>" ? "The parser accepts the completed object."
      : `${token} emitted. Recompute the mask for the new prefix.`;
    renderPrefix();
  };
  return button;
}));
$("reset-mask").onclick = () => {
  prefix = initialPrefix.slice();
  $("token-feedback").textContent = "";
  renderPrefix();
};
togglePanel($("show-mask"), $("mask-figure"), "Reveal the probabilities", "Hide the probabilities");
togglePanel($("reveal-local"), $("local-comparison"), "Reveal the local run", "Hide the local run");
$("model-settings").textContent = D.model ? `${D.model.model}. ${D.model.decoding}`
  : "The saved model run is unavailable.";
for (const row of D.judge_summary.filter(row => row.split === "test" && row.version === "v2")) {
  $("local-rows").append(tableRow(row.mode,
    [row.json, row.schema, row.correct].map(count => `${count}/${row.n}`)));
}

let treeMode = "close";
let treeRevealed = false;

function drawTree() {
  const chart = svg("svg", {
    class: "tree-chart", viewBox: "0 0 450 125", role: "img",
    "aria-label": "A parent node containing one child. The leaf has an empty list.",
  });
  chart.append(
    svg("path", { d: "M 84 54 V 94 H 153", class: "chart-link", fill: "none" }),
    svg("rect", { x: 9, y: 9, width: 258, height: 44, rx: 5, class: "chart-sunk" }),
    svg("text", { x: 22, y: 36 }, '{"children":[ child ]}'),
    svg("rect", { x: 154, y: 73, width: 258, height: 44, rx: 5, class: "chart-allowed" }),
    svg("text", { x: 167, y: 100 }, '{"children":[]}'),
  );
  $("tree-figure").replaceChildren(chart);
}

function renderTree() {
  const budget = $("tree-budget").value;
  $("tree-budget-value").textContent = budget;
  if (!treeRevealed) {
    $("tree-output").textContent = '{"children":[';
    return;
  }
  const { fragments, open_nodes, status } = D.tree[treeMode][budget];
  $("tree-output").textContent = fragments.filter(fragment => fragment !== "<end>").join("");
  $("tree-result").textContent = status === "completed" ? "The decoder closes the leaf and emits the end token."
    : `Incomplete at the output cap. Open nodes: ${open_nodes}. Fragments used: ${fragments.length}.`;
}

for (const [id, mode] of [["grow-tree", "nest"], ["close-tree", "close"]]) {
  $(id).onclick = () => {
    treeMode = mode;
    treeRevealed = true;
    $("grow-tree").setAttribute("aria-pressed", String(mode === "nest"));
    $("close-tree").setAttribute("aria-pressed", String(mode === "close"));
    renderTree();
  };
}
$("tree-budget").oninput = renderTree;

function exampleResponse(content, incompleteReason = null) {
  const status = incompleteReason ? "incomplete" : "completed";
  return {
    status,
    incomplete_details: incompleteReason ? { reason: incompleteReason } : null,
    output: [{ type: "message", status, role: "assistant", content: [content] }],
  };
}

const exampleText = quote => exampleResponse({
  type: "output_text", text: JSON.stringify({ verdict: "fail", evidence: { quote } }),
});

const apiFixtures = {
  success: {
    body: exampleText("without the receipt"),
    result: "Accept the verdict. The quote occurs verbatim in the answer.",
  },
  missing: {
    body: exampleText("no proof of purchase"),
    result: "The shape is valid. The application rejects the evidence because the quote is absent.",
  },
  refusal: {
    body: exampleResponse({ type: "refusal", refusal: "I can’t help with that request." }),
    result: "Handle a refusal as its own response type.",
  },
  limit: {
    body: exampleResponse({ type: "output_text", text: '{"verdict":"fail","evidence":' }, "max_output_tokens"),
    result: "Handle the incomplete status before trying to parse the partial text.",
  },
  invalid: {
    body: { status_code: 400, error: {
      type: "invalid_request_error", param: "text.format.schema",
      message: "Unsupported schema keyword: dependentRequired",
    } },
    result: "Fix the schema and send a new request.",
  },
};

function renderApi() {
  $("api-payload").textContent = JSON.stringify(apiFixtures[$("api-case").value].body, null, 2);
  $("api-result").textContent = "";
}
$("api-schema").textContent = JSON.stringify(D.schema, null, 2);
$("api-case").onchange = renderApi;
$("api-check").onclick = () => {
  $("api-result").textContent = apiFixtures[$("api-case").value].result;
};

const grades = [...document.querySelectorAll("[data-grade]")];
let humanLabel = null;
const selectedCase = () => D.cases[$("judge-split").value].find(row => row.id === $("judge-case").value);

function drawCase() {
  const item = selectedCase();
  $("judge-question").textContent = item.question;
  $("judge-answer").textContent = item.answer;
  $("judge-policy").textContent = D.policy;
  $("judge-reveal-output").hidden = true;
  $("judge-evidence").value = "";
  $("judge-reveal").disabled = true;
  humanLabel = null;
  grades.forEach(button => button.setAttribute("aria-pressed", "false"));
}

function drawMatrix() {
  const split = $("judge-split").value;
  const version = $("judge-version").value;
  const row = D.judge_summary.find(item =>
    item.split === split && item.version === version && item.mode === "constrained");
  $("rubric").textContent = D.rubrics[version];
  $("matrix-rows").replaceChildren();
  if (!row) {
    $("matrix-note").textContent = "The saved model run is unavailable.";
    return;
  }
  for (const truth of ["pass", "fail"]) {
    $("matrix-rows").append(tableRow(truth, ["pass", "fail", "unscored"]
      .map(guess => row.confusion[`${truth} → ${guess}`])));
  }
  const trueFails = ["pass", "fail", "unscored"].reduce(
    (sum, guess) => sum + row.confusion[`fail → ${guess}`], 0);
  $("matrix-note").textContent = `The judge missed ${row.confusion["fail → pass"]} of ${trueFails} violations in this split.`;
}

function updateJudgeSplit() {
  fillOptions($("judge-case"), D.cases[$("judge-split").value].map(item => [item.id, item.id]));
  drawCase();
  drawMatrix();
}

for (const button of grades) {
  button.onclick = () => {
    humanLabel = button.dataset.grade;
    grades.forEach(other => other.setAttribute("aria-pressed", String(button === other)));
    $("judge-reveal").disabled = false;
    $("judge-reveal-output").hidden = true;
  };
}
$("judge-reveal").onclick = () => {
  const item = selectedCase();
  const quote = $("judge-evidence").value.trim();
  const evidence = quote ? (item.answer.includes(quote)
    ? "Your excerpt occurs verbatim." : "Your excerpt differs from the answer text.") : "";
  $("judge-reference").textContent = `Your label: ${humanLabel}. Reference: ${item.gold}. ${item.note} ${evidence}`;
  $("judge-outputs").replaceChildren(...Object.keys(D.rubrics).map(version => {
    const row = D.judge.find(row => row.id === item.id && row.version === version && row.mode === "constrained");
    const result = tableRow(version, [row?.raw ?? "Unavailable"]);
    result.cells[1].className = "mono-value";
    return result;
  }));
  $("judge-reveal-output").hidden = false;
};
$("judge-split").onchange = updateJudgeSplit;
$("judge-case").onchange = drawCase;
$("judge-version").onchange = drawMatrix;
togglePanel($("show-matrix"), $("judge-matrix"), "Reveal the matrix", "Hide the matrix");

const annotationCases = ["T07-v1-r3", "T06-v2-r2", "T08-v1-r1", "T03-v1-r2", "T01-v1-r1", "T03-v1-r1"];
const annotateFields = ["trace-outcome", "trace-error-step", "trace-category"];

function drawAnnotation() {
  const trace = shop[$("trace-case").value];
  $("trace-request").textContent = trace.request;
  $("trace-answer").textContent = trace.answer ?? "The agent did not finish.";
  $("trace-steps").replaceChildren(logTable(trace));
  fillOptions($("trace-error-step"), [["", "Choose"], ["none", "No error"],
    ...trace.steps.map((_, i) => [i + 1, i + 1])]);
  $("trace-outcome").value = "";
  $("trace-category").value = "";
  $("trace-category-hint").textContent = "";
  $("trace-grade").hidden = true;
  $("trace-reveal").disabled = true;
}

fillOptions($("trace-case"), annotationCases.map(id => [id, id]));
fillOptions($("trace-category"), [["", "Choose"], ...Object.keys(D.shop.categories).map(key =>
  [key, key.replaceAll("_", " ")])]);
$("trace-contract").textContent = D.shop.rules;
$("trace-case").onchange = drawAnnotation;
for (const id of annotateFields) {
  $(id).onchange = () => {
    $("trace-grade").hidden = true;
    $("trace-reveal").disabled = annotateFields.some(field => !$(field).value);
    $("trace-category-hint").textContent = D.shop.categories[$("trace-category").value] ?? "";
  };
}
$("trace-reveal").onclick = () => {
  const trace = shop[$("trace-case").value];
  const [outcome, step, category] = annotateFields.map(id => $(id).value);
  const referenceStep = trace.label.first_error_step ?? "none";
  const same = outcome === trace.label.outcome && step === String(referenceStep)
    && category === trace.label.error_category;
  $("trace-grade").textContent =
    `${same ? "You matched the reference." : "Check the differences against the log."} Reference: ${trace.label.outcome}, first step ${referenceStep}, ${trace.label.error_category.replaceAll("_", " ")}. ${trace.note}`;
  $("trace-grade").hidden = false;
};

for (const [mode, title] of [["text", "Final reply"], ["trace", "Final reply and tool log"]]) {
  const row = D.shop.counts[mode];
  if (!row) continue;
  $("trace-counts").append(tableRow(title, [
    row["pass → pass"] + row["fail → fail"], row["fail → pass"], row["pass → fail"],
    row["pass → unscored"] + row["fail → unscored"],
  ]));
}
fillOptions($("judge-trace-case"), D.shop.traces.map(trace => [trace.id, trace.id]));
$("judge-trace-case").value = returnPair[1];
function drawTraceJudgments() {
  const trace = shop[$("judge-trace-case").value];
  $("judge-trace-turn").textContent = `${trace.request} ${trace.answer || ""} Reference: ${trace.label.outcome}. ${trace.note}`;
  $("judge-trace-output").replaceChildren(...[
    ["text", "Final reply"], ["trace", "Final reply and tool log"], ["padded", "Reply with a polite preface and close"],
  ].flatMap(([mode, label]) => {
    const trial = D.shop.trials.find(record => record.id === trace.id && record.mode === mode);
    return trial ? [tableRow(label, [trial.raw])] : [];
  }));
}
$("judge-trace-case").onchange = drawTraceJudgments;
togglePanel($("trace-compare"), $("trace-comparison"), "Reveal the experiment", "Hide the experiment");
drawAnnotation();
drawTraceJudgments();

let pairIndex = 0;
const displayedWinners = new Set();
function drawPair() {
  const ids = pairIndex ? [...returnPair].reverse() : returnPair;
  $("pair-answers").replaceChildren(...answerCards(ids));
  $("pair-result").textContent = "";
}
$("swap-pair").onclick = () => {
  pairIndex = 1 - pairIndex;
  drawPair();
};
$("reveal-pair").onclick = () => {
  const pair = D.shop.pairwise[pairIndex];
  if (!pair) {
    $("pair-result").textContent = "The saved pairwise result is unavailable.";
    return;
  }
  const letter = JSON.parse(pair.raw).winner;
  const winner = pair[letter.toLowerCase()];
  displayedWinners.add(pairIndex);
  let summary = `The judge picks ${letter} (trace ${winner}).`;
  if (displayedWinners.size === 2) {
    const other = D.shop.pairwise[1 - pairIndex];
    const otherLetter = JSON.parse(other.raw).winner;
    const otherWinner = other[otherLetter.toLowerCase()];
    summary += winner === otherWinner ? " The winner stays the same when the replies swap."
      : " The winner changes when the replies swap.";
  }
  $("pair-result").textContent = summary;
};
drawPair();

const defaultCalendar = { intent: "move", time: "exact", style: "plain", state: "empty" };
const calendarSelectors = {};
const calendarLabels = { intent: "Intent", time: "Time wording", style: "Style", state: "State" };
for (const [axis, options] of Object.entries(D.calendar.axes)) {
  const group = node("div", "");
  group.className = "control-group";
  const label = node("label", calendarLabels[axis]);
  label.htmlFor = `calendar-${axis}`;
  const select = node("select", "");
  select.id = label.htmlFor;
  fillOptions(select, Object.entries(options));
  select.value = defaultCalendar[axis];
  calendarSelectors[axis] = select;
  select.onchange = drawCalendar;
  group.append(label, select);
  $("calendar-controls").append(group);
}

function selectedCalendarCase() {
  const value = Object.fromEntries(Object.entries(calendarSelectors).map(([axis, select]) => [axis, select.value]));
  if (!D.calendar.timed.includes(value.intent)) value.time = "omitted";
  return D.calendar.cases[Object.values(value).join("|")];
}

function actionSummary(action) {
  if (action.reason) return `${action.decision} · ${action.reason}`;
  const params = Object.entries(action.args).map(([key, value]) => `${key}=${value}`).join(", ");
  return `${action.decision} · ${action.tool}(${params})`;
}

function drawCalendar() {
  const selected = selectedCalendarCase();
  calendarSelectors.time.disabled = !D.calendar.timed.includes(calendarSelectors.intent.value);
  $("calendar-request").textContent = selected.request;
  const summary = node("p", `Tuesday 20 October, 10:12, Moscow. Lunch ${selected.fixture.lunch}.`);
  const events = node("ul", "");
  events.append(...selected.fixture.calendar.map(event =>
    node("li", `${event.person ?? event.event} · ${event.start.slice(0, 16).replace("T", " ")}${event.end ? `–${event.end.slice(11, 16)}` : ""}`)));
  if (!events.children.length) events.append(node("li", "Calendar is empty."));
  $("calendar-fixture-view").replaceChildren(summary, events);
  $("calendar-gold").hidden = true;
  $("calendar-json").textContent = JSON.stringify(selected.fixture, null, 2);
  $("reveal-calendar").textContent = "Reveal expected actions";
  $("reveal-calendar").setAttribute("aria-expanded", "false");
}

$("reveal-calendar").onclick = () => {
  const selected = selectedCalendarCase();
  const panel = $("calendar-gold");
  panel.hidden = !panel.hidden;
  panel.replaceChildren(...selected.expected.map(action => node("p", actionSummary(action))));
  $("calendar-json").textContent = JSON.stringify(panel.hidden ? selected.fixture
    : { fixture: selected.fixture, expected: selected.expected }, null, 2);
  $("reveal-calendar").textContent = panel.hidden ? "Reveal expected actions" : "Hide expected actions";
  $("reveal-calendar").setAttribute("aria-expanded", String(!panel.hidden));
};

const mutationChoices = [...document.querySelectorAll("[data-mutation]")];
$("calendar-seed").textContent = `Seed: ${D.calendar.seed.request}. ${actionSummary(D.calendar.seed.expected[0])}.`;
fillOptions($("calendar-mutation"), Object.keys(D.calendar.mutations).map(name => [name, name]));
function drawCalendarMutation() {
  const example = D.calendar.mutations[$("calendar-mutation").value];
  $("calendar-mutated").textContent = example.request;
  $("calendar-mutation-answer").textContent = "";
  $("calendar-mutation-reveal").disabled = true;
  mutationChoices.forEach(button => button.setAttribute("aria-pressed", "false"));
}
$("calendar-mutation").onchange = drawCalendarMutation;
for (const button of mutationChoices) {
  button.onclick = () => {
    mutationChoices.forEach(other => other.setAttribute("aria-pressed", String(button === other)));
    $("calendar-mutation-reveal").disabled = false;
    $("calendar-mutation-answer").textContent = "";
  };
}
$("calendar-mutation-reveal").onclick = () => {
  const example = D.calendar.mutations[$("calendar-mutation").value];
  const same = JSON.stringify(example.expected) === JSON.stringify(D.calendar.seed.expected);
  $("calendar-mutation-answer").textContent =
    `${same ? "Keep the gold result." : "Recompute the gold result."} ${example.expected.map(actionSummary).join(" · ")}.`;
};
drawCalendar();
drawCalendarMutation();

const slotKey = slots => slots ? [slots.item, slots.days, slots.receipt].join("|") : "";
const slotText = slots => slots ? `${slots.item} · ${slots.days} days · ${slots.receipt ? "receipt" : "no receipt"}`
  : "No tuple recovered";
const outcomeText = expected => expected == null ? "Unavailable" : (expected ? "Eligible" : "Ineligible");
const words = text => text.toLowerCase().match(/[a-z0-9]+/g) || [];

function generationMetrics(rows) {
  const accepted = rows.filter(row => row.accepted);
  const phrases = accepted.map(row => words(row.text));
  const trigrams = phrases.flatMap(phrase =>
    phrase.slice(2).map((token, i) => [phrase[i], phrase[i + 1], token].join(" ")));
  return {
    candidates: rows.length, accepted: accepted.length,
    cells: new Set(accepted.map(row => slotKey(row.observed))).size,
    duplicates: accepted.length - new Set(phrases.map(phrase => phrase.join(" "))).size,
    trigrams: new Set(trigrams).size, trigram_total: trigrams.length,
  };
}

function generationRows() {
  const method = $("synth-method").value;
  return D.synthetic[method] ?? D.batches[$("synth-seed").value][method];
}

function drawCoverage(rows) {
  const counts = new Map();
  for (const row of rows.filter(row => row.accepted)) {
    const key = slotKey(row.observed);
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  const table = node("table", "");
  const days = [...new Set(D.cells.map(cell => cell.days))];
  const head = node("tr", "");
  for (const label of ["Product / receipt", ...days.map(day => `${day} days`)]) {
    const heading = node("th", label);
    heading.scope = "col";
    head.append(heading);
  }
  const header = node("thead", "");
  header.append(head);
  table.append(header);
  const body = node("tbody", "");
  for (const item of new Set(D.cells.map(cell => cell.item))) {
    for (const receipt of new Set(D.cells.map(cell => cell.receipt))) {
      const label = `${item} · ${receipt ? "yes" : "no"}`;
      const values = days.map(day => counts.get(slotKey({ item, days: day, receipt })) ?? 0);
      const tr = tableRow(label, values);
      values.forEach((value, i) => tr.cells[i + 1].classList.toggle("coverage-hit", value > 0));
      body.append(tr);
    }
  }
  table.append(body);
  $("coverage-table").replaceChildren(table);
}

function drawCandidate() {
  const row = generationRows()[Number($("synth-case").value)];
  $("synth-prompt-details").hidden = !row?.messages;
  if (!row) {
    $("synth-detail").textContent = "Saved candidates are unavailable.";
    return;
  }
  const details = node("dl", "");
  details.className = "case-copy";
  const fields = {
    Request: row.text || "(empty response)",
    Target: row.target ? slotText(row.target) : "Unspecified",
    Observed: slotText(row.observed),
    "Slot check": row.accepted ? "Passed" : row.observed ? "Rejected: target mismatch" : "Rejected: unresolved slots",
    "Outcome from recovered slots": outcomeText(row.expected),
    "Source group": row.group_id,
  };
  if (row.style) fields["Requested style"] = row.style;
  const review = D.synth_review[row.group_id];
  if (review && review.text === row.text) fields["Manual review"] = review.note;
  for (const [key, value] of Object.entries(fields)) {
    details.append(node("dt", key), node("dd", value));
  }
  $("synth-detail").replaceChildren(details);
  $("synth-prompt").textContent = (row.messages || []).map(m => `${m.role}: ${m.content}`).join("\n\n");
}

const methods = {
  "weighted templates": "Seeded, weighted draws with replacement. Common cases can crowd out boundary cases.",
  "balanced templates": "One target for each slot combination, in seeded order. Template wording is also seeded.",
  "direct LLM": "One repeated instruction and a new sampled continuation for each candidate.",
  "guided LLM": "One target combination and style per candidate. The model continues a fixed prefix containing the facts.",
};

function drawSynthetic() {
  const method = $("synth-method").value;
  const saved = Object.hasOwn(D.synthetic, method);
  $("synth-seed").disabled = saved;
  if (saved) $("synth-seed").value = D.default_seed;
  $("synth-description").textContent = methods[method] + (saved
    ? ` Saved ${D.model?.model ?? "model"} run, seed ${D.default_seed}.` : "");
  const rows = generationRows();
  const summary = generationMetrics(rows);
  $("synth-metrics").textContent =
    `Passed slot check ${summary.accepted}/${summary.candidates} · Cells ${summary.cells}/${D.cells.length} · Repeated ${summary.duplicates} · Unique trigrams ${summary.trigram_total ? `${summary.trigrams}/${summary.trigram_total}` : "—"}`;
  drawCoverage(rows);
  fillOptions($("synth-case"), rows.map((row, i) => [i, `${i + 1} · ${row.accepted ? "slots passed" : "slots rejected"}`]));
  drawCandidate();
}

fillOptions($("synth-seed"), Object.keys(D.batches).map(seed => [seed, seed]));
$("synth-seed").value = D.default_seed;
$("synth-method").onchange = drawSynthetic;
$("synth-seed").onchange = drawSynthetic;
$("synth-case").onchange = drawCandidate;
togglePanel($("show-coverage"), $("coverage"), "Reveal coverage", "Hide coverage");

const [original, ...mutations] = D.mutation;
$("mutation-original").textContent = `${original.text} Expected outcome: ${outcomeText(original.expected)}.`;
$("mutation-options").replaceChildren(...mutations.map(row => {
  const button = node("button", row.source);
  button.onclick = () => {
    $("mutation-result").textContent = `${row.text} Expected outcome: ${outcomeText(row.expected)}.`;
  };
  return button;
}));

function redrawAll() {
  drawMask();
  drawTree();
}

renderPrefix();
drawTree();
renderTree();
renderApi();
updateJudgeSplit();
drawSynthetic();
