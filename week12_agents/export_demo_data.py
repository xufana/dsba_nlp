"""Считает эталоны для демо из учебных трасс и кода ноутбука."""

import json
from pathlib import Path

WEEK = Path(__file__).resolve().parent


def main():
    notebook = json.loads((WEEK / "week12_agents.ipynb").read_text())
    source = next(
        "".join(cell["source"])
        for cell in notebook["cells"]
        if "".join(cell["source"]).startswith("# --- notebook: shop replay ---")
    )
    namespace = {}
    exec(compile(source, "shop replay (notebook)", "exec"), namespace)

    artifacts = WEEK / "artifacts"
    data = json.loads((artifacts / "shop_traces.json").read_text())
    groups = {task_id: [] for task_id in data["tasks"]}
    reference = {}
    for case in data["cases"]:
        scored = namespace["replay_shop"](data, case)
        recorded = [step["error"] for step in case["steps"] if step["tool"] != "finish"]
        replayed = [
            step["result"] != "ok" for step in scored["log"] if step["key"] != "finish"
        ]
        if recorded != replayed:
            raise ValueError(f"Результаты инструментов расходятся в {case['id']}")
        reference[case["id"]] = scored
        groups[case["task_id"]].append(scored["task_pass"])

    max_k = min(map(len, groups.values()))
    scores = {
        str(k): namespace["repeated_scores"](groups, k) for k in range(1, max_k + 1)
    }
    curves = {
        str(p): [namespace["independent_scores"](p, k) for k in range(1, 11)]
        for p in (0.3, 0.8, 0.99)
    }
    matrices = {}
    for mode in ("text", "trace"):
        for target in ("task_pass", "state_pass"):
            groups = {
                f"{left} → {right}": []
                for left in ("Pass", "Fail")
                for right in ("Pass", "Fail")
            }
            for case in data["cases"]:
                if not {"text", "trace"} <= case["judges"].keys():
                    continue
                truth = "Pass" if reference[case["id"]][target] else "Fail"
                verdict = json.loads(case["judges"][mode]["raw"])["verdict"].title()
                groups[f"{truth} → {verdict}"].append(case["id"])
            matrices[f"{mode}:{target}"] = groups
    data.update(
        reference=reference, scores=scores, curve_reference=curves, matrices=matrices
    )
    (artifacts / "demo_data.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    )
    print(f"{len(reference)} трасс, k от 1 до {max_k}")


if __name__ == "__main__":
    main()
