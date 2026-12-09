## comparison

**Change delegation and hold the evaluation fixed.** Run the same tasks against a solo agent and a lead with subagents. Keep the model revision, tool semantics, data, fault schedule, scorer and total per-task budget fixed. Reset the shop before each run. Give both configurations access to the same underlying evidence. Record the task ID, configuration and attempt ID.

Predefine success and report the paired difference by task. Also compare elapsed time, total tokens and unnecessary tool calls. A lower lead token count can come with higher total tokens across the tree. A comparison that also changes the worker model measures the combined configuration.

## reliability-bet

You can check every attempt automatically and keep a successful result. Which score answers that question? Which score asks for every attempt in the group to succeed?

## reliability

**pass@k** is the chance that at least one of the selected attempts passes. **pass^k** is the chance that all pass. For the saved examples, count equally likely subsets of size *k* within each task, then average the task scores. Each subset draws attempts without replacement. For a live experiment, collect repeated runs under each configuration and keep task-level uncertainty in the comparison.

## score-note

A pass here requires the expected return state, the required procedure and a completed reply. The score for the status question also checks the expected status phrase. The scripted attempts show how the metrics behave. A claim about the effect of delegation would require the paired experiment.

## end

**Design it.** One extra policy lookup is slow and occasionally times out. Decide when to start it, what evidence it must return, and how the lead should finish at its deadline. Specify one outcome check, one trajectory check and one resource metric. Sketch the paired experiment that would justify the change.

## reliability-curve

Move the success probability slider, then inspect different attempt counts. The blue curve gives the chance that at least one attempt passes. The orange curve gives the chance that all attempts pass.

## curve-assumption

The curves assume independent attempts with the same per-attempt success probability *p*. Under that assumption, pass@k is (1-(1-p)^k) and pass^k is (p^k). Shared tool outages can make attempts dependent. The next exercise computes the scores directly from saved outcomes.
