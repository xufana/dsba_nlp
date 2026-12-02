# decision · Do we need tuning?

## decision-intro

**You have a pretrained model and your own task.** Define the required output, collect examples of real inputs, and set a quality target on a held-out set. Then test what the model can already do. Two separate decisions follow: **whether to adapt it**, and **which parameters to update**.

## decision-distributions

**Task: read a movie review and output Recommend or Skip.** These are invented reviews with explicit teaching labels. Compare the familiar reviews on the left with the incoming reviews on the right. Each row is a text you can read.

## decision-rule

**The teaching model reads only the highlighted opinion word.** `good` or `great` → Recommend; `bad`, `boring`, `average` or `okay` → Skip. The model discards the rest of the sentence, including `not`. Its head receives only a positive, negative or neutral word feature. This is a hand-written rule used to make its errors inspectable.

## decision-bet

Click the incoming reviews you expect the old model to get wrong, or choose “No errors expected”. Then open the predictions and labels.

## decision-caution

The bars describe properties of the reviews. Decide whether adaptation is needed by checking predictions against labels for the intended use. Check important subgroups as well as the overall score.

## distribution-style

**Longer reviews, same answers.** The additional sentences contain background about watching the film. The opinion word and the required answer stay the same. The length distribution changed, while the old model still gets {correct} of {n} incoming reviews right. A visible input shift alone does not justify retraining.

## distribution-labels

**Same texts, a new labelling rule.** The old policy skips neutral reviews. The new policy recommends neutral reviews too, so “An average film” and “The film is okay” now need another answer. Agree on the policy before updating labels or the head. The old-reference score still uses the old policy; comparing the two policies as if they were the same task would be misleading.

## distribution-coverage

**The familiar set had no negated reviews.** Compare “A good film” with “Not a good film”: the model retains the same word feature, but the desired answers differ. A new head receives that same feature for both texts. It can change which group it gets right, but cannot distinguish the pair. Collect representative negated examples and compare representations that preserve this distinction.

## distribution-first

Read the examples and mark possible errors. The answers stay hidden until you open them. Bars compare review length or the presence of “not”; they describe the input texts.

## distribution-bars

What changed in the input texts?

## distribution-action

Now choose the next step for this task.

## distribution-keep

Keep the model if a representative evaluation meets your quality target. In this teaching case the longer reviews introduce no new errors.

## distribution-policy

First agree on whether neutral reviews should be recommended. Update the training and evaluation labels consistently; then test a new head against the agreed task.

## distribution-data

Collect and label negated reviews, inspect the retained representation, and compare adaptation methods. A head cannot give different answers to inputs that the representation maps to the same feature.

## distribution-action-miss

Check the concrete failure first. {reason}

## distribution-reason-style

The longer reviews are still classified correctly. This example supplies no observed error for a new training run to fix.

## distribution-reason-labels

The expected answer changed for neutral reviews. The labelling policy must be agreed before choosing the update.

## distribution-reason-coverage

The word feature merges a review with its negated counterpart. Refitting the head on these labels can trade one set of errors for another; it cannot separate identical features.

## distribution-head

The new head chooses the most frequent target label for each retained word feature. On the incoming reviews its accuracy is {target}; on the old reference, {source}. In the negation case, compare the identical retained features and their conflicting expected answers.

## distribution-collision

The head receives the same feature for these texts. Which information must a representation preserve to distinguish them?

## decision-models

**What is already trained?** A base encoder supplies representations; a new classifier needs a mapping to your labels. An instruction-tuned decoder already supplies an interface for asking many tasks in words. The checkpoint and required output matter alongside the architecture.

## decision-bert

**Base BERT → your labels.** For “not a good film”, the task needs a sentiment label; masked-token pretraining did not train your classification head. Start with a frozen encoder and a supervised head. Compare LoRA and full FT on the same held-out set if that baseline misses the target. For NER, the required output is one label per token instead.

## decision-classifier

**A trained BERT classifier → new inputs.** The task head already exists. Evaluate it on the incoming data first. If quality is sufficient, there is no demonstrated need to retrain. If errors concentrate in a new subgroup, collect examples of that subgroup and compare adaptation methods there and on the original use.

## decision-instruct

**An instruction-tuned decoder → a describable task.** For sentiment, try an instruction with label definitions and a few examples. Measure label accuracy, format failures and inference cost. If it meets the requirement, stop. If a recurring failure remains, compare SFT on curated examples against that prompting baseline. SFT can use LoRA or full FT.

## decision-base

**A base decoder → an assistant.** Continuing “The review says…” and answering a user's instruction are different behaviours. Compare an existing instruction-tuned checkpoint before building a new instruction-tuning dataset. Domain text, examples of desired answers, and preference judgements provide different training signals.

## decision-takeaway

There is no architecture-wide percentage of tasks that “need full FT”. The question is whether a candidate reaches **your quality target at an acceptable cost**. The data-budget lab below lets you practise that decision under several explicitly synthetic scenarios.


## checkpoint-bert-context

Pretrained text representations

## checkpoint-bert-example

“not a good film” → **Negative**

## checkpoint-bert-first

**Train a task head.**

Freeze BERT; learn the mapping to your labels.

## checkpoint-bert-check

**Measure held-out quality.**

Use examples from the intended task.

## checkpoint-bert-next

**Compare LoRA and full FT.**

Keep the same split and quality target.

## checkpoint-classifier-context

Your classification labels

## checkpoint-classifier-example

An incoming review → **your sentiment label**

## checkpoint-classifier-first

**Run the existing classifier.**

Collect labelled examples of the new inputs.

## checkpoint-classifier-check

**Find the failing groups.**

Check overall quality and important subgroups.

## checkpoint-classifier-next

**Adapt on relevant examples.**

Compare updates; recheck both old and new uses.

## checkpoint-instruct-context

Following instructions and generating answers

## checkpoint-instruct-example

“Classify: not a good film” → **Negative**

## checkpoint-instruct-first

**Try a prompt with examples.**

Define the task, labels and required format.

## checkpoint-instruct-check

**Check quality, format and cost.**

If the baseline meets the target, keep it.

## checkpoint-instruct-next

**Compare SFT with the prompt.**

Train on curated answers using LoRA or full FT.

## checkpoint-base-context

Continuing text

## checkpoint-base-example

“Explain this review’s sentiment” → **an answer to the instruction**

## checkpoint-base-first

**Try an instruct checkpoint.**

Choose one that already supports the desired interface.

## checkpoint-base-check

**Test the actual task.**

Measure answer quality and the required format.

## checkpoint-base-next

**Choose the missing training signal.**

Domain text, desired answers or preferences.
