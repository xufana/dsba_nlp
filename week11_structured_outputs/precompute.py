"""Regenerate the saved Qwen judge and synthetic queries on CPU or Colab."""

import argparse
import json
import os

from export_demo_data import HERE, notebook_namespace

MODEL = "Qwen/Qwen2.5-0.5B-Instruct"
REVISION = "7ae557604adf67be50417f59c2c2f167def9a775"
SEED = 11
BATCH_SIZE = 3


def chunks(rows):
    for offset in range(0, len(rows), BATCH_SIZE):
        yield rows[offset : offset + BATCH_SIZE]


def main(device, local_files_only):
    import torch
    from transformers import AutoModelForCausalLM, AutoTokenizer

    torch.set_num_threads(2)
    ns = notebook_namespace()
    settings = {"revision": REVISION, "local_files_only": local_files_only}
    print(f"Loading {MODEL} @ {REVISION} on {device}", flush=True)
    tokenizer = AutoTokenizer.from_pretrained(MODEL, padding_side="left", **settings)
    dtype = torch.float32 if device == "cpu" else torch.float16
    model = (
        AutoModelForCausalLM.from_pretrained(MODEL, dtype=dtype, **settings)
        .to(device)
        .eval()
    )
    stop_ids = model.generation_config.eos_token_id
    eos = stop_ids[0] if isinstance(stop_ids, list) else stop_ids

    def token_paths(field, choices):
        return [
            tuple(
                tokenizer.encode(
                    json.dumps({field: choice}, separators=(",", ":")),
                    add_special_tokens=False,
                )
            )
            + (eos,)
            for choice in choices
        ]

    verdict_paths = token_paths("verdict", ("pass", "fail"))

    def generate(messages, budget, paths=None, sampling=False, prefilled=False):
        text = [
            tokenizer.apply_chat_template(
                m,
                tokenize=False,
                add_generation_prompt=not prefilled,
                continue_final_message=prefilled,
            )
            for m in messages
        ]
        batch = tokenizer(
            text, return_tensors="pt", padding=True, add_special_tokens=False
        ).to(device)
        input_width = batch.input_ids.shape[1]

        def prefix_allowed_tokens(batch_id, token_ids):
            prefix = token_ids[input_width:].tolist()
            return ns["allowed_next"](prefix, paths)

        sample_args = (
            {"temperature": 0.85, "top_p": 0.92}
            if sampling
            else {
                "temperature": None,
                "top_p": None,
                "top_k": None,
            }
        )
        with torch.inference_mode():
            generated = model.generate(
                **batch,
                max_new_tokens=budget,
                do_sample=sampling,
                **sample_args,
                pad_token_id=tokenizer.pad_token_id,
                prefix_allowed_tokens_fn=prefix_allowed_tokens if paths else None,
            )
        return tokenizer.batch_decode(
            generated[:, input_width:], skip_special_tokens=True
        )

    judge_rows = []
    for split, cases in ns["JUDGE_CASES"].items():
        for version in ns["RUBRIC"]:
            for constrained in (False, True):
                mode = "constrained" if constrained else "prompt only"
                for batch in chunks(cases):
                    messages = [ns["judge_messages"](case, version) for case in batch]
                    outputs = generate(
                        messages, 32, paths=verdict_paths if constrained else None
                    )
                    for case, raw in zip(batch, outputs, strict=True):
                        judge_rows.append(
                            {
                                "id": case.id,
                                "version": version,
                                "mode": mode,
                                "messages": ns["judge_messages"](case, version),
                                "raw": raw,
                            }
                        )
                    print(
                        f"{split} {version} {mode}: {len(judge_rows)} judge records",
                        flush=True,
                    )

    trace_judge = []
    for mode in ("text", "trace", "padded"):
        cases = [
            trace
            for trace in ns["TRACES"].values()
            if mode != "padded" or trace["answer"]
        ]
        for batch in chunks(cases):
            messages = [ns["trace_judge_messages"](trace, mode) for trace in batch]
            outputs = generate(messages, 32, paths=verdict_paths)
            trace_judge.extend(
                {"id": trace["id"], "mode": mode, "messages": prompt, "raw": raw}
                for trace, prompt, raw in zip(batch, messages, outputs, strict=True)
            )
        print(f"Source transcripts, {mode}: {len(cases)} verdicts", flush=True)

    first, second = (ns["TRACES"][key] for key in ("T01-v1-r2", "T01-v1-r3"))
    pairs = [(first, second), (second, first)]
    pair_messages = [ns["pairwise_messages"](a, b) for a, b in pairs]
    pair_outputs = generate(pair_messages, 32, paths=token_paths("winner", ("A", "B")))
    pairwise = [
        {"a": a["id"], "b": b["id"], "messages": prompt, "raw": raw}
        for (a, b), prompt, raw in zip(pairs, pair_messages, pair_outputs, strict=True)
    ]

    synthetic_rows = []
    plan = ns["plan_cases"](SEED, len(ns["CELLS"]), True)
    for source in ("direct LLM", "guided LLM"):
        guided = source == "guided LLM"
        torch.manual_seed(SEED)
        for batch in chunks(plan):
            messages = [
                ns["generator_messages"](row if guided else None) for row in batch
            ]
            outputs = generate(messages, 48, sampling=True, prefilled=guided)
            for row, raw, prompt in zip(batch, outputs, messages, strict=True):
                target = row["slots"] if guided else None
                group = row["id"] if guided else f"direct-{row['id']}"
                text = prompt[-1]["content"] + raw if guided else raw
                record = ns["candidate"](text.strip(), source, group, target)
                synthetic_rows.append(
                    {
                        **record,
                        "messages": prompt,
                        "raw": raw,
                        "style": row["style"] if guided else None,
                    }
                )
            print(f"{source}: {len(synthetic_rows)} generation records", flush=True)

    artifact = {
        "model": MODEL,
        "revision": REVISION,
        "seed": SEED,
        "device": device,
        "dtype": str(dtype),
        "batch_size": BATCH_SIZE,
        "torch": torch.__version__,
        "transformers": __import__("transformers").__version__,
        "decoding": "Greedy judge, 32 new tokens. Synthetic generation: temperature 0.85, "
        "top-p 0.92, 48 new tokens, seed 11 per method.",
        "synthetic_code_sha256": ns["sha256"](
            next(
                "".join(cell["source"]).encode()
                for cell in json.loads((HERE / f"{HERE.name}.ipynb").read_text())[
                    "cells"
                ]
                if "".join(cell["source"]).startswith("# --- notebook: synthetic ---\n")
            )
        ).hexdigest(),
        "judge": judge_rows,
        "trace_judge": trace_judge,
        "pairwise": pairwise,
        "synthetic": synthetic_rows,
    }
    out = HERE / "artifacts" / "local_runs.json"
    temporary = out.with_suffix(".tmp")
    temporary.write_text(json.dumps(artifact, ensure_ascii=False, indent=1) + "\n")
    os.replace(temporary, out)
    print(out, flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--device", default="cpu", choices=("cpu", "cuda"))
    parser.add_argument("--local-files-only", action="store_true")
    args = parser.parse_args()
    main(args.device, args.local_files_only)
