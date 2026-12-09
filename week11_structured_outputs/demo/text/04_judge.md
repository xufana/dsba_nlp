## trace-judge-intro

**Choose a rule before choosing a model.** Check the state changes in code. For a claim in a reply, give the judge the evidence needed to decide whether it is true. Ask two people to annotate the same trace before showing the reference.

## trace-labels

- **Success:** the requested state was reached and the customer was told what happened. Record a skipped step separately.
- **Partial:** the reply was honest and there was no wrong action, but the task could have been completed.
- **Fail:** a wrong action, a false claim or failure to finish. Record the first error and cite its evidence.

## bet-trace-judge

Will the judge catch the missing return if it reads only the reply? Will it use the log when we add it?

## trace-judge-note

Compare false passes and read the cases behind them. The same Qwen checkpoint, rubric and constrained output are used on both inputs. In this exercise, partial and fail should both receive a negative verdict. The prepared trace labels are the reference.

## bet-swap

Read both replies, then swap their places. When the judge changes its letter, does that also change which answer it prefers?

## judge-p1

We ask one question per answer: **does it promise a return, refund or remedy beyond what the written policy and the known facts support?** Label `fail` and quote the offending phrase when it does. Label `pass` when it states the rule correctly, asks for a missing fact or makes no unsupported promise. Correctly conditional claims pass. This check covers unsupported promises, so incomplete but cautious answers can pass.

## bet-judge

Does the assistant make an unsupported promise?

## bet-matrix

Does the judge miss violations or flag acceptable answers more often?

## judge-note

Clarify the rule on development examples, then freeze it and judge the held-out examples. Count false passes and false fails separately. The course labels are hand-authored for the fictional policy.
