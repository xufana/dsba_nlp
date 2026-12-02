# practice · Choose a method and a dataset

## practice-intro

**Bet:** you have a limited annotation budget and a quality target. Would you keep the model, train a head, use LoRA, or use full FT? Choose a model scenario, a source of training examples, and a budget. Commit to a method before opening the results.

## practice-provenance

**All curves in this lab are authored teaching scenarios.** No BERT or GPT model was trained to obtain them. The cost column uses arbitrary training-budget units; it does not report time or GPU memory. The curves illustrate possible outcomes to practise decision-making. They do not estimate how much data a real task needs.

## practice-same

**Same use.** Training and evaluation examples cover the intended use. The encoder-style scenario has a supervised head baseline; the instruction-tuned decoder scenario also has a prompting baseline, which needs no weight updates.

## practice-new

**New use, covered by training data.** The evaluation distribution changed, and the annotation budget buys examples from this new use. Compare how each method benefits from those examples.

## practice-uncovered

**New use, old training data.** The evaluation distribution changed, but every additional annotation comes from the old source. More examples of that source need not repair errors in the missing region. Change the data source before assuming that a bigger update will help.

## practice-result

At this budget, **{method}** is the lowest-cost candidate reaching the target in this synthetic scenario. In a real experiment, also check uncertainty, important subgroups and regressions on the original use.

## practice-none

**No candidate reaches the target at this budget.** Compare a larger representative sample, better coverage of the failing cases, or another base model. The available curves do not justify choosing a method that misses the requirement.

## practice-task

**Your task:** reach the quality target using the least training budget. Record the chosen source, number of examples and method. Then change only the data source: does the recommendation survive? Explain what evidence you would need before applying it to a real task.

## practice-live

The notebook includes an **optional real experiment**: train one FT/LoRA pair on a chosen subset of SST-2 or IMDb and evaluate on held-out examples from both sources. Repeat with a larger subset if time allows. Keep split, seed, token limit and training budget fixed across methods. These student runs are separate from the synthetic curves shown here.

## practice-research

Published evidence also varies by setting. Chen et al. (2022) found that LoRA, adapters and BitFit could outperform full FT on their low-resource tasks, while full FT performed better in their high-resource settings. Their resource bands describe their experiments; they are not minimum-data requirements for those methods.
