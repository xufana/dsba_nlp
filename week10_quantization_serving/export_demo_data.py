"""Собирает данные страницы и эталоны из определений ноутбука без загрузки весов.

При первом экспорте --tokenize-local вычисляет токены сохранённых примеров
локальными токенизаторами. Следующие экспорты читают сохранённый результат.
"""

import argparse
import hashlib
import json
import math
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
ARTIFACTS = HERE / "artifacts"


def read(name):
    return json.loads((ARTIFACTS / name).read_text())


def write(name, data):
    (ARTIFACTS / name).write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n")


def definitions():
    notebook = json.loads((HERE / "week10_quantization_serving.ipynb").read_text())
    scope = {"np": np, "math": math}
    for cell in notebook["cells"]:
        source = "".join(cell["source"])
        if cell["cell_type"] == "code" and source.startswith("# --- notebook:"):
            exec(compile(source, "notebook-definition", "exec"), scope)
    return scope


TEACHING = {
    "qwen25": r"""{%- if messages[0]['role'] != 'system' %}
{{- '<|im_start|>system\nYou are Qwen, created by Alibaba Cloud. You are a helpful assistant.<|im_end|>\n' }}
{%- endif %}
{%- for message in messages %}
{{- '<|im_start|>' + message['role'] + '\n' + message['content'] + '<|im_end|>\n' }}
{%- endfor %}
{%- if add_generation_prompt %}
{{- '<|im_start|>assistant\n' }}
{%- endif %}""",
    "llama": r"""{{- bos_token }}
{%- set body = messages %}
{%- set system = '' %}
{%- if messages[0]['role'] == 'system' %}
{%- set system = messages[0]['content'] | trim %}
{%- set body = messages[1:] %}
{%- endif %}
{{- '<|start_header_id|>system<|end_header_id|>\n\nCutting Knowledge Date: December 2023\nToday Date: 26 Jul 2024\n\n' + system + '<|eot_id|>' }}
{%- for message in body %}
{{- '<|start_header_id|>' + message['role'] + '<|end_header_id|>\n\n' + (message['content'] | trim) + '<|eot_id|>' }}
{%- endfor %}
{%- if add_generation_prompt %}
{{- '<|start_header_id|>assistant<|end_header_id|>\n\n' }}
{%- endif %}""",
    "mistral": r"""{{- bos_token }}
{%- set body = messages %}
{%- set system = '' %}
{%- if messages[0]['role'] == 'system' %}
{%- set system = messages[0]['content'] %}
{%- set body = messages[1:] %}
{%- endif %}
{%- for message in body %}
{%- if message['role'] == 'user' %}
{{- ' [INST] ' }}
{%- if loop.first and system %}{{- system + '\n\n' }}{%- endif %}
{{- message['content'] + ' [/INST]' }}
{%- if not loop.last %}{{- ' ' }}{%- endif %}
{%- elif message['role'] == 'assistant' %}
{{- message['content'] + eos_token }}
{%- endif %}
{%- endfor %}""",
    "qwen3": r"""{%- for message in messages %}
{{- '<|im_start|>' + message['role'] + '\n' + message['content'] + '<|im_end|>\n' }}
{%- endfor %}
{%- if add_generation_prompt %}
{{- '<|im_start|>assistant\n' }}
{%- if not enable_thinking %}{{- '<think>\n\n</think>\n\n' }}{%- endif %}
{%- endif %}""",
}

BRANCH_TEMPLATE = r"""{%- for message in messages %}
{%- if message['role'] == 'user' %}
{{- '[INST]' + message['content'] + '[/INST]' }}
{%- elif message['role'] == 'assistant' %}
{{- message['content'] + eos_token }}
{%- elif message['role'] == 'system' %}
{{- '[SYSTEM_PROMPT]' + message['content'] + '[/SYSTEM_PROMPT]' }}
{%- else %}
{{- raise_exception('Unsupported role in this text-only core') }}
{%- endif %}
{%- endfor %}"""


def build(tokenize_local=False):
    scope = definitions()
    render = scope["render_template"]
    schedule = scope["schedule_requests"]
    quantize = scope["quantize_matrix"]
    cache_request = scope["cache_request"]
    sources = read("template_sources.json")
    conversations = {
        "single": {"label": "One user message", "messages": [{"role": "user", "content": "Where is order 12345?"}]},
        "history": {"label": "A follow-up", "messages": [{"role": "user", "content": "Where is order 12345?"}, {"role": "assistant", "content": "It is in transit."}, {"role": "user", "content": "When will it arrive?"}]},
        "system": {"label": "System and history", "messages": [{"role": "system", "content": "Answer support questions briefly. Use the order database for delivery dates."}, {"role": "user", "content": "Where is order 12345?"}, {"role": "assistant", "content": "It is in transit."}, {"role": "user", "content": "When will it arrive?"}]},
    }
    templates = {}
    for key, source in sources.items():
        t = {**source, "teaching": TEACHING[key], "rendered": {}}
        for case, conv in conversations.items():
            t["rendered"][case] = {}
            for variant, on, thinking in [("on", True, False), ("off", False, False), ("thinking", True, True)]:
                args = [conv["messages"], source["bos_token"], source["eos_token"], on, thinking]
                text = render(TEACHING[key], *args)
                original = render(source["original"], *args)
                if text != original:
                    raise AssertionError(f"Учебный шаблон {key}/{case}/{variant} отличается от исходного:\n{text!r}\n{original!r}")
                t["rendered"][case][variant] = text
        templates[key] = t

    current_templates = {}
    for key, source in read("current_template_sources.json").items():
        rendered = {}
        for case, conv in conversations.items():
            rendered[case] = {
                variant: render(source["original"], conv["messages"], source["bos_token"], source["eos_token"], True, thinking)
                for variant, thinking in [("on", False), ("thinking", True)]
            }
        current_templates[key] = {**source, "rendered": rendered}

    branch_cases = []
    for role, content in [("system", "Answer briefly."), ("user", "Where is order 12345?"), ("assistant", "It is in transit."), ("critic", "Check this answer.")]:
        case = {"role": role, "content": content}
        try:
            case["output"] = render(BRANCH_TEMPLATE, [{"role": role, "content": content}], "", "</s>")
        except ValueError as error:
            case["error"] = str(error)
        branch_cases.append(case)
    ministral = current_templates["ministral3"]
    assert ministral["bos_token"] + render(BRANCH_TEMPLATE, conversations["system"]["messages"], "", ministral["eos_token"]) == ministral["rendered"]["system"]["on"]

    tokenization_path = ARTIFACTS / "tokenization.json"
    if tokenize_local:
        from tokenizers import Tokenizer
        hub = Path.home() / ".cache/huggingface/hub"
        tokenized = {}
        for family in ("qwen25", "llama", "qwen3"):
            s = sources[family]
            local = hub / ("models--" + s["model"].replace("/", "--")) / "snapshots" / s["revision"] / "tokenizer.json"
            tokenizer = Tokenizer.from_file(str(local))
            texts = {text for t in templates.values() for rendered in t["rendered"].values() for text in rendered.values()}
            tokenized[family] = {}
            for text in sorted(texts):
                encoded = tokenizer.encode(text, add_special_tokens=False)
                tokenized[family][text] = {"ids": encoded.ids, "pieces": [tokenizer.decode([i], skip_special_tokens=False) for i in encoded.ids]}
            del tokenizer
        write("tokenization.json", tokenized)
    else:
        tokenized = read("tokenization.json")

    requests = [
        {"id": "A1", "user": "Alex", "arrival": 0, "prefill": 2, "output": 7, "prompt": "Where is order 12345?", "words": "Order 12345 is in transit until Friday.".split()},
        {"id": "B1", "user": "Bo", "arrival": 0, "prefill": 1, "output": 2, "prompt": "Can I return an unopened item?", "words": ["Yes,", "within 30 days."]},
        {"id": "C1", "user": "Chris", "arrival": 1, "prefill": 3, "output": 5, "prompt": "Please explain the return process.", "words": "Open a return request online.".split()},
        {"id": "A2", "user": "Alex", "arrival": 2, "prefill": 1, "output": 3, "prompt": "Can you change the delivery address?", "words": ["Contact", "the", "carrier."]},
        {"id": "D1", "user": "Dee", "arrival": 4, "prefill": 1, "output": 2, "prompt": "Do you ship internationally?", "words": ["Yes,", "we do."]},
        {"id": "B2", "user": "Bo", "arrival": 5, "prefill": 2, "output": 4, "prompt": "What is the return shipping fee?", "words": ["Return", "shipping", "is", "free."]},
    ]
    refs = {"schedule": [], "quantization": [], "cache": [], "templates": [], "axis": []}
    for bits in (2, 3, 4, 8):
        for limit in (1, 4, 8):
            scale = 2 * limit / (2 ** bits - 1)
            zero = int(np.rint(limit / scale))
            for value in (-10, -0.5, 0, 0.33, 10):
                code = int(np.clip(np.rint(value / scale) + zero, 0, 2 ** bits - 1))
                refs["axis"].append({"x": value, "bits": bits, "limit": limit,
                    "result": {"q": code, "s": scale, "z": zero, "restored": scale * (code - zero),
                               "low": -scale * zero, "high": scale * (2 ** bits - 1 - zero)}})
    for mode in ("sequential", "static", "continuous"):
        for capacity in (1, 2, 3, 4):
            for spacing in (1, 2):
                rs = [{**r, "arrival": r["arrival"] * spacing} for r in requests]
                refs["schedule"].append({"mode": mode, "capacity": capacity, "spacing": spacing, "result": schedule(rs, mode, capacity)})
    weights = [[-0.8, -0.4, -0.1, 0, 0.12, 0.31, 0.58, 0.9], [-0.7, -0.2, 0.05, 0.16, 0.27, 0.4, 0.62, 0.73], [-0.5, -0.3, -0.06, 0.09, 0.21, 0.36, 0.53, 0.81], [-0.9, -0.45, -0.15, 0.07, 0.18, 0.33, 0.64, 8.0]]
    vector = [0.2, -0.5, 0.8, 0.3, -0.7, 0.1, 0.6, 0.04]
    for bits in (2, 3, 4, 8):
        for grouping in ("tensor", "channel", "group"):
            for limit in (None, 1.0):
                r = quantize(weights, bits, grouping, clip_limit=limit)
                r["output"] = (np.array(r["restored"]) @ vector).tolist()
                refs["quantization"].append({"bits": bits, "granularity": grouping, "clip_limit": limit, "result": r})
    for w in ([[0, 0, 0, 0]], [[1, 1, 1, 1]], [[-2, -1, 0, 1]], [[-0.5, 0.5, 1.5, 2.5]]):
        refs["quantization"].append({"weights": w, "bits": 2, "granularity": "tensor", "clip_limit": None, "result": quantize(w, 2)})

    system = "Answer support questions briefly. Use the order database for delivery dates. Return only information present in the conversation."
    cases = {
        "a0": {"label": "Alex · first request", "messages": [{"role": "system", "content": system}, {"role": "user", "content": "Where is order 12345?"}]},
        "b0": {"label": "Bo · first request", "messages": [{"role": "system", "content": system}, {"role": "user", "content": "Where is order 54321?"}]},
    }
    for who, order in (("a", "12345"), ("b", "54321")):
        cases[who + "1"] = {"label": ("Alex" if who == "a" else "Bo") + " · follow-up", "messages": cases[who + "0"]["messages"] + [{"role": "assistant", "content": "Your order is in transit."}, {"role": "user", "content": "When will it arrive?"}]}
    cases["aedit"] = {"label": "Alex · changed first question", "messages": [{"role": "system", "content": system}, {"role": "user", "content": "Where is order 99999?"}, {"role": "assistant", "content": "Your order is in transit."}, {"role": "user", "content": "When will it arrive?"}]}
    cases["system"] = {"label": "Alex · changed system prompt", "messages": [{"role": "system", "content": "Always answer in French. " + system}, *cases["a1"]["messages"][1:]]}
    if tokenize_local:
        from tokenizers import Tokenizer
        s = sources["qwen25"]
        tok = Tokenizer.from_file(str(hub / ("models--" + s["model"].replace("/", "--")) / "snapshots" / s["revision"] / "tokenizer.json"))
        cache_tokens = {}
        for key, case in cases.items():
            text = render(TEACHING["qwen25"], case["messages"])
            enc = tok.encode(text, add_special_tokens=False)
            cache_tokens[key] = {"text": text, "tokens": enc.ids, "pieces": [tok.decode([i], skip_special_tokens=False) for i in enc.ids]}
        write("cache_tokens.json", cache_tokens)
        del tok
    cache_tokens = read("cache_tokens.json")
    for key, case in cases.items():
        assert cache_tokens[key]["text"] == render(TEACHING["qwen25"], case["messages"])
        case.update(cache_tokens[key])
    for capacity in (8, 12, 20):
        for sequence in (["a0", "b0", "a1", "b1", "a1", "aedit", "system"], ["a1", "a1"], ["system", "a0"]):
            blocks, steps = [], []
            for key in sequence:
                result = cache_request(blocks, cases[key]["tokens"], capacity)
                steps.append(result)
                blocks = result["blocks"]
            refs["cache"].append({"capacity": capacity, "sequence": sequence, "results": steps})
    for family, template in templates.items():
        for case in conversations:
            for variant in ("on", "off", "thinking"):
                refs["templates"].append({"family": family, "case": case, "variant": variant, "text": template["rendered"][case][variant]})
    config = sources["qwen25"]["config"]
    notebook = json.loads((HERE / "week10_quantization_serving.ipynb").read_text())
    code = {}
    for cell in notebook["cells"]:
        source = "".join(cell["source"])
        if source.startswith("# --- notebook:"):
            key = source.split("notebook: ", 1)[1].split(" ---", 1)[0]
            code[key] = source
    data = {"schema_version": 1, "meta": {"status": "mixed: exact calculations and explicitly estimated model outcomes", "date": "2026-12-02"},
            "requests": requests, "conversations": conversations, "templates": templates, "tokenization": tokenized,
            "current_templates": current_templates,
            "template_branch": {"source": BRANCH_TEMPLATE, "cases": branch_cases},
            "cache": {"block_size": 16, "cases": cases}, "model_config": config, "config_model": sources["qwen25"]["model"],
            "quantization": {"weights": weights, "input": vector, "original_output": (np.array(weights) @ vector).tolist()},
            "estimated_runs": read("estimated_runs.json"), "references": refs, "code": code,
            "generation_config": sources["qwen25"].get("generation_config", {}),
            "template_examples": {"status": "authored illustrations, not generated model outputs", "native": "Order 12345 is in transit. I need the order database to confirm the arrival date.", "foreign": "When will it arrive? Customer: Please check the delivery date.", "changed": "The order is in transit. Could you provide the order number?"}}
    write("demo_data.json", data)
    print(f"Exported {len(refs['templates'])} template, {len(refs['schedule'])} scheduler, {len(refs['quantization'])} quantization and {len(refs['cache'])} cache reference cases. Model curves: ESTIMATED.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--tokenize-local", action="store_true")
    build(parser.parse_args().tokenize_local)
