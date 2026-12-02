## config-p1

`config.json` describes the architecture and checkpoint context settings. Tokenizer files define tokenization and conversation formatting. `generation_config.json` supplies generation defaults. Server settings control the loaded runtime and its limits; request parameters control a particular generation.

## config-task

**Try it:** find the field behind the number of KV heads, the runtime context limit and the output limit. Select a line to see its meaning. Then make the input plus requested output fit the runtime limit.

## config-note

Architectural fields must agree with the saved weight shapes. The KV-memory calculation uses the inspected Qwen checkpoint and FP16 K/V. Runtime controls here change the configuration example and its budget. They do not load a model. The launch commands illustrate vLLM and Ollama configuration; Ollama `TEMPLATE` uses Go syntax.

## config-read-hint

Full document. Underlined fields can be selected in **Explore freely**; the walkthrough highlights one field at a time.

## config-origin-architecture

**From the checkpoint · `config.json`**

## config-purpose-architecture

Downloaded with the model. Describes the architecture and context settings used to interpret its saved weights.

## config-origin-tokenizer

**From the checkpoint · `tokenizer_config.json` → `chat_template`**

## config-purpose-tokenizer

The full Jinja value stored in the tokenizer configuration. The tokenizer uses it to serialize chat messages; tokenizer vocabulary files map the resulting text to token IDs.

## config-origin-generation

**From the checkpoint · `generation_config.json`**

## config-purpose-generation

Saved generation defaults. The runtime and individual requests can override them. This document contains the checkpoint values.

## config-origin-server

**Written by us · terminal command or `serve.sh`**

## config-purpose-server

Run after installing vLLM. Loads the named checkpoint, starts the API server and sets runtime limits. This example uses vLLM generation defaults; the example request sets `max_tokens` and `temperature` separately.

## config-origin-ollama

**Written by us · `Modelfile`**

## config-purpose-ollama

A recipe based on the Ollama model named by `FROM`. Save it as `Modelfile`, then run `ollama create support-demo -f Modelfile`. Inspect the inherited template with `ollama show --modelfile support-demo`.

## config-source-checkpoint

[Open the checkpoint file]({url})

## config-source-server

[vLLM server documentation](https://docs.vllm.ai/en/latest/serving/openai_compatible_server/)

## config-source-ollama

[Ollama Modelfile reference](https://docs.ollama.com/modelfile)
