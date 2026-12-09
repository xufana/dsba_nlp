## calendar-intro

**Start from a failure the evaluation should catch.** If the calendar assistant invents a meeting to move, generate cases with and without that meeting in the fixture. The program can compute the expected decision before any wording is generated.

## bet-calendar

Should it act, ask for a missing fact, or request confirmation? Try moving the meeting with and without a meeting with Anya in the calendar.

## calendar-note

The fixture freezes today's date, timezone, lunch and existing events. The template renders the chosen slots. The expected action comes from the slots and the fixture, including when a second independent request can still be carried out.

## bet-calendar-mutation

Can we keep the original expected action after this change?

## method-map

### Choose the generation method from what you have

| Starting point | Generation method | What to verify |
|---|---|---|
| Contract and state fixture | Enumerate or sample tuples, then render with templates or model paraphrases. | Replay the expected action and check that the text preserves the slots. |
| Checked cases | Mutate typos, style, relative dates or the assumptions behind the request. | Recompute the gold result when the intent or fixture changes. Split by seed family. |
| Too little language variation | Sample attributes such as writing style, query type and missing information. Give each tuple to the LLM to render. | Count covered cells and duplicates. Compare a sample to real queries. |
| Documents | Generate questions anchored to one or more passages. | Retain source IDs and check both answer support and naturalness of the question. |
| Training seeds or transcripts | Expand seed instructions, or infer tasks from observed text (instruction backtranslation). | Check the task and output together and screen for holdout overlap. |
| Executable tasks with verified answers | Sample and filter solutions for SFT, or perturb a known-good answer to get a preference pair. | Execute or validate each answer and track which candidate families were selected. |

Save the generator settings, fixture, source and group ID. Measure candidate yield after each check. For evaluation, use a holdout grouped by seed and report real and synthetic performance where those populations are available.

## synth-p1

Start with the cases you want to cover. Here the axes are product, days since delivery, and receipt.

1. **Template sampling:** choose slots with a seeded RNG. Draw independently with replacement for a cheap baseline, or enumerate cells and allocate examples to each cell. Render each row with a template.
2. **Seed mutation:** rewrite a checked case while keeping the slots, or change one meaningful fact and recompute the expected answer. Keep the parent identifier. Put variants of a parent in the same split.
3. **Direct or guided LLM generation:** a direct prompt asks for realistic requests. A guided prompt takes one target tuple and one style. In the runnable variant we prefill the facts and let the model continue the request. This preserves the initial slots and narrows where variation can occur.

## bet-synth

At the same candidate budget, which method covers more combinations? Could it also have more repeated phrasings?

## synth-caption

Each cell counts requests that passed the slot check for that product, days and receipt combination. “Repeated” counts extra requests with the same lower-cased word sequence. Trigrams count surface variation across slot-checked requests. Inspect the first guided candidate to see what a manual review found.

## bet-mutation

Which change keeps the expected answer? Pick a mutation and check the result.

## synth-p2

Use a seed for case selection, ordering and local sampling. Record the candidate budget, exact prompts, model revision, generation arguments, validator version, raw outputs and parent IDs. A hosted model can change independently of your seed. Replaying a saved output artifact reproduces what was evaluated.

**Exercise:** choose one missing or rejected cell from the direct or guided run. Change only the generation prompt or the slot allocation, regenerate, and report how many accepted variants you gained. Hold out source groups before prompting or mutating.
