# cases · What authors actually tuned

## cases-intro

**Start from a failure you can evaluate.** These model authors describe different targets and training signals. SFT names learning from desired answers; LoRA and full FT describe which weights are updated. A published SFT stage alone does not tell us which parameter strategy was used.

## cases-tbank

**{name}, based on {base}.** The authors report instruction midtraining on {tokens} tokens, SFT on about {examples} examples, then {experts} specialised GRPO models for general tasks, instruction following and tool calling. They combine the weights with SLERP and apply a final polishing stage. The release article is dated {date}.

## cases-tbank-data

For tool calling, SFT on the initially selected open datasets did not improve BFCL. The authors found those examples too simple and generated richer tool sets and multi-step dialogues. This is a concrete reason to change **data coverage** before treating the parameter-update method as the only lever. The article describes a larger training recipe; the final model's gains cannot be assigned to this data change alone.

## cases-tbank-question

The model passes simple single-call examples but fails multi-step tool use. What would you test next?

## cases-tbank-answer

Evaluate representative multi-step cases and improve their coverage in training data. More copies of simple examples do not add the missing scenarios. This diagnosis still needs an experiment: it does not prove that changing data alone is sufficient.

## cases-saiga

**{name}.** The author identifies {base} as the starting checkpoint and publishes separate SFT and preference-training configurations. The lineage is Gemma → instruction-tuned Gemma → an abliterated derivative → Saiga. Abliteration is an additional modification of the starting model, separate from Saiga's SFT stage. This is adaptation of an already instruction-tuned model, not pretraining an assistant from scratch.

## cases-saiga-note

Compare the desired answers and preferences with what the starting checkpoint already does. The model card links the training configurations; it does not provide a controlled LoRA-versus-full-FT comparison. It therefore cannot establish which strategy would work best for your task.

## cases-stage-note

The next seminar examines SFT and preference/RL objectives. Here, read each recipe as **starting model → desired behaviour → training data and signal → evaluation**.
