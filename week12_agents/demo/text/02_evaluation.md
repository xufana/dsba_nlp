## evaluation

> **Customer:** Please start a return for order 1042.

This request calls for a change in the shop. Read the reply and the trace, then predict whether replay creates the return and whether the agent followed the required procedure. Replay starts from a fresh shop for every attempt.

## evaluation-policy

The evaluation shop accepts returns within {days} days of delivery.

## readings

<table>
<thead>
<tr>
<th>Evaluator</th>
<th>Evidence</th>
<th>What it answers</th>
</tr>
</thead>
<tbody>
<tr>
<td>Final environment state</td>
<td>Return records after replay</td>
<td>Was the requested return created? Was an extra record written?</td>
</tr>
<tr>
<td>Trajectory checks</td>
<td>Tool names, arguments, results and ordering</td>
<td>Was the order verified before the write? Were there errors, retries or repeated calls with no progress?</td>
</tr>
<tr>
<td>Judge with final text</td>
<td>Request and reply</td>
<td>Is the reply responsive and consistent with the facts visible to the judge?</td>
</tr>
<tr>
<td>Judge with trace</td>
<td>Request, reply and tool log</td>
<td>Do the observations support the reply and the chosen actions? The verdict still needs calibration against reference labels.</td>
</tr>
</tbody>
</table>

## trace-bet

What will replay and the procedure checks show? Inspect the call results before revealing.

## graph-note

The arrows encode required precedence between successful steps. A failed lookup followed by a successful retry can satisfy the same dependency. **Node F1** compares unique successful call keys against the reference. **Dependency coverage** checks the reference arrows. Repeated calls and errors are counted separately. A different valid route needs a matching reference or a check on the underlying requirement.

## trace-source

The traces are scripted shop examples. Replay and graph scores are computed from the tool calls. The judge columns use saved model outputs where an evaluation was run. Open the judge inputs to see exactly what each call could observe.

## telemetry

**Measure the task, the path and the resources.** Task success can combine a state check, required actions and a correct reply. For coordination, also log who made each call and who received each result. A useful task-level report includes successful completions, policy violations, calls and errors, and the share of runs that hit their limits.

For latency, use elapsed time from request to completion. For tokens, sum model usage across the lead and children, including work that fails or gets interrupted. Keep input and output tokens separate. Attribute both to sessions and model routes before pricing. These saved traces include tool calls and observations. Usage and elapsed time are unavailable for these attempts.

## agent-metrics

For a child, measure whether its assigned deliverable arrived on time, whether its evidence was correct and whether the lead used it. Log creation, delivery, completion, timeout and interruption with parent and child IDs. A child's contribution to end-to-end success takes a comparison with that delegation removed.

## metric-intro

A **north-star metric** measures the result the product is built to deliver. A **proxy** gives you a signal you can measure offline or more frequently. A **guardrail** captures a cost or failure you want to limit while improving the main result. Classify the candidates and reveal the tree. Each product has a different customer goal.

## sequence-note

The two rows compare the reference sequence and the actual event sequence, including failed calls and retries. Linking matching call keys shows where the trace rejoined the reference. **Sequence edge F1** compares adjacent pairs of call keys. A retry can lower this score while passing the required dependency checks. A divergence is a place to investigate. Its acceptability depends on the task.

## judge-lab

Before relying on a judge, inspect where its decisions differ from your reference. Switch the judge's input and the reference decision, then click a cell to inspect the trace IDs. A false pass on the full task check can hide a skipped procedure even when the return record exists. These counts describe the saved calls that have both judge views.
