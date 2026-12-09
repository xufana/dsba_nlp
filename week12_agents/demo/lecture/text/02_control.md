## s-control

- **Fixed workflow.** Code defines the possible transitions. It can branch on inputs, tool results or an LLM classification.
- **ReAct.** The model uses observations to decide what action to take next. The application executes the action, records the observation and calls the model again.

## control-caption

Follow the timeout to the next decision in each diagram. Open the trace to see the calls and observations from the example.

## fixed-workflow-detail

**The application chooses the next step.** One timeout triggers a retry. A second leads to an unverified result. A successful lookup supplies the item for the policy search.

The drafting model receives the evidence collected by the workflow. The fourth stage checks the draft against the evidence, shop policy and the email-only instruction. Rules and a model can contribute to the check. The application sends an approved reply and holds a flagged draft for review.

## react-detail

**The model chooses the next action.** The trace shows the model asking for the kettle policy after the timeout, then retrying the order lookup before answering.

<details class="more"><summary>Actions, observations and stopping rules</summary>

The original **ReAct** pattern interleaves reasoning and actions grounded in observations from the environment. Here we use native tool calls for the actions and show the observable trace. After a timeout, the model can pick a retry, choose another available source or stop with an explanation. The application sets the tool list and the conditions for stopping, including a maximum number of steps. A budget exit should preserve the outcome so far, such as “eligibility unverified”.

A trace records which action was attempted and what it returned. For example, a timeout is evidence of a failed lookup. An explicit `not_found` result is a different observation and may call for clarification.

</details>

## q-control · pick

The model classifies a request as a return. Code selects the returns branch, runs the same order check and uses a predefined timeout rule. Which description fits the control flow?

- [x] A fixed workflow with a model inside one step.
- [ ] A ReAct loop because the application uses both a model and a tool.
- [ ] A multi-agent system because the classification and reply use two model calls.
> The application defines the branch and the next step on error. The model supplies one value used by a transition in that workflow.
