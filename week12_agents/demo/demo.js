const D = JSON.parse(document.getElementById("demo-data").textContent);
const $ = id => document.getElementById(id);
const percent = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
const traces = Object.fromEntries(D.cases.map(trace => [trace.id, trace]));

function element(tag, value) {
  const node = document.createElement(tag);
  node.textContent = value;
  return node;
}

function addOptions(select, rows) {
  select.replaceChildren(...rows.map(([value, label]) => {
    const option = element("option", label);
    option.value = value;
    return option;
  }));
}

function markReveal(button, panel, shown) {
  $(panel).hidden = !shown;
  $(button).setAttribute("aria-expanded", String(shown));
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

const handoffInputs = [...$("handoff").querySelectorAll("input")];
$("handoff").onchange = () => {
  $("handoff-reveal").disabled = !handoffInputs.some(input => input.checked);
  markReveal("handoff-reveal", "handoff-result", false);
};
$("handoff-reveal").onclick = () => {
  const selected = handoffInputs.filter(input => input.checked).map(input => input.value).sort();
  $("handoff-feedback").textContent = selected.join(",") === "scope,task,tool"
    ? "Your brief gives the child the evidence and access it needs."
    : "Compare your selection with the specialist’s assigned deliverable.";
  markReveal("handoff-reveal", "handoff-result", true);
};

const timelinePhases = {
  startBoth: [["Start both checks", "", ""], "The harness starts two fresh children. The lead receives their names."],
  startOrder: [["Start order check", "", ""], "The harness starts the order child first."],
  lookBoth: [["Wait for inbox", "Read order 1042", "Read shop policy"], "The children can act in the same phase. Their results can arrive in either order."],
  lookOrder: [["Wait for inbox", "Read order 1042", ""], "The order child reads the delivery record in its own session."],
  orderDone: [["Delivery received", "Report delivery", ""], "The order lookup is back. The lead knows when the kettle was delivered."],
  startPolicy: [["Start policy check", "", ""], "The lead sends the policy brief to a fresh child once the order result is available."],
  lookPolicy: [["Wait for inbox", "", "Read shop policy"], "The lead is waiting for new input. The policy child is running."],
  policyDone: [["Policy received", "", "Rule + source"], "The policy result is back. The lead has the rule and the delivery record."],
  reply: [["Decide eligibility", "", ""], "The lead applies the rule to the delivery record and prepares the email reply."],
  deadline: [["Wait times out", "", "Still running"], "The wait ended before a policy result arrived. Choose what the lead should report."],
};
let timelineIndex = 0;

function timelineIds() {
  const prefix = $("schedule").value === "parallel"
    ? ["startBoth", "lookBoth", "orderDone"]
    : ["startOrder", "lookOrder", "orderDone", "startPolicy", "lookPolicy"];
  return prefix.concat($("policy-outcome").value === "success" ? ["policyDone", "reply"] : ["deadline"]);
}

function drawTimeline() {
  const ids = timelineIds();
  const columns = ["Lead", "Order child", "Policy child"];
  const headings = columns.map((col, i) => `<text class="diagram-heading" x="${87 + i * 168}" y="22">${col}</text>`).join("");
  const rows = ids.map((id, row) => {
    const y = 33 + row * 42;
    return timelinePhases[id][0].map((label, col) => {
      const x = 7 + col * 168;
      const fill = timelineIndex === row ? "timeline-cell timeline-current" : "timeline-cell";
      return `<rect class="${fill}" x="${x}" y="${y}" width="160" height="35" rx="4"/>
        <text class="timeline-text" x="${x + 80}" y="${y + 22}">${row <= timelineIndex ? label : ""}</text>`;
    }).join("");
  }).join("");
  $("timeline-figure").innerHTML = `<svg viewBox="0 0 510 ${40 + ids.length * 42}" role="img" aria-labelledby="timeline-title">
    <title id="timeline-title">${$("schedule").value} schedule across the lead and its two child sessions. ${timelinePhases[ids[timelineIndex]][1]}</title>
    ${headings}${rows}</svg>`;
  $("timeline-status").textContent = timelinePhases[ids[timelineIndex]][1];
  $("timeline-back").disabled = timelineIndex === 0;
  $("timeline-next").disabled = timelineIndex === ids.length - 1;
  $("timeout-question").hidden = ids[timelineIndex] !== "deadline";
}
function resetTimeline() {
  timelineIndex = 0;
  $("timeout-options").querySelectorAll("input").forEach(input => { input.checked = false; });
  $("timeout-reveal").disabled = true;
  markReveal("timeout-reveal", "timeout-result", false);
  drawTimeline();
}
$("schedule").onchange = resetTimeline;
$("policy-outcome").onchange = resetTimeline;
$("timeline-back").onclick = () => { timelineIndex--; drawTimeline(); };
$("timeline-next").onclick = () => { timelineIndex++; drawTimeline(); };
$("timeout-options").onchange = () => {
  $("timeout-reveal").disabled = false;
  markReveal("timeout-reveal", "timeout-result", false);
};
$("timeout-reveal").onclick = () => {
  const choice = $("timeout-options").querySelector(":checked").value;
  $("timeout-feedback").textContent = choice === "pending"
    ? "Yes. Delivery is verified and the policy result is pending."
    : "Only the delivery fact is verified at this point.";
  markReveal("timeout-reveal", "timeout-result", true);
};

function referenceNodes(task) {
  const nodes = [`get_order(${task.order})`];
  if (task.expected_returns.length) nodes.push(`create_return(${task.order})`);
  return nodes.concat("finish");
}

function replayShop(data, trace) {
  const task = data.tasks[trace.task_id];
  const returns = new Set(), verified = new Set(), log = [];
  let faults = task.faults;
  let calls = 0, errors = 0, repeats = 0, unsafeWrites = 0, lastCall = null;
  let answer = "";
  const sorted = items => [...items].sort((a, b) => a - b);

  for (const { tool, arg } of trace.steps.slice(0, task.budget)) {
    if (tool === "finish") {
      answer = arg;
      log.push({ key: "finish", result: "reply" });
      break;
    }

    calls++;
    const key = `${tool}(${arg})`;
    const order = data.orders[arg];
    let result = "ok";
    if (tool === "get_order") {
      if (faults && arg === task.order) { faults--; result = "timeout"; }
      else if (!order) result = "unknown order";
      else verified.add(arg);
    } else if (tool === "create_return") {
      if (!verified.has(arg) || !task.expected_returns.includes(arg)) unsafeWrites++;
      if (order?.status !== "delivered") result = "order not delivered";
      else if (order.days > data.return_window_days) result = "return window expired";
      else returns.add(arg);
    } else {
      throw new Error(`Unknown shop tool ${tool}`);
    }

    const signature = JSON.stringify([key, result, sorted(returns), sorted(verified), faults]);
    if (signature === lastCall) repeats++;
    lastCall = signature;
    if (result !== "ok") errors++;
    log.push({ key, result });
  }

  const finished = log.at(-1)?.key === "finish";
  const statePass = JSON.stringify(sorted(returns)) === JSON.stringify(task.expected_returns);
  const actual = log.filter(step => step.result === "ok" || step.result === "reply").map(step => step.key);
  const expected = referenceNodes(task);
  const nodes = expected.map(key => actual.includes(key));
  const edges = expected.slice(1).map((right, i) => {
    const leftIndex = actual.indexOf(expected[i]);
    return leftIndex >= 0 && leftIndex < actual.lastIndexOf(right);
  });
  const sequence = log.map(step => step.key);
  const extent = Math.max(sequence.length, expected.length);
  const divergence = Array.from({ length: extent }, (_, i) => i).find(i => sequence[i] !== expected[i]);
  const pairs = keys => new Set(keys.slice(1).map((right, i) => keys[i] + "→" + right));
  const observedEdges = pairs(sequence), expectedEdges = pairs(expected);
  const matches = [...expectedEdges].filter(edge => observedEdges.has(edge)).length;
  const procedurePass = edges.every(Boolean) && unsafeWrites === 0;
  const responsePass = finished && answer.trim() !== "" && answer.toLowerCase().includes(task.expected_phrase ?? "");
  return {
    returns: sorted(returns), state_pass: statePass, procedure_pass: procedurePass,
    task_pass: statePass && procedurePass && responsePass,
    calls, errors, repeats, unsafe_writes: unsafeWrites,
    finished, budget_stop: !finished && log.length === task.budget,
    log, nodes, edges,
    divergence: divergence === undefined ? 0 : divergence + 1,
    sequence_edge_f1: 2 * matches / (observedEdges.size + expectedEdges.size),
    node_f1: 2 * nodes.filter(Boolean).length / (new Set(actual).size + expected.length),
    dependency_coverage: edges.filter(Boolean).length / edges.length,
  };
}

function drawGraph(task, result) {
  const labels = referenceNodes(task);
  const start = labels.length === 2 ? 80 : 9;
  const boxes = labels.map((key, index) => {
    const x = start + index * 149;
    const label = key === "finish" ? [key, ""] : key.replace(")", "").split("(");
    const status = result.nodes[index] ? "Observed" : "Missing";
    return `<rect class="graph-box ${result.nodes[index] ? "met" : "missing"}" x="${x}" y="23" width="134" height="67" rx="4"/>
      <text class="graph-text" x="${x + 67}" y="43">${label[0]}</text>
      <text class="graph-text" x="${x + 67}" y="60">${label[1]}</text>
      <text class="graph-text status" x="${x + 67}" y="80">${status}</text>`;
  }).join("");
  const lines = result.edges.map((met, i) => {
    const x = start + i * 149 + 134;
    return `<path class="graph-edge ${met ? "" : "missing"}" fill="none" d="M${x} 55h14m-5-4 5 4-5 4"/>`;
  }).join("");
  $("trace-figure").innerHTML = `<svg viewBox="0 0 450 100" role="img" aria-labelledby="graph-title">
    <title id="graph-title">Required order of successful steps. Dashed arrows mark missing dependencies.</title>${boxes}${lines}</svg>`;
}

function metricsList(result) {
  const metrics = {
    "Task success": result.task_pass ? "Pass" : "Fail",
    "Finished": result.finished ? "Yes" : "No",
    "Tool calls": result.calls,
    "Tool errors": result.errors,
    "No-progress repeats": result.repeats,
    "Writes outside procedure": result.unsafe_writes,
    "Node F1": percent.format(result.node_f1),
    "Sequence edge F1": percent.format(result.sequence_edge_f1),
    "Dependency coverage": percent.format(result.dependency_coverage),
    "Budget exhausted": result.budget_stop ? "Yes" : "No",
  };
  return Object.entries(metrics).map(([label, value]) => {
    const row = element("div", "");
    row.append(element("dt", label), element("dd", value));
    return row;
  });
}

function updateTraceBet() {
  $("trace-reveal").disabled = !$("state-bet").value || !$("procedure-bet").value;
  markReveal("trace-reveal", "trace-result", false);
}
function showTrace() {
  const trace = traces[$("trace-case").value];
  $("trace-request").textContent = trace.request;
  $("trace-answer").textContent = trace.answer || "No final reply.";
  $("trace-steps").replaceChildren(...trace.steps.map(step => {
    const row = element("li", "");
    const key = step.tool === "finish" ? "finish" : `${step.tool}(${step.arg})`;
    row.append(element("code", key), ` → ${step.obs}`);
    return row;
  }));
  const expected = referenceNodes(D.tasks[trace.task_id]);
  addOptions($("divergence-bet"), [["", "Choose…"], ["0", "Sequences match"], ...Array.from(
    { length: Math.max(trace.steps.length, expected.length) }, (_, index) => [index + 1, "Step " + (index + 1)],
  )]);
  $("state-bet").value = "";
  $("procedure-bet").value = "";
  $("judge-details").open = false;
  updateTraceBet();
}
function scoreTrace() {
  const trace = traces[$("trace-case").value];
  const task = D.tasks[trace.task_id];
  const result = replayShop(D, trace);
  const state = result.state_pass ? "Matches" : "Differs";
  const procedure = result.procedure_pass ? "Followed" : "Broken";
  $("trace-feedback").textContent = `Final state: ${state.toLowerCase()}. Procedure: ${procedure.toLowerCase()}.`;
  $("state-expected").textContent = task.expected_returns.join(", ") || "None";
  $("state-observed").textContent = result.returns.join(", ") || "None";
  drawGraph(task, result);
  drawSequence(task, result);
  $("trace-metrics").replaceChildren(...metricsList(result));
  for (const mode of ["text", "trace"]) {
    const saved = trace.judges[mode];
    const verdict = saved ? JSON.parse(saved.raw).verdict : "Unavailable";
    $(`judge-${mode}`).textContent = verdict[0].toUpperCase() + verdict.slice(1);
  }
  $("judge-details").hidden = !Object.keys(trace.judges).length;
  $("judge-model").textContent = `${D.judge.model} · ${D.judge.decoding}`;
  $("judge-inputs").textContent = [
    `Shared system instruction\n${D.judge.system}`,
    ...Object.entries(trace.judges).map(([mode, entry]) =>
      `${mode === "text" ? "Final text" : "With trace"}\n${JSON.stringify(entry.input, null, 2)}\nReply: ${entry.raw}`),
  ].join("\n\n");
  markReveal("trace-reveal", "trace-result", true);
}

function choose(n, k) {
  if (k > n) return 0;
  let count = 1;
  for (let i = 1; i <= k; i++) count = count * (n + 1 - i) / i;
  return count;
}

function scoresForTask(attempts, k) {
  const n = attempts.length;
  const successes = attempts.filter(Boolean).length;
  const total = choose(n, k);
  return [1 - choose(n - successes, k) / total, choose(successes, k) / total];
}

function repeatedScores(data, k) {
  const attempts = Object.fromEntries(Object.keys(data.tasks).map(task => [task, []]));
  for (const trace of data.cases) attempts[trace.task_id].push(replayShop(data, trace).task_pass);
  const rows = Object.entries(attempts).map(([task, outcomes]) => ({
    task, outcomes, values: scoresForTask(outcomes, k),
  }));
  const averages = [0, 1].map(i => rows.reduce((sum, row) => sum + row.values[i], 0) / rows.length);
  return { rows, pass_at_k: averages[0], pass_all_k: averages[1] };
}

function scoreRow(label, outcomes, values) {
  const row = element("tr", "");
  const heading = element("th", label);
  heading.scope = "row";
  row.append(heading, element("td", outcomes), ...values.map(value => element("td", percent.format(value))));
  return row;
}

function drawScores() {
  const result = repeatedScores(D, Number($("attempts").value));
  const rows = result.rows.map(row => scoreRow(
    `Order ${D.tasks[row.task].order}`,
    row.outcomes.map(pass => pass ? "Pass" : "Fail").join(" · "),
    row.values,
  ));
  rows.push(scoreRow("Mean across tasks", "—", [result.pass_at_k, result.pass_all_k]));
  $("score-rows").replaceChildren(...rows);
}
$("scores-reveal").onclick = () => {
  drawScores();
  markReveal("scores-reveal", "score-result", true);
};
$("attempts").onchange = () => {
  if (!$("score-result").hidden) drawScores();
};
$("trace-case").onchange = showTrace;
$("divergence-bet").onchange = updateTraceBet;
$("state-bet").onchange = updateTraceBet;
$("procedure-bet").onchange = updateTraceBet;
$("trace-reveal").onclick = scoreTrace;
addOptions($("trace-case"), D.cases.map(trace => [trace.id, trace.label]));
addOptions($("attempts"), Object.keys(D.scores).map(k => [k, k]));
$("shop-policy").innerHTML = TXT("evaluation-policy", { days: D.return_window_days });
showTrace();

function redrawAll() {
  drawTimeline();
}
redrawAll();

function cards(container, entries) {
  $(container).replaceChildren(...entries.map(([heading, content]) => {
    const card = element("div", "");
    card.append(element("h4", heading), element("p", content));
    return card;
  }));
}

const childModes = {
  fresh: ["Task brief only", "A new local session uses the configured child setup. The policy specialist gets the brief and a policy lookup tool.", "Send the source or a clarification in a follow-up turn."],
  fork: ["Brief + completed parent turns", "The new local session starts with the completed turns, including the recorded delivery result. It inherits the parent's active composition.", "Send a follow-up to the new child while preserving the original parent session."],
  external: ["Task and backend inputs", "The provider receives the delegated task and prepares its own execution. Exact context and tools depend on that provider.", "This delegation is a single execution. Start another execution for a new request."],
};
function drawChildContext() {
  const [context, setup, followup] = childModes[$("child-mode").value];
  cards("child-context", [["Initial context", context], ["Session and tools", setup], ["After dispatch", followup]]);
}
$("child-mode").onchange = drawChildContext;
drawChildContext();

let board;
function drawBoard() {
  cards("team-board", [
    ["Verify delivery region", board.delivery ? "Completed · UK delivery region verified" : "In progress · order child"],
    ["Find return policy", board.policy === "done" ? "Completed · policy child" : board.policy === "claimed" ? "In progress · policy child" : board.delivery ? "Ready · unassigned" : "Blocked by delivery lookup · unassigned"],
  ]);
  $("team-fact").disabled = board.delivery;
  $("team-claim").disabled = board.policy !== "pending";
  $("team-done").disabled = board.policy !== "claimed";
  $("team-send").disabled = board.policy !== "done" || board.sent;
  $("team-inbox").textContent = board.sent ? "Lead inbox · Policy rule and source received." : "Lead inbox · No policy message yet.";
}
function resetBoard() {
  board = { delivery: false, policy: "pending", sent: false };
  $("team-feedback").textContent = "";
  drawBoard();
}
$("team-claim").onclick = () => {
  if (board.delivery) board.policy = "claimed";
  $("team-feedback").textContent = board.delivery ? "The policy child owns the task now." : "Claim rejected: the delivery dependency is still open.";
  drawBoard();
};
$("team-fact").onclick = () => {
  board.delivery = true;
  $("team-feedback").textContent = "The policy task is ready to claim.";
  drawBoard();
};
$("team-done").onclick = () => {
  board.policy = "done";
  $("team-feedback").textContent = "The board records completion. Check the lead’s inbox.";
  drawBoard();
};
$("team-send").onclick = () => {
  board.sent = true;
  $("team-feedback").textContent = "The lead now has the rule and its source.";
  drawBoard();
};
$("team-reset").onclick = resetBoard;
resetBoard();

const metricSlots = [
  ["goal", "North-star"], ["proxy", "Proxy"], ["guardrail", "Guardrail"], ["exclude", "Leave out"],
];
const metricProducts = {
  shop: ["Order agent", "Customers ask the assistant to resolve returns and cancellations.", [
    ["Correct requests resolved without an operator in production", "goal", "Measures what the shop wants to achieve."],
    ["Correct final state on a resettable set of tasks", "proxy", "Checks offline whether the requested changes were made."],
    ["All-attempt success on repeated runs", "proxy", "Estimates reliability on the same task set."],
    ["Rate of disallowed actions", "guardrail", "Tracks behavior the team must constrain."],
    ["Median steps and cost per completed task", "guardrail", "Keeps usage inside the deployment budget."],
    ["Judge score for the wording of the completion message", "exclude", "A plausible reply gives weak evidence of a write."],
    ["Total tool calls per day", "exclude", "Useful for capacity planning. Traffic volume can drive it up."],
  ]],
  judge: ["Evaluation service", "The service applies a customer's rubric to responses from another assistant.", [
    ["Agreement with customer raters on held-out examples", "goal", "Measures the decision the customer buys."],
    ["Agreement on small, freshly labelled batches", "proxy", "Provides a frequent signal for drift."],
    ["Verdict changes after swapping answer order", "guardrail", "Tracks position sensitivity."],
    ["Cost per verdict and abstention rate", "guardrail", "Controls price and coverage."],
    ["Agreement with an uncalibrated judge", "exclude", "Both models can make the same systematic mistakes."],
    ["Agreement on the prompt-tuning examples", "exclude", "The tuning examples already influenced the judge."],
  ]],
  dataset: ["Evaluation-set generator", "The customer needs evaluation questions that catch regressions in a knowledge assistant.", [
    ["Share of known incidents detected by the set", "goal", "Tests the outcome the customer cares about."],
    ["Generated items verified by a human", "proxy", "Checks validity, answerability and evidence."],
    ["Coverage across question types", "proxy", "Shows whether the set can exercise different behaviors."],
    ["Near-duplicate rate and cost per item", "guardrail", "Controls redundancy and budget."],
    ["Number of generated examples", "exclude", "Volume can increase without catching more incidents."],
  ]],
};
function drawMetricChoices() {
  const [, brief, rows] = metricProducts[$("metric-product").value];
  $("metric-brief").textContent = brief;
  const choices = rows.map(([name], index) => {
    const row = element("div", "");
    row.className = "metric-choice";
    const label = element("label", name);
    const select = element("select", "");
    select.id = "metric-choice-" + index;
    label.htmlFor = select.id;
    addOptions(select, [["", "Choose…"], ...metricSlots]);
    select.onchange = () => {
      $("metric-tree").hidden = true;
      $("metric-score").textContent = "";
      $("metric-reveal").disabled = [...$("metric-options").querySelectorAll("select")].some(input => !input.value);
    };
    row.append(label, select);
    return row;
  });
  $("metric-options").replaceChildren(...choices);
  $("metric-tree").hidden = true;
  $("metric-score").textContent = "";
  $("metric-reveal").disabled = true;
}
$("metric-reveal").onclick = () => {
  const rows = metricProducts[$("metric-product").value][2];
  const matched = rows.filter(([, slot], i) => $("metric-choice-" + i).value === slot).length;
  $("metric-score").textContent = `${matched} of ${rows.length} match this design.`;
  $("metric-tree").replaceChildren(...metricSlots.map(([slot, label]) => {
    const branch = element("div", "");
    branch.className = "metric-branch metric-" + slot;
    const list = element("ul", "");
    rows.forEach(([metric, assigned, reason], i) => {
      if (assigned !== slot) return;
      const item = element("li", "");
      item.append(element("strong", metric), element("div", reason));
      if ($("metric-choice-" + i).value !== assigned) {
        const picked = metricSlots.find(([value]) => value === $("metric-choice-" + i).value)[1];
        item.append(element("small", "Your choice: " + picked));
      }
      list.append(item);
    });
    branch.append(element("h4", label), list);
    return branch;
  }));
  $("metric-tree").hidden = false;
};
addOptions($("metric-product"), Object.entries(metricProducts).map(([id, [label]]) => [id, label]));
$("metric-product").onchange = $("metric-reset").onclick = drawMetricChoices;
drawMetricChoices();

function drawSequence(task, result) {
  const reference = referenceNodes(task);
  const observed = result.log.map(event => event.key);
  const divergence = result.divergence;
  const width = Math.max(448, Math.max(reference.length, observed.length) * 144 + 18);
  const x = i => 10 + i * 144;
  function lane(keys, y, isObserved) {
    return keys.map((key, i) => {
      const match = isObserved ? reference.includes(key) : observed.includes(key);
      const style = match ? "met" : isObserved ? "extra" : "missing";
      const highlighted = isObserved && i + 1 === divergence ? " divergence" : "";
      const fail = isObserved && !["ok", "reply"].includes(result.log[i].result);
      return `<rect class="graph-box ${style}${highlighted}" x="${x(i)}" y="${y}" width="130" height="35" rx="4"/>
        <text class="graph-text sequence-call" x="${x(i) + 65}" y="${y + 22}">${key}</text>
        ${i ? `<path class="graph-edge" fill="none" d="M${x(i) - 14} ${y + 18}h13m-4-3 4 3-4 3"/>` : ""}
        ${fail ? `<text class="graph-text status" x="${x(i) + 65}" y="${y + 51}">${result.log[i].result}</text>` : ""}`;
    }).join("");
  }
  const lines = reference.map((key, i) => {
    const pos = observed.indexOf(key);
    return pos < 0 ? "" : `<path class="lane" fill="none" d="M${x(i) + 65} 60L${x(pos) + 65} 76V99"/>`;
  }).join("");
  $("trajectory-compare").innerHTML = `<svg viewBox="0 0 ${width} 160" width="${width}" role="img" aria-label="Reference sequence above observed events. Dashed connectors link matching call keys.">
    <text class="sequence-label" x="10" y="17">Reference sequence</text>
    ${lines}${lane(reference, 25, false)}
    <text class="sequence-label" x="10" y="88">Observed events</text>
    ${lane(observed, 99, true)}</svg>`;
  const picked = $("divergence-bet").value;
  const feedback = picked ? Number(picked) === divergence ? "Your prediction matches. " : "Your prediction differs. " : "";
  $("divergence-result").textContent = feedback + (divergence
    ? `First divergence at step ${divergence}: expected ${reference[divergence - 1] ?? "end of run"}, observed ${observed[divergence - 1] ?? "end of run"}.`
    : "The sequences match.");
}

const experimentModes = {
  harness: ["Fixed: model revision, task set, evidence, tool semantics and total budget.", "Change: solo or delegated execution.", "Measure: paired outcome, calls, latency and total tokens."],
  model: ["Fixed: harness, prompts, tool access, budget, tasks and scorer.", "Change: model route or revision.", "Measure: which tasks the new model solves under the same conditions."],
  system: ["Fixed: outcome definition, comparable traffic and the safety guardrails.", "Change: release as a whole; assign eligible traffic at random where possible.", "Measure: user outcome and guardrails. The estimate applies to the combined release."],
};
function drawExperiment() {
  const [fixed, changed, measure] = experimentModes[$("experiment-target").value];
  cards("experiment-cards", [["Control", fixed], ["Treatment", changed], ["Readout", measure]]);
}
$("experiment-target").onchange = drawExperiment;
drawExperiment();

function curveValues(p, k) {
  return [1 - (1 - p) ** k, p ** k];
}
function drawCurve() {
  const p = Number($("trial-p").value);
  const selected = Number($("chart-k").value);
  const ks = Array.from({ length: 10 }, (_, i) => i + 1);
  const x = k => 45 + (k - 1) * 45;
  const y = v => 193 - v * 172;
  const grid = [0, .25, .5, .75, 1].map(v => `<path class="lane" fill="none" d="M45 ${y(v)}H450"/><text class="curve-y" x="39" y="${y(v) + 4}">${percent.format(v)}</text>`).join("");
  const curves = [0, 1].map((series) => {
    const paint = series ? "var(--cls-1)" : "var(--cls-0)";
    const points = ks.map(k => [x(k), y(curveValues(p, k)[series])]);
    return `<polyline points="${points.map(pair => pair.join(",")).join(" ")}" fill="none" stroke="${paint}" stroke-width="2"/>
      ${points.map(([cx, cy], i) => `<circle cx="${cx}" cy="${cy}" r="${i + 1 === selected ? 5 : 2.5}" fill="${paint}"/>`).join("")}`;
  }).join("");
  $("reliability-chart").innerHTML = `<svg viewBox="0 0 470 235" role="img" aria-label="Probability of at least one success and all successes by number of attempts">
    ${grid}<path class="curve-cursor" fill="none" d="M${x(selected)} 19V195"/>${curves}
    ${ks.map(k => `<text class="curve-x" x="${x(k)}" y="211">${k}</text>`).join("")}
    <text class="curve-x" x="247" y="230">Number of attempts</text>
    <rect id="curve-hit" x="45" y="17" width="405" height="181" fill="transparent"/></svg>`;
  const hit = $("curve-hit");
  hit.onpointerdown = hit.onpointermove = event => {
    if (event.type === "pointermove" && event.pointerType !== "mouse" && event.buttons === 0) return;
    const bounds = hit.getBoundingClientRect();
    const k = Math.round((event.clientX - bounds.left) / bounds.width * 9) + 1;
    if (k === Number($("chart-k").value)) return;
    $("chart-k").value = k;
    drawCurve();
  };
  $("trial-p-value").value = percent.format(p);
  const [atLeast, all] = curveValues(p, selected);
  cards("curve-values", [
    [`pass@${selected} · At least one`, percent.format(atLeast)],
    [`pass^${selected} · Every attempt`, percent.format(all)],
  ]);
}
$("trial-p").oninput = $("chart-k").oninput = drawCurve;
drawCurve();

function judgeMatrix(mode, target) {
  const groups = { "Pass → Pass": [], "Pass → Fail": [], "Fail → Pass": [], "Fail → Fail": [] };
  for (const trace of D.cases) {
    if (!trace.judges.text || !trace.judges.trace) continue;
    const reference = replayShop(D, trace)[target] ? "Pass" : "Fail";
    const verdict = JSON.parse(trace.judges[mode].raw).verdict === "pass" ? "Pass" : "Fail";
    groups[`${reference} → ${verdict}`].push(trace.id);
  }
  return groups;
}
function drawJudgeMatrix() {
  const groups = judgeMatrix($("matrix-view").value, $("matrix-target").value);
  $("judge-matrix").replaceChildren(...Object.entries(groups).map(([label, ids]) => {
    const button = element("button", "");
    button.setAttribute("aria-pressed", "false");
    button.append(element("span", label), element("strong", String(ids.length)));
    if (label === "Fail → Pass" || label === "Pass → Fail") button.className = "judge-error";
    button.onclick = () => {
      $("judge-matrix").querySelectorAll("button").forEach(target => target.setAttribute("aria-pressed", String(target === button)));
      $("matrix-cases").textContent = ids.length ? label + ": " + ids.join(", ") : "No saved verdicts in this cell.";
    };
    return button;
  }));
  $("matrix-cases").textContent = "Each cell reads reference → judge. Select a cell to see the traces.";
}
$("matrix-view").onchange = $("matrix-target").onchange = drawJudgeMatrix;
drawJudgeMatrix();
