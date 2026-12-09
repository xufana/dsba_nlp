## s-coordination

An **orchestration topology** determines who routes work and where intermediate results go. Follow the same return request through four layouts.

## hierarchy

**Central delegation.** The supervisor assigns subtasks, gathers their results and owns the final reply. An aggregator can merge the workers’ outputs.

- **Control.** One place to route work and inspect assignments and results makes the workflow easier to govern. The supervisor is a single point of failure.
- **When it fits.** A task breaks into specialist subtasks with a clear owner, such as checking delivery and checking policy.

## pipeline

**Ordered stages.** This retail example classifies the request, finds evidence, drafts the reply and checks it before sending. Each stage can be a function, an LLM call or a separate agent.

<details class="more"><summary>Inside the retail pipeline</summary>

- **Classify.** Route returns, complaints and questions. A lower-cost model such as Haiku can handle the classification in this design.
- **Find evidence.** Look up the order and search the knowledge base for policy. The search can use embeddings and pass the retrieved passages into the generator (RAG). Independent lookups can run in parallel when their inputs are available. Dependent stages wait for their inputs.
- **Draft and check.** A model such as Sonnet can draft a personalized reply from the records. Combine rules and model checks to catch policy violations before sending. Measure how well the check detects violations and accepts valid replies.
- **Maintenance.** A fixed order makes the route predictable. Stages can be tested, added or updated individually, with end-to-end regression tests after a change. Missing fields or classification errors can propagate downstream. A new domain can use a new route or tool within the existing pipeline.

Use a pipeline when the next stage consumes the previous output, as in ETL and document processing.

</details>

## peers

**Direct messages.** Peers choose whom to contact. Here the order agent sends the item details to the policy agent, gets the rule back and uses it to answer.

- **Control.** Routing decisions are distributed. Agents need a way to discover peers, exchange messages and agree on how work finishes. These protocols add coordination complexity.
- **When it fits.** Research and combining independent opinions. In multi-agent debate, peers exchange arguments and a separate decision rule selects the result.

## blackboard

**A common record.** Agents read a central store, write their findings and can subscribe to changes. The policy agent can react once the item details appear in the case record.

- **Control.** Agents depend on the shared record’s schema and can be added or removed without rewiring direct connections. Synchronization and write-conflict rules matter. Contention for the shared store can limit scaling.
- **When it fits.** Several specialists contribute to one analysis, such as extracting facts, checking claims and recording findings for the same document.

## s-communication

Messages carry the state a participant needs for its next step. In a **handoff**, the next agent takes responsibility for continuing the task. Delegation keeps responsibility with the caller.

## delegation

The supervisor asks for one finding and receives the result. It combines the rule with the delivery record and replies to the customer.

## handoff-direct

The intake agent transfers ownership directly to the returns agent. The returns agent checks the policy and replies using the supplied case record.

The **handoff payload** carries the original request, a structured result with evidence, the pending work, the constraints and operational metadata. The delivery record supports the date. The customer message supplies the unopened condition and the reply channel.

## handoff-mediated

The orchestrator uses the case status to choose the next owner and passes the case record to that agent. Here the delivery lookup is complete, the policy check is pending and the returns agent takes over.

## event-driven

The order check emits an event. A subscription starts the policy check, and the returns agent reports the finding to intake. Intake still owns the reply in this example. The workflow can also use an event to reassign ownership explicitly.

## shared-state

The agents read the same case record. Each call has its own context, so the application selects which fields or source excerpts the receiving agent gets. A summary such as “order checked” can lose the delivery date needed to apply the policy.

<details class="more"><summary>State, messages and context recovery</summary>

- **Shared memory.** A store such as Redis or Memcached holds the record. Define which participants can write each field and how concurrent updates are reconciled.
- **Message queue.** RabbitMQ or Kafka can deliver jobs to workers. The case record can live in a separate store.
- **Event bus.** NATS or EventBridge can distribute events to subscribers that start work when the record changes.
- **Context object.** The orchestrator can keep a JSON object and pass the relevant part into each call.

Preserve exact facts in structured fields with pointers to the original records. An append-only log lets each agent add its observations. Retrieval over earlier messages or log entries can bring relevant evidence into a later call.

</details>

## q-handoff · pick

The customer asks why a completed return has yet to be refunded. The returns agent verified the completion date and hands the case to billing. What should the billing agent receive? Select all that apply.

- [x] The customer's refund question and any reply-channel instruction.
- [x] The return ID, the verified completion date and a reference to the return record.
- [x] The status of the investigation, including that the payment record still needs to be checked.
- [ ] An estimated payout date based only on the return being complete.
> Billing needs the goal and constraints, the verified return record, and the work still open. The payment record can establish whether a payout was issued.
