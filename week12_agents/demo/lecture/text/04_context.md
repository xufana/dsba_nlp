## s-context

The application builds each call from **instructions, available tools, the current user message and selected facts**. Task state, saved preferences and the full trace can stay outside the model's window until the next action needs them.

## build-context-caption

The application can reload an order through `get_order`. It can keep the earlier timeout in the trace and load the lactose-free preference when the customer asks about food.

## s-compaction

Before each call, estimate the input size and leave room for what comes next. When space runs short, try clearing obsolete tool output. **Compact when the history that still matters needs more room.** The rate depends on how quickly the context grows.

## context-budget-caption

These are teaching snapshots. Token counts are measured on the displayed input strings. The limit and reserve are exercise settings. A compacted input should preserve exact identifiers and constraints, verified facts with sources, and the work still open.

## lactose-before

**Step 3.** “I need lactose-free milk.”

## lactose-after

**Step 40.** The assistant suggests a regular latte. The compacted state lost the requirement. Carry `dietary_requirement = lactose-free` forward.

## q-compact · pick

A compacted record keeps the order ID and the 30-day rule, but loses how long ago the order was delivered. What should the next step do before claiming eligibility?

- [ ] Treat the order's delivery age as zero.
- [ ] Infer from the order ID that it was delivered recently.
- [x] Load the saved delivery record or check the order again.
> The return window is measured from delivery. The next step needs the delivery date or age from a reliable observation to apply it.

## s-memory

The four types describe **what the agent stores**. Storage determines what survives a reset. Retrieval determines what enters the next call. A dietary requirement for one order belongs in task state. A standing preference can go into the profile.

## memory-working

**Working memory**

Find a substitute. Two options have already been checked.

Keep the goal, constraints and progress in task state or notes. Load the relevant fields when resuming the task.

## memory-episodic

**Episodic memory**

The courier was late on 12 October and the customer received a refund.

Save the event in a case log. Retrieve it when the customer asks about that refund.

## memory-semantic

**Semantic memory**

“I always choose lactose-free products.”

Save the standing preference in the customer's profile. Retrieve it for a relevant task such as choosing a replacement.

## memory-procedural

**Procedural memory**

For a return, check the order and the return window before answering.

Give the model the procedure in its instructions or a skill. The application can enforce required steps in code.

## memory-caption

The write path updates the profile when the customer supplies a correction. The read path selects a record for this customer and the date in the question before adding it to the call.

## mcp-detail

**Model Context Protocol (MCP)** standardizes exchanges between the application's MCP client and a server that exposes capabilities such as tools. The client can discover the shop server's tools with `tools/list`. The host presents selected tool descriptions through the model API. When the model requests a call, the host can use `tools/call` through its MCP client and send the server's result back to the model API.
