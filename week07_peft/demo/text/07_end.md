# end · The scoreboard

## end-p1

Five ways on GPT-2 and SST-2. Each training stage used one thousand steps; LP→FT includes the earlier probing stage as well as its FT stage.

## bet-board

Sort the five methods by validation accuracy, best first.

## bet-lpft

LP-FT against plain fine-tuning?

## board-note

The bars are ±1 standard error of an accuracy on {n} sentences — about {se} points. The observed differences between fine-tuning, LoRA and LP-FT are small relative to these bars: LoRA gets there moving {lora_pct} of the parameters. This single ID validation comparison does not establish equivalence or test Kumar et al.'s OOD mechanism. Learning rates differ (2e-6 for full fine-tuning, 1e-4 for LoRA), so the comparison is not one knob.

## gpt3-p1

The same comparison at 175B, from the LoRA paper. Read the parameter column against the accuracy columns.

## end-p2

**Head or body.** Probing keeps the features and loses accuracy; fine-tuning gains accuracy and can distort the features; LP-FT does the head first.

**What to train.** A prompt, an adapter, the biases, or a low-rank update next to the frozen weights. LoRA wins on the combination: few parameters, no extra latency once merged, a tie with full fine-tuning.

**What it saves.** Not time per step — memory and storage. That is what makes fine-tuning a 7B model a notebook exercise, which is where week 8 starts.

## end-refs

* Hu et al. (2021). [*LoRA: Low-Rank Adaptation of Large Language Models.*](https://arxiv.org/abs/2106.09685) ICLR 2022.
* Lester, Al-Rfou, Constant (2021). [*The Power of Scale for Parameter-Efficient Prompt Tuning.*](https://arxiv.org/abs/2104.08691) EMNLP 2021.
* Houlsby et al. (2019). [*Parameter-Efficient Transfer Learning for NLP.*](https://arxiv.org/abs/1902.00751) ICML 2019. — adapters.
* Ben Zaken, Ravfogel, Goldberg (2021). [*BitFit: Simple Parameter-efficient Fine-tuning for Transformer-based Masked Language-models.*](https://arxiv.org/abs/2106.10199) ACL 2022.
* Kumar et al. (2022). [*Fine-Tuning can Distort Pretrained Features and Underperform Out-of-Distribution.*](https://arxiv.org/abs/2202.10054) ICLR 2022. — LP-FT.
* Aghajanyan, Zettlemoyer, Gupta (2020). [*Intrinsic Dimensionality Explains the Effectiveness of Language Model Fine-Tuning.*](https://arxiv.org/abs/2012.13255) ACL 2021.
* Dettmers et al. (2023). [*QLoRA: Efficient Finetuning of Quantized LLMs.*](https://arxiv.org/abs/2305.14314) NeurIPS 2023.
* Socher et al. (2013). [*Recursive Deep Models for Semantic Compositionality Over a Sentiment Treebank.*](https://aclanthology.org/D13-1170/) EMNLP 2013. — the source of SST-2; not on arXiv.
* Wang et al. (2018). [*GLUE: A Multi-Task Benchmark and Analysis Platform for Natural Language Understanding.*](https://arxiv.org/abs/1804.07461) ICLR 2019.

* Chen et al. (2022). [*Revisiting Parameter-Efficient Tuning: Are We Really There Yet?*](https://aclanthology.org/2022.emnlp-main.168/) EMNLP 2022. — data regimes and evaluation stability.
* Devlin et al. (2019). [*BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding.*](https://aclanthology.org/N19-1423/) NAACL 2019.
* Qwen Team (2024). [*Qwen2.5-7B-Instruct model card.*](https://huggingface.co/Qwen/Qwen2.5-7B-Instruct) Hugging Face. — instruction-tuned baseline.
* T-Tech (2025). [*T-pro-it-2.1 model card.*](https://huggingface.co/t-tech/T-pro-it-2.1) Hugging Face.
* Potapov and the T-bank ML team (2025). [*Обновление T-Pro 2.1: как мы улучшили Instruction Following и Tool Calling.*](https://habr.com/ru/companies/tbank/articles/979650/) T-bank engineering blog.
* Gusev (2025). [*Saiga/Gemma3 12B model card.*](https://huggingface.co/IlyaGusev/saiga_gemma3_12b) Hugging Face.
