# probe · Head or body

## probe-p1

A pretrained model supplies features; a task head maps them to the required output. **Linear probing (LP)** trains the head while freezing the body. **Full fine-tuning (FT)** updates both. **LP→FT** trains the head first, then unfreezes the body. PEFT methods such as LoRA restrict the trainable update; the next blocks show how.

## probe-p2

Why train the head first? When a new head and the body change together, fitting the task can distort useful pretrained features. Kumar et al. studied the resulting loss of out-of-distribution quality when the pretrained features are good and the distribution shift is large. LP→FT reduced that distortion in their experiments. It is a strategy to test under these conditions.

## toy-p1

**A two-weight teaching model.** The body computes $z = b x_1 + x_2$, the head predicts $v z$, and the desired answer is $x_1 + x_2$. Training examples lie on the horizontal axis; OOD examples lie on the vertical axis. The vertical coefficient is a fixed part of this two-parameter model. We start with a useful positive body weight and a deliberately negative head to expose one possible failure.

## toy-objective

The rings show equal values of the training objective: squared prediction error plus weight regularisation. Its axes are **head weight** $v$ and **body weight** $b$. The arrow shows the permitted downhill direction: during LP the body is frozen. Both methods get the same total number of gradient steps; the LP stage is included in LP→FT's budget.

## bet-toy

Both paths can fit the training examples. Must they also predict the OOD examples equally well?

## toy-note

**Two training minima, different OOD behaviour.** At both minima the head–body product is positive, so the horizontal training examples are fitted. OOD predictions depend on the head's sign because their horizontal coordinate is zero. The negative branch gets them wrong. LP first fixes the head while preserving the body, and FT then follows the positive branch. The minima have equal objective values; this example does not attribute the OOD failure to a worse training minimum. Change the head's initial sign to see why the outcome is not universal.

## kumar-caption

Image experiments from Kumar et al. (2022), averaged over the ID and OOD datasets listed in their Tables 1–2. These are published results, separate from the teaching model above.

## kumar-note

Full FT exceeds LP by {id_gap} points ID and trails it by {ood_gap} points OOD in these averages. LP→FT performs best on average in both. These results concern image datasets with distribution shifts; they do not establish a universal ranking for NLP tasks.
