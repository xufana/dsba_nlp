(() => {
  const order = { order_id: 1042, item: "kettle", delivered_days_ago: 3 };
  const policy = { source: "returns/kettles", condition: "unopened", window_days: 30 };
  const tools = [
    { type: "function", name: "get_order", description: "Read a customer's order.",
      parameters: { type: "object", properties: { order_id: { type: "integer" } },
        required: ["order_id"], additionalProperties: false }, strict: true },
    { type: "function", name: "get_return_policy", description: "Read the return rules for an item.",
      parameters: { type: "object", properties: { item: { type: "string" } },
        required: ["item"], additionalProperties: false }, strict: true },
  ];
  const result = (call_id, data) => ({ type: "function_call_output", call_id, output: JSON.stringify(data) });
  const request = (previous_response_id, output) => ({
    previous_response_id, input: [output],
  });
  const functionCall = (id, name, args) => ({
    type: "function_call", id: `fc_${id}`, call_id: `call_${id}`, name, arguments: JSON.stringify(args),
  });
  const orderCall = functionCall("order", "get_order", { order_id: order.order_id });
  const policyCall = functionCall("policy", "get_return_policy", { item: order.item });
  const reply = "Yes. Your unopened kettle is within its 30-day return window.";
  const user = "Can I return the unopened kettle from order 1042? Please reply by email only.";

  const callFields = [
    ["type", "A function_call item asks the application to run a tool."],
    ["call_id", "Copy this value into the corresponding tool result. The item's own id identifies the response item."],
    ["name", "Selects the function from the application's tool registry."],
    ["arguments", "A JSON string. Parse it into an object before validating the arguments."],
  ];
  const resultFields = [
    ["previous_response_id", "Continues from the API response that requested the tool."],
    ["type", "A function_call_output item carries the result back to the model."],
    ["call_id", "Matches the original function call, even if several calls are pending."],
    ["output", "The tool's result. The application serialized the shop record into this string."],
  ];

  const exchange = [
    {
      label: "Request",
      route: ["Model API", "Application", "Shop"],
      arrows: [[1, 0]],
      note: "The application sends the customer request and the schemas for the two functions.",
      data: { input: [{ role: "user", content: user }], tools },
      fields: [
        ["input", "The messages for this call. Here the user asks about order 1042."],
        ["tools", "The tool definitions available for this call."],
        ["name", "The name the model can return to request this function."],
        ["parameters", "The JSON Schema for the function's arguments."],
      ],
    },
    {
      label: "Function call",
      route: ["Model API", "Application", "Shop"],
      arrows: [[0, 1]],
      note: "The model requests get_order. Compare the item ID with the call ID, and notice the escaped JSON in arguments.",
      data: { id: "resp_order", status: "completed", output: [orderCall] },
      fields: [["status", "The API finished generating this response. The application still has to execute the call."], ...callFields],
    },
    {
      label: "Execution",
      route: ["Model API", "Application", "Shop"],
      arrows: [[1, 2], [2, 1]],
      note: "The application validates the named call and reads the order. The record identifies the item and its delivery age.",
      data: order,
      fields: [
        ["order_id", "Identifies the shop record returned by get_order."],
        ["item", "Tells the application which item's policy it needs."],
        ["delivered_days_ago", "The delivery age to check against the return window."],
      ],
    },
    {
      label: "Tool output",
      route: ["Model API", "Application", "Shop"],
      arrows: [[1, 0]],
      note: "The application continues after resp_order and sends the observation with call_order.",
      data: request("resp_order", result(orderCall.call_id, order)),
      fields: resultFields,
    },
    {
      label: "Policy check",
      route: ["Model API", "Application", "Shop"],
      arrows: [[0, 1], [1, 2], [2, 1], [1, 0]],
      note: "The model uses the item from the order to request its policy. The application returns the shop result under a new call ID.",
      payloads: [
        ["Model API → application", { id: "resp_policy", output: [policyCall] }, callFields],
        ["Application → model API", request("resp_policy", result(policyCall.call_id, policy)), resultFields],
      ],
    },
    {
      label: "Answer",
      route: ["Model API", "Application", "Shop"],
      arrows: [[0, 1]],
      note: "The response carries a message. The application can present it through the customer's requested channel.",
      data: { output: [{ type: "message", role: "assistant", content: [{ type: "output_text", text: reply }] }] },
      fields: [
        ["type", "message identifies the assistant message. output_text identifies a text part inside it."],
        ["role", "Indicates who produced this message."],
        ["text", "The answer the application can show to the customer."],
      ],
    },
  ];

  const control = [
    {
      label: "Fixed workflow",
      diagramId: "fixed-workflow-diagram",
      notes: "fixed-workflow-detail",
      steps: [
        ["Application · action", "Run get_order(1042)."],
        ["Shop · observation", "Timeout."],
        ["Application · decision", "The timeout branch permits one retry. Run get_order(1042) again."],
        ["Shop · observation", "Order 1042 contains a kettle delivered 3 days ago."],
        ["Application · decision", "Read the kettle policy, then call the model to draft the reply."],
        ["Application · check", "Check the draft against the order, the return rule and the email-only instruction."],
        ["Application · action", "Send the approved reply by email."],
      ],
    },
    {
      label: "ReAct",
      diagramId: "react-loop-diagram",
      notes: "react-detail",
      steps: [
        ["Model · action", "Request get_order(1042)."],
        ["Shop · observation", "Timeout."],
        ["Model · decision", "Use the item named in the request. Ask for the kettle policy while delivery remains unverified."],
        ["Shop · observation", "Unopened kettles have a 30-day return window."],
        ["Model · decision", "Retry get_order(1042) to verify delivery before answering."],
        ["Shop · observation", "Order 1042 contains a kettle delivered 3 days ago."],
        ["Model · decision", "Return the answer using the delivery record and the return policy."],
      ],
    },
  ];

  const topologies = [
    {
      label: "Hierarchy",
      key: "hierarchy",
      height: 166,
      description: "The supervisor asks the order and policy agents for facts, then collects both results and owns the reply.",
      nodes: [
        [106, 8, 148, "Supervisor", "Collects results"],
        [8, 114, 130, "Order agent", "Delivery record"],
        [222, 114, 130, "Policy agent", "Return policy"],
      ],
      edges: [
        ["M120 52V74H56V114", "Look up order", 76, 69],
        ["M96 114V93H164V52", "Delivery age", 124, 87],
        ["M240 52V74H304V114", "Look up policy", 284, 69],
        ["M264 114V93H196V52", "Return rule", 236, 87],
      ],
    },
    {
      label: "Pipeline",
      key: "pipeline",
      height: 218,
      description: "Classification routes the request to evidence lookup. The next steps draft the reply, check it and send it by email if approved.",
      nodes: [
        [8, 8, 126, "Classify request", "Return"],
        [226, 8, 126, "Find evidence", "Order + policy"],
        [226, 96, 126, "Draft a reply", "Grounded in records"],
        [8, 96, 126, "Check the reply", "Rules + model"],
        [8, 166, 126, "Email customer", "Approved reply"],
      ],
      edges: [
        ["M134 30H226", "Return", 180, 24],
        ["M289 52V96", "Facts", 266, 78],
        ["M226 118H134", "Draft", 180, 112],
        ["M71 140V166", "Approved", 108, 157],
      ],
    },
    {
      label: "Peer-to-peer",
      key: "peers",
      height: 90,
      description: "The order and policy agents exchange facts directly. In this example the order agent takes the results and replies.",
      nodes: [
        [8, 23, 120, "Order agent", "Owns this reply"],
        [232, 23, 120, "Policy agent", "Checks policy"],
      ],
      edges: [
        ["M128 35H232", "Item details", 180, 29],
        ["M232 55H128", "Return rule", 180, 72],
      ],
    },
    {
      label: "Blackboard",
      key: "blackboard",
      height: 166,
      description: "The order and policy agents read the shared case record. They write new findings to it so the other participants can use them.",
      nodes: [
        [106, 8, 148, "Case record", "Order 1042"],
        [8, 114, 130, "Order agent", "Verifies delivery"],
        [222, 114, 130, "Policy agent", "Checks the rule"],
      ],
      edges: [
        ["M120 52V74H56V114", "Read task", 76, 69],
        ["M96 114V93H164V52", "Write facts", 124, 87],
        ["M240 52V74H304V114", "Read facts", 284, 69],
        ["M264 114V93H196V52", "Write rule", 236, 87],
      ],
    },
  ];

  const returnRequest = [0, 1, "Can I return the kettle?", `Order ${order.order_id} · unopened`, "Email only"];
  const caseFacts = [`Order ${order.order_id} · unopened`, `Delivered ${order.delivered_days_ago} days ago`, "Email only"];
  const policyFinding = [`${policy.window_days} days from delivery`, "Unopened items only", policy.source];
  const eligibilityReply = ["Eligible for return", "Reply by email"];
  const customer = ["Customer", "Sets goal and limits"];
  const intake = ["Intake agent", "Has the order facts"];
  const returns = ["Returns agent", "Checks the return"];
  const communication = [
    {
      label: "Delegation",
      key: "delegation",
      actors: [customer, ["Supervisor", "Owns the reply"], ["Policy agent", "Checks the rule"]],
      steps: [
        returnRequest,
        [1, 2, "Check the return window", "for an unopened kettle"],
        [2, 1, ...policyFinding],
        [1, 0, ...eligibilityReply],
      ],
    },
    {
      label: "Direct handoff",
      key: "handoff-direct",
      actors: [customer, intake, ["Returns agent", "Takes over the case"]],
      payload: {
        task_id: `return-${order.order_id}`,
        request: user,
        status: "policy_check_pending",
        result: {
          ...order,
          source: `get_order(${order.order_id})`,
          data_version: "rev-7",
        },
        rationale: "Delivery verified. The returns agent needs to apply the policy.",
        constraints: { reply_channel: "email", scope: "eligibility only" },
        budget: { tool_calls_used: 1, tool_calls_remaining: 2 },
        handoff_history: [],
      },
      steps: [
        returnRequest,
        [1, 2, "Take over the case", ...caseFacts],
        [2, 0, ...eligibilityReply],
      ],
    },
    {
      label: "Mediated handoff",
      key: "handoff-mediated",
      actors: [customer, intake, ["Orchestrator", "Chooses the owner"], ["Returns agent", "Takes over the case"]],
      steps: [
        returnRequest,
        [1, 2, "Order verified", "Policy check pending"],
        [2, 3, "Assign ownership", "Pass the case record"],
        [3, 0, ...eligibilityReply],
      ],
    },
    {
      label: "Event-driven",
      key: "event-driven",
      actors: [customer, ["Intake agent", "Owns the reply"], ["Event bus", "Delivers the event"], returns],
      steps: [
        returnRequest,
        [1, 2, "Publish order_verified", `Case ${order.order_id}`],
        [2, 3, "Deliver event", "Start the policy check"],
        [3, 1, ...policyFinding],
        [1, 0, ...eligibilityReply],
      ],
    },
    {
      label: "Shared state",
      key: "shared-state",
      actors: [customer, ["Intake agent", "Owns the reply"], ["Case record", "Holds shared state"], returns],
      steps: [
        returnRequest,
        [1, 2, "Write the case facts", ...caseFacts],
        [2, 3, "Read item details", "Kettle · unopened"],
        [3, 2, "Write the policy finding", ...policyFinding],
        [2, 1, "Read delivery facts", "and return rule"],
        [1, 0, ...eligibilityReply],
      ],
    },
  ];

  const contextCandidates = [
    ["condition", "Customer statement", "The kettle is unopened.", true],
    ["channel", "Customer constraint", "Email only.", true],
    ["order", "Verified order record", `Order ${order.order_id} · delivered on 6 October 2026.`, true],
    ["policy", "Shop policy", `Unopened kettles · ${policy.window_days} days from delivery · ${policy.source}.`, true],
    ["timeout", "Earlier tool event", "The first order lookup timed out. A retry succeeded.", false],
    ["preference", "Saved preference", "Always chooses lactose-free products.", false],
  ];
  const contextBudget = JSON.parse(document.getElementById("lecture-data").textContent).context_budget;
  const addresses = [
    { address: "7 Tverskaya Street", from: "2025-03-01", until: null },
    { address: "30 Leninsky Avenue", from: "2025-09-01", until: null },
  ];

  function diagram(id, actors, arrows) {
    const gap = 360 / actors.length;
    const center = index => gap * (index + 0.5);
    const boxes = actors.map((actor, index) => {
      const width = Math.min(110, gap - 10);
      return `<rect x="${center(index) - width / 2}" y="29" width="${width}" height="31" rx="4"/>
        <text x="${center(index)}" y="49" text-anchor="middle">${actor}</text>`;
    });
    const paths = arrows.map(([from, to]) => {
      const y = from < to ? 29 : 60;
      const bend = from < to ? 5 : 84;
      return `<path d="M${center(from)},${y} C${center(from)},${bend} ${center(to)},${bend} ${center(to)},${y}"
        marker-end="url(#arrow-${id})"/>`;
    });
    const description = arrows.map(([from, to]) => `${actors[from]} to ${actors[to]}`).join(". ");
    return `<svg class="agent-route" viewBox="0 0 360 87" role="img" aria-label="${description}">
      <defs><marker id="arrow-${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6"
        orient="auto"><path d="M0,0 L8,4 L0,8 Z"/></marker></defs>
      ${boxes.join("")}${paths.join("")}
    </svg>`;
  }

  function topologyDiagram({ description, height, nodes, edges }) {
    return `<svg class="agent-topology" viewBox="0 0 360 ${height}" role="img" aria-label="${description}">
      <defs><marker id="topology-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6"
        orient="auto"><path d="M0 0L8 4L0 8Z"/></marker></defs>
      ${edges.map(([path, label, x, y]) => `<path class="topology-arrow" d="${path}" fill="none" marker-end="url(#topology-arrow)"/>
        <text class="topology-label" x="${x}" y="${y}">${label}</text>`).join("")}
      ${nodes.map(([x, y, width, title, detail]) => {
        const center = x + width / 2;
        return `<g class="topology-node">
          <rect x="${x}" y="${y}" width="${width}" height="44" rx="5"/>
          <text x="${center}" y="${y + 18}">${title}</text>
          <text class="topology-label" x="${center}" y="${y + 34}">${detail}</text>
        </g>`;
      }).join("")}
    </svg>`;
  }

  function coordinationSequence(actors, steps) {
    const laneWidth = 144;
    const center = index => laneWidth * (index + 0.5);
    const arrowY = index => 118 + index * 66;
    const height = arrowY(steps.length - 1) + 18;
    const lanes = actors.map(([name, role], index) => {
      const x = center(index);
      return `<g class="coordination-lane">
        <rect x="${x - 67}" y="5" width="134" height="51" rx="4"/>
        <text x="${x}" y="26">${name}</text>
        <text class="coordination-role" x="${x}" y="44">${role}</text>
        <line x1="${x}" x2="${x}" y1="56" y2="${height - 5}"/>
      </g>`;
    });
    const messages = steps.map(([from, to, ...lines], index) => {
      const y = arrowY(index);
      const arrow = index === 0 || index === steps.length - 1 ? "customer" : "internal";
      const labels = lines.map((line, i) =>
        `<tspan x="${(center(from) + center(to)) / 2}" y="${y - 10 - (lines.length - i - 1) * 13}">${line}</tspan>`).join("");
      return `<g class="coordination-message coordination-${arrow}">
        <path d="M${center(from)},${y} H${center(to)}" fill="none" marker-end="url(#coordination-${arrow}-arrow)"/>
        <text>${labels}</text>
      </g>`;
    });
    const mobileRoles = actors.map(([name, role]) => `<div><dt>${name}</dt><dd>${role}</dd></div>`).join("");
    const mobileSteps = steps.map(([from, to, ...lines], index) => `
      <li class="${index === 0 || index === steps.length - 1 ? "coordination-customer" : "coordination-internal"}">
        <strong>${actors[from][0]} → ${actors[to][0]}</strong><span>${lines.join(" · ")}</span>
      </li>`).join("");
    const description = actors.map(([name, role]) => `${name}, ${role}.`).join(" ") + " " +
      steps.map(([from, to, ...lines]) => `${actors[from][0]} to ${actors[to][0]}. ${lines.join(". ")}.`).join(" ");
    return `<svg class="coordination-sequence" viewBox="0 0 ${actors.length * laneWidth} ${height}" role="img" aria-label="${description}">
      <defs>
        <marker id="coordination-customer-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z"/></marker>
        <marker id="coordination-internal-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8Z"/></marker>
      </defs>
      ${lanes.join("")}${messages.join("")}
    </svg>
    <div class="coordination-mobile">
      <dl class="coordination-roles">${mobileRoles}</dl>
      <ol class="coordination-timeline">${mobileSteps}</ol>
    </div>`;
  }

  function records(entries) {
    return `<dl class="agent-records">${entries.map(([label, detail]) =>
      `<div><dt>${label}</dt><dd>${detail}</dd></div>`).join("")}</dl>`;
  }

  function interactive(id, states, render) {
    QUIZ.figs[id] = root => {
      const panelId = `${id}-view`;
      root.innerHTML = `<div class="agent-controls" role="group" aria-label="Select a view">
        ${states.map(({ label }) => `<button type="button" aria-controls="${panelId}">${label}</button>`).join("")}
        </div><div id="${panelId}" class="agent-view" aria-live="polite"></div>`;
      const buttons = [...root.querySelectorAll("button")];
      const panel = root.querySelector(".agent-view");
      function show(index) {
        buttons.forEach((button, current) => button.setAttribute("aria-pressed", String(current === index)));
        render(panel, states[index]);
      }
      buttons.forEach((button, index) => button.addEventListener("click", () => show(index)));
      show(0);
    };
  }

  function annotatedJson(data, fields, index) {
    const example = document.createElement("div");
    example.className = "agent-payload";
    example.innerHTML = '<pre class="report"><code></code></pre><dl class="agent-json-notes"></dl>';
    const code = example.querySelector("code");
    const notes = example.querySelector("dl");
    const highlights = new Map(fields.map(([field]) => [field, []]));
    const noteId = field => `exchange-payload-${index}-${field}`;

    for (const line of JSON.stringify(data, null, 2).split("\n")) {
      if (code.childNodes.length) code.append("\n");
      const property = line.match(/^(\s*)("(\w+)")(?=:)/);
      if (!property || !highlights.has(property[3])) {
        code.append(line);
        continue;
      }
      const [prefix, indent, key, field] = property;
      const mark = document.createElement("span");
      mark.className = "agent-json-key";
      mark.textContent = key;
      mark.tabIndex = 0;
      mark.setAttribute("aria-describedby", noteId(field));
      highlights.get(field).push(mark);
      code.append(indent, mark, line.slice(prefix.length));
    }

    for (const [field, explanation] of fields) {
      const note = document.createElement("div");
      const label = document.createElement("dt");
      const description = document.createElement("dd");
      label.textContent = field;
      description.id = noteId(field);
      description.textContent = explanation;
      note.append(label, description);
      notes.append(note);

      const marks = highlights.get(field);
      const hover = active => {
        note.classList.toggle("is-hovered", active);
        marks.forEach(mark => mark.classList.toggle("is-hovered", active));
      };
      note.addEventListener("mouseenter", () => hover(true));
      note.addEventListener("mouseleave", () => hover(false));
      for (const mark of marks) {
        mark.addEventListener("mouseenter", () => hover(true));
        mark.addEventListener("mouseleave", () => hover(false));
        mark.addEventListener("focus", () => note.classList.add("is-focused"));
        mark.addEventListener("blur", () => note.classList.remove("is-focused"));
      }
    }
    return example;
  }

  interactive("exchange", exchange, (panel, state) => {
    panel.innerHTML = `${diagram("exchange", state.route, state.arrows)}<p>${state.note}</p>`;
    const payloads = state.payloads ?? [["", state.data, state.fields]];
    for (const [index, [label, data, fields]] of payloads.entries()) {
      if (label) {
        const heading = document.createElement("h3");
        heading.textContent = label;
        panel.append(heading);
      }
      panel.append(annotatedJson(data, fields, index));
    }
  });

  interactive("control", control, (panel, state) => {
    const diagram = document.getElementById(state.diagramId);
    panel.replaceChildren(diagram.content.cloneNode(true));
    panel.insertAdjacentHTML("beforeend", diagramNotes(state.notes));
    panel.insertAdjacentHTML("beforeend", `<details class="more control-trace">
      <summary>Read the trace</summary>
      <ol class="agent-trace">${state.steps.map(([owner, detail]) =>
        `<li><strong>${owner}</strong><span>${detail}</span></li>`).join("")}</ol>
    </details>`);
  });

  function diagramNotes(key) {
    return `<div class="prose diagram-notes">${TXT(key)}</div>`;
  }

  interactive("topology", topologies, (panel, state) => {
    panel.innerHTML = topologyDiagram(state) + diagramNotes(state.key);
  });

  interactive("communication", communication, (panel, state) => {
    panel.innerHTML = coordinationSequence(state.actors, state.steps) + diagramNotes(state.key);
    if (state.payload) {
      panel.insertAdjacentHTML("beforeend", `<details class="more handoff-payload">
        <summary>Inspect the handoff payload</summary>
        <pre class="report"><code></code></pre>
      </details>`);
      panel.querySelector(".handoff-payload code").textContent = JSON.stringify(state.payload, null, 2);
    }
  });

  QUIZ.figs["build-context"] = root => {
    root.innerHTML = `<div class="context-grid">
      <div>
        <h3>Available outside the window</h3>
        <p>Choose what the model needs to answer on 9 October.</p>
        <div class="context-picks" role="group" aria-label="Select facts to include">
          ${contextCandidates.map(([key, source, fact]) => `<button type="button" data-context-key="${key}" aria-pressed="false">
            <strong>${source}</strong><span>${fact}</span>
          </button>`).join("")}
        </div>
      </div>
      <div class="context-window">
        <h3>Next model call</h3>
        <div class="context-preview" aria-live="polite"></div>
      </div>
    </div>
    <div class="context-actions"><button type="button" data-check-context>Check context</button></div>
    <p class="context-status" role="status"></p>`;
    const buttons = [...root.querySelectorAll("[data-context-key]")];
    const preview = root.querySelector(".context-preview");
    const feedback = root.querySelector(".context-status");
    const selected = new Set();
    const update = () => {
      preview.innerHTML = records([
        ["Instructions", "Today is 9 October 2026. Use the shop's data to answer the return question."],
        ["Tool definitions", "get_order(order_id), get_return_policy(item)"],
        ["Latest user message", "So can I return it?"],
        ...contextCandidates.filter(([key]) => selected.has(key)).map(([, source, fact]) => [source, fact]),
      ]);
    };
    buttons.forEach(button => button.addEventListener("click", () => {
      const key = button.dataset.contextKey;
      if (selected.has(key)) selected.delete(key);
      else selected.add(key);
      button.setAttribute("aria-pressed", String(selected.has(key)));
      feedback.textContent = "";
      update();
    }));
    root.querySelector("[data-check-context]").addEventListener("click", () => {
      const missing = contextCandidates.filter(([key, , , needed]) => needed && !selected.has(key));
      const extra = contextCandidates.filter(([key, , , needed]) => !needed && selected.has(key));
      if (missing.length) {
        feedback.textContent = `Still needed: ${missing.map(([, source]) => source.toLowerCase()).join(", ")}.`;
      } else if (extra.length) {
        feedback.textContent = "The model can answer. The earlier timeout and food preference can stay in their stores for this call.";
      } else {
        feedback.textContent = "The model has the facts to check eligibility and the instruction to reply by email.";
      }
    });
    update();
  };

  const { snapshots, limit, reserve, tokenizer } = contextBudget;
  const budgetScale = Math.max(limit, ...snapshots.map(snapshot => snapshot.versions.keep.tokens + reserve));
  const budgetActions = [
    ["keep", "Keep as is"],
    ["clear", "Clear old tool output"],
    ["compact", "Compact history"],
  ];
  interactive("context-budget", snapshots.map(snapshot => ({ ...snapshot, label: `Step ${snapshot.step}` })), (panel, state) => {
    panel.innerHTML = `<p>${state.note}</p>
      <div class="picklist context-actions" role="group" aria-label="Choose how to prepare the next input">
        ${budgetActions.map(([id, label]) => `<button type="button" data-budget-action="${id}" aria-pressed="false">${label}</button>`).join("")}
      </div>
      <div class="context-budget-readout" aria-live="polite"></div>
      <details class="more context-inspect"><summary>Inspect the next input</summary><pre class="report"></pre></details>`;
    const buttons = [...panel.querySelectorAll("[data-budget-action]")];
    const readout = panel.querySelector(".context-budget-readout");
    const inspect = panel.querySelector(".context-inspect");
    const preferred = budgetActions.find(([action]) => state.versions[action].tokens + reserve <= limit)?.[0];
    const percent = tokens => (100 * tokens / budgetScale).toFixed(4) + "%";
    function show(action, chosen) {
      const version = state.versions[action];
      const overflow = version.tokens + reserve - limit;
      buttons.forEach(button => button.setAttribute("aria-pressed", String(chosen && button.dataset.budgetAction === action)));
      const balance = overflow > 0 ? `${overflow} tokens over the example limit.` : `${-overflow} tokens free after reserving space.`;
      let note = "";
      if (chosen && overflow <= 0) {
        if (preferred === "keep") note = "The original input fits at this step.";
        else if (preferred === "clear") note = "Clearing the archived tool output is enough at this step.";
        else note = "The compacted input fits. Check the preserved facts and the open action.";
      }
      readout.innerHTML = `<div class="context-meter" aria-hidden="true" style="--limit-position:${percent(limit)}">
          <span class="meter-input" style="width:${percent(version.tokens)}"></span>
          <span class="meter-reserve" style="width:${percent(reserve)}"></span>
        </div>
        <div class="context-numbers">
          <span class="meter-key-input">Input <b data-input-tokens>${version.tokens}</b></span>
          <span class="meter-key-reserve">Reserve <b>${reserve}</b></span>
          <span class="meter-key-limit">Limit <b>${limit}</b></span>
          <span>${tokenizer} tokens</span>
        </div>
        <p class="context-status">${balance} ${note}</p>`;
      inspect.querySelector("pre").textContent = version.text;
      inspect.open = action === "compact";
    }
    buttons.forEach(button => button.addEventListener("click", () => show(button.dataset.budgetAction, true)));
    show("keep", false);
  });

  interactive("address-memory", [
    { label: "Before the correction", updated: false },
    { label: "Apply the correction", updated: true },
  ], (panel, state) => {
    const history = state.updated ? [{ ...addresses[0], until: addresses[1].from }, addresses[1]] : [addresses[0]];
    panel.innerHTML = `<div class="context-grid">
      <div>
        <h3>Write to the profile</h3>
        <p>Customer on 1 September 2025: “I moved to 30 Leninsky Avenue.”</p>
        ${records(history.map(entry => [
          entry.address,
          `From ${entry.from} · ${entry.until ? `valid until ${entry.until}` : "current"}`,
        ]))}
      </div>
      <div class="context-window">
        <h3>Read into the next call</h3>
        <div class="picklist context-actions" role="group" aria-label="Date asked about">
          <button type="button" data-address-date="2025-10-12">Current address</button>
          <button type="button" data-address-date="2025-07-15">July address</button>
        </div>
        <div class="address-readout" aria-live="polite"></div>
      </div>
    </div>`;
    const buttons = [...panel.querySelectorAll("[data-address-date]")];
    const readout = panel.querySelector(".address-readout");
    function read(date) {
      buttons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.addressDate === date)));
      const entry = history.find(record => record.from <= date && (record.until === null || date < record.until));
      readout.innerHTML = records([
        ["Requested date", date],
        ["Address sent to the model", entry.address],
        ["Source", "Customer message"],
      ]);
    }
    buttons.forEach(button => button.addEventListener("click", () => read(button.dataset.addressDate)));
    read(buttons[0].dataset.addressDate);
  });

  QUIZ.figs["match-call"] = root => {
    const idButton = (field, value) =>
      `<button type="button" data-pick="${value}" aria-label="${field} ${value}">${JSON.stringify(value)}</button>`;
    const callCard = call => `<pre class="report">{
  "name": ${JSON.stringify(call.name)},
  "id": ${idButton("id", call.id)},
  "call_id": ${idButton("call_id", call.call_id)}
}</pre>`;
    root.innerHTML = `
      <div class="call-match-label">Model response</div>
      <div class="call-match-pair">${callCard(orderCall)}${callCard(policyCall)}</div>
      <div class="call-match-label">Policy result sent back to the model</div>
      <pre class="report call-match-result">{
  "type": "function_call_output",
  "call_id": <span class="call-match-blank">?</span><span class="call-match-answer">${JSON.stringify(policyCall.call_id)}</span>
}</pre>`;
  };

  QUIZ.figs.mcp = root => {
    root.innerHTML = diagram("mcp", ["Model API", "Host + MCP client", "MCP server"], [[0, 1], [1, 2], [2, 1], [1, 0]]);
  };
})();
