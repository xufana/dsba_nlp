## coordination

The **lead** owns the customer request. It can run independent read-only lookups in parallel. When a policy key depends on a field returned by the order service, the lead must obtain that field before starting the policy lookup. In both schedules, the lead needs the two results before deciding eligibility.

## timeline-caption

Read across a row to see which sessions can act in the same phase. Move through the events to see what the lead knows at that point. Rows show logical phases.

## timeout-bet

The order check has finished. The policy child is still running when the wait times out. What can the lead say, and what can it do next?

## timeout-answer

The lead can confirm delivery and say eligibility is still unverified. It can send a focused follow-up, use another authorized policy source, or stop at the request deadline. If interruption is enabled, it can ask the child to stop. A wait timeout describes the caller's wait. A separate event establishes what happened to the child.

## controls

<table>
<thead>
<tr>
<th>Control</th>
<th>What the lead gets or requests</th>
</tr>
</thead>
<tbody>
<tr>
<td><code>list_agents</code></td>
<td>Names and activity in the tree. An idle child may have succeeded, failed or never finished the assigned task.</td>
</tr>
<tr>
<td><code>send_message</code></td>
<td>A follow-up for a named local child. It can steer a running turn or start a new one in an idle session.</td>
</tr>
<tr>
<td><code>wait_agent</code></td>
<td>A wait on the caller's inbox. A result notice, another message or a user update can wake the caller.</td>
</tr>
<tr>
<td><code>interrupt_agent</code></td>
<td>A request to stop a descendant's current work when the tool is enabled. The request returns before teardown is confirmed.</td>
</tr>
</tbody>
</table>

## teams

**Agent Teams** adds a shared task board to the existing tree. Members can track dependencies and claim ready tasks. The lead can reassign tasks. A board update changes task state. To ask an agent to act on an update, send a message. The two shop lookups only need a lead, scoped children and a way to receive their results.

For any delegated task, give the child a deliverable it can return and the evidence it should attach. Set a deadline and a shared run budget. Choose who can change shop state. Here the children read data and the lead owns the customer-facing decision and any authorized write.

## team-lab

In this case the policy key contains the delivery region, which the order child has to verify. Try claiming the policy task before the delivery evidence is recorded. Then complete it and check what arrives in the lead's inbox. The shared board stores dependencies and ownership. Inbox delivery is a separate operation.
