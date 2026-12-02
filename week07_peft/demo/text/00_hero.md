# hero · One model, five ways to teach it

## lede

In week 4 we froze BERT and turned one dial: the head only, the top blocks, everything. Today we first decide whether adaptation is needed, then compare updating the body with training something small next to it — a prompt, an adapter, a pair of thin matrices.

## hero-p1

In this workshop, we will attempt to fine-tune the GPT2-small model for the task of sentiment analysis using various PEFT methods: LoRA, prompt tuning, and PEFT + LP-FT. To evaluate the quality of fine-tuning, we will use one of the GLUE benchmark datasets, SST-2 (Stanford Sentiment Treebank): sentences with movie reviews that need to be classified as positive or negative.

## hero-p2

**The question for today:** how few parameters does a 124M model need to move to learn a new task — what does moving fewer of them actually save, and what evidence would justify adapting a model to your own task?

## hero-note

Accuracies, parameter counts and speeds are the autumn-2025 run of this notebook ({device}, {steps} steps per stage, batches of {batch} sentences, {n_valid} validation sentences). Panels marked <span class="illus">illustrative</span> are drawn from a similar distribution, not measured. Tables from papers name their table.
