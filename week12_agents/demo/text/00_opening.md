## lede

Follow a delegated policy check through DeepSeek Harness, then use a shop trace to decide whether an agent finished the job.

## scenario

> **Customer:** Can I return the unopened kettle from order 1042? Please reply by email only.

The assistant needs two facts: when the kettle was delivered and which return rule applies. The item category and shop are already known, so the two lookups can start independently.

## harness

**The harness runs the agent loop.** It builds a model request from session state, supplies tools, dispatches tool calls and records the results. The model picks an action from the tools it sees. The application controls the tools, authorization and execution limits.

**A subagent has its own session.** The developer configures the delegation tool and the available child setup. The user can request delegation. At runtime the parent model can ask for it, or a programmed workflow can request it directly. DeepSeek Harness admits the request, reserves a child session and starts the work through the selected provider.

## handoff-bet

Which inputs does a fresh policy specialist need to return a useful result? The lead will check delivery and handle the customer reply.

## handoff-answer

Give the specialist the **policy question**, the **shop, item category and condition**, and **read-only policy access**. Ask for the rule and its source. The lead keeps the order record and the email-only instruction. If the specialist were drafting the reply, it would need that channel constraint too.

## modes

<table>
<thead>
<tr>
<th>Delegation mode</th>
<th>Initial context</th>
<th>Use in this case</th>
</tr>
</thead>
<tbody>
<tr>
<td>Fresh local child, <code>subagent</code></td>
<td>Starts a new session with the delegated task. The harness selects the configured child setup.</td>
<td>Send the policy question and only the facts needed for lookup.</td>
</tr>
<tr>
<td>Forked local child, <code>subagent_fork</code></td>
<td>Seeds a new session with the parent's completed turns, then gives it the delegated task.</td>
<td>Reuse a long, relevant investigation already in the parent session.</td>
</tr>
<tr>
<td>External execution</td>
<td>Runs through a provider and returns a result for the delegated execution.</td>
<td>Use when the configured backend should handle the task.</td>
</tr>
</tbody>
</table>

A local child can keep working in a follow-up turn. An external execution is one-shot. The delegation call returns a name promptly. The result arrives separately.

## scope-note

The diagram shows a local child. The tool names refer to the reviewed DeepSeek Harness revision. The shop and the event sequence are teaching examples.

## context-lab

The parent has already checked the delivery record. Change delegation mode and see which facts the specialist starts with, where the policy lookup comes from, and whether the lead can send a follow-up. The prompt still names the required deliverable.
