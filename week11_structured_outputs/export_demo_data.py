"""Recompute the page data from the seminar notebook and the saved local run."""

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent
NOTEBOOK = HERE / f"{HERE.name}.ipynb"
DEFINITIONS = (
    "shop",
    "format",
    "recursion",
    "api",
    "judge",
    "saved_runs",
    "synthetic",
    "synthetic_review",
    "calendar",
)


def notebook_namespace():
    cells = json.loads(NOTEBOOK.read_text())["cells"]
    sources = {
        "".join(cell["source"]).partition("\n")[0]: "".join(cell["source"])
        for cell in cells
        if cell["cell_type"] == "code"
    }
    namespace = {"__name__": "week11"}
    for name in ("setup", *DEFINITIONS):
        source = sources[f"# --- notebook: {name} ---"]
        exec(compile(source, str(NOTEBOOK), "exec"), namespace)
        if name == "setup":
            namespace.update(HERE=HERE, ARTIFACTS=HERE / "artifacts")
    return namespace


def main():
    ns = notebook_namespace()
    runs = ns["load_runs"]()
    judge_rows = runs["judge"] if runs else []
    synthetic_rows = runs["synthetic"] if runs else []
    seed_options = (11, 34, 57)
    count = len(ns["CELLS"])
    batches = {
        str(seed): {
            source: ns["template_rows"](seed, count, balanced)
            for source, balanced in (
                ("weighted templates", False),
                ("balanced templates", True),
            )
        }
        for seed in seed_options
    }
    source_cell = {"id": "boundary-1", "slots": ns["make_slots"]("shoes", 30, True)}
    trace_trials = runs.get("trace_judge", []) if runs else []
    calendar_seed = ns["calendar_case"]("create", "exact", "plain", "empty")
    data = {
        "shop": {
            "traces": [
                {**trace, "observed": ns["state_delta"](trace)}
                for trace in ns["TRACES"].values()
            ],
            "rules": ns["SHOP_RULES"],
            "categories": ns["ERROR_CATEGORIES"],
            "schema": ns["TraceReview"].model_json_schema(),
            "trials": [
                {key: row[key] for key in ("id", "mode", "raw")} for row in trace_trials
            ],
            "counts": ns["trace_trial_counts"](trace_trials) if trace_trials else {},
            "pairwise": runs.get("pairwise", []) if runs else [],
        },
        "calendar": {
            "axes": ns["CALENDAR_AXES"],
            "cases": ns["calendar_batch"](),
            "timed": sorted(ns["TIMED_INTENTS"]),
            "seed": calendar_seed,
            "mutations": {
                name: ns["calendar_case"](*values)
                for name, values in ns["CALENDAR_MUTATIONS"].items()
            },
        },
        "tokens": ns["TOKEN_VOCAB"],
        "mask": ns["mask_states"](),
        "mask_weights": ns["TOY_WEIGHTS"],
        "mask_reference": {
            "|".join(path[:i]): ns["mask_distribution"](path[:i])
            for path in ns["TOKEN_PATHS"]
            for i in range(3, 6)
        },
        "tree": {
            mode: {
                str(budget): ns["tree_example"](budget, mode) for budget in range(1, 13)
            }
            for mode in ("nest", "close")
        },
        "policy": ns["POLICY"],
        "schema": ns["Verdict"].model_json_schema(),
        "cases": {
            split: [case._asdict() for case in cases]
            for split, cases in ns["JUDGE_CASES"].items()
        },
        "rubrics": ns["RUBRIC"],
        "judge": [
            {key: row[key] for key in ("id", "version", "mode", "raw")}
            for row in judge_rows
            if row["mode"] == "constrained"
        ],
        "judge_summary": ns["summarize_judge"](judge_rows) if runs else [],
        "model": {k: runs[k] for k in ("model", "revision", "decoding")}
        if runs
        else None,
        "cells": [ns["make_slots"](*cell) for cell in ns["CELLS"]],
        "default_seed": seed_options[0],
        "batches": batches,
        "synthetic": {
            source: [row for row in synthetic_rows if row["source"] == source]
            for source in ("direct LLM", "guided LLM")
        },
        "references": {
            seed: {
                source: ns["synthetic_metrics"](rows)
                for source, rows in sources.items()
            }
            for seed, sources in batches.items()
        },
        "synthetic_reference": {
            source: ns["synthetic_metrics"](
                [row for row in synthetic_rows if row["source"] == source]
            )
            for source in ("direct LLM", "guided LLM")
        },
        "synth_review": ns["SYNTHETIC_REVIEW"],
        "mutation": [
            ns["candidate"](
                ns["render_template"](source_cell["slots"], ns["TEMPLATES"][0]),
                "original",
                source_cell["id"],
                source_cell["slots"],
            ),
            *(ns["mutate"](source_cell, op) for op in ns["MUTATIONS"]),
        ],
    }
    out = HERE / "artifacts" / "demo_data.json"
    out.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    print(out)


if __name__ == "__main__":
    main()
