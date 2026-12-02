"""Учебные распределения, траектории градиента и сценарные кривые недели 7."""

import re

import numpy as np


def objective(v, b, penalty=0.04):
    """Квадратичная ошибка на обучающей оси с регуляризацией весов."""
    return (v * b - 1) ** 2 + penalty * (v * v + b * b)


def gradient(v, b, penalty=0.04):
    """Производные ошибки по голове и обучаемому весу тела."""
    residual = v * b - 1
    return 2 * residual * b + 2 * penalty * v, 2 * residual * v + 2 * penalty * b


def optimization_paths(initial_head=-1.0, penalty=0.04, lr=0.04, steps=360, warmup=100):
    """Шаги градиента с общей инициализацией и бюджетом."""
    paths = {}
    for method in ("ft", "lpft"):
        v, b = initial_head, 0.5
        path = []
        for step in range(steps + 1):
            gv, gb = gradient(v, b, penalty)
            path.append(
                {"v": v, "b": b, "objective": objective(v, b, penalty),
                 "train": (v * b - 1) ** 2, "ood": (v - 1) ** 2,
                 "gv": gv, "gb": gb,
                 "head_only": method == "lpft" and step < warmup}
            )
            v -= lr * gv
            if method == "ft" or step >= warmup:
                b -= lr * gb
        paths[method] = path
    return paths


def landscape_data():
    """Равный бюджет шагов для FT и последовательного LP→FT."""
    import matplotlib

    matplotlib.use("Agg")
    from matplotlib import pyplot as plt

    penalty, lr, steps, warmup = 0.04, 0.04, 360, 100
    initial = [-1.0, 0.5]
    bound = 2.4
    levels = [0.09, 0.15, 0.3, 0.6, 1.0, 2.0, 4.0, 8.0, 16.0]
    axis = np.linspace(-bound, bound, 161)
    V, B = np.meshgrid(axis, axis)
    fig, ax = plt.subplots()
    contours = ax.contour(V, B, objective(V, B, penalty), levels=levels)
    segments = [
        {"level": level, "paths": [np.round(s, 6).tolist() for s in pieces if len(s) > 1]}
        for level, pieces in zip(levels, contours.allsegs)
    ]
    plt.close(fig)
    minimum = float(np.sqrt(1 - penalty))
    return {"penalty": penalty, "lr": lr, "steps": steps, "warmup": warmup,
            "initial": initial, "bound": bound, "minimum": minimum,
            "minimum_loss": objective(minimum, minimum, penalty),
            "contours": segments, "paths": optimization_paths(),
            "positive_paths": optimization_paths(initial_head=1.0)}


def review_prediction(review, head=None):
    """Применяет голову к сохранённому признаку слова оценки."""
    mapping = head or {"-1": 0, "0": 0, "1": 1}
    return mapping[str(review["cue"])]


def fit_review_head(reviews):
    """Выбирает наиболее частую метку для каждого значения признака."""
    baseline = {"-1": 0, "0": 0, "1": 1}
    fitted = {}
    for cue in (-1, 0, 1):
        labels = [r["label"] for r in reviews if r["cue"] == cue]
        positive, negative = labels.count(1), labels.count(0)
        fitted[str(cue)] = baseline[str(cue)] if positive == negative else int(positive > negative)
    return fitted


def distribution_data():
    """Составляет отзывы, наблюдаемые распределения и ответы учебного правила."""
    short_limit = 8
    seeds = [
        ("A good film.", "good", 1),
        ("A great film.", "great", 1),
        ("A bad film.", "bad", -1),
        ("A boring film.", "boring", -1),
        ("An average film.", "average", 0),
        ("The film is okay.", "okay", 0),
    ]

    def review(index, text, word, cue, label):
        return {"id": str(index), "text": text, "cue_word": word, "cue": cue,
                "label": label, "words": len(re.findall(r"\b\w+\b", text)),
                "has_negation": bool(re.search(r"\bnot\b", text, re.I))}

    source = [review(i, text, word, cue, int(cue > 0))
              for i, (text, word, cue) in enumerate(seeds)]
    target_style = [review(i, text + " I watched it at home on Sunday after dinner.",
                           word, cue, int(cue > 0))
                    for i, (text, word, cue) in enumerate(seeds)]
    target_labels = [review(i, text, word, cue, int(cue >= 0))
                     for i, (text, word, cue) in enumerate(seeds)]
    negated = [
        ("A good film.", "good", 1, 1),
        ("A bad film.", "bad", -1, 0),
        ("Not a good film.", "good", 1, 0),
        ("The film is not great.", "great", 1, 0),
        ("Not a bad film.", "bad", -1, 1),
        ("The film is not boring.", "boring", -1, 1),
    ]
    target_coverage = [review(i, *row) for i, row in enumerate(negated)]
    scenarios = {}
    for key, target in (("style", target_style), ("labels", target_labels), ("coverage", target_coverage)):
        head = fit_review_head(target)
        accuracy = lambda rows, mapping=None: sum(review_prediction(r, mapping) == r["label"] for r in rows) / len(rows)
        if key == "coverage":
            groups = ["No negation", "Contains ‘not’"]
            bucket = lambda r: int(r["has_negation"])
            feature = "Negation in the review"
        else:
            groups = [f"Short: up to {short_limit} words", f"Long: over {short_limit} words"]
            bucket = lambda r: int(r["words"] > short_limit)
            feature = "Review length"
        counts = {name: [sum(bucket(r) == i for r in rows) for i in range(len(groups))]
                  for name, rows in (("source", source), ("target", target))}
        scenarios[key] = {
            "source": source, "target": target, "head": head,
            "baseline": accuracy(target), "head_source": accuracy(source, head),
            "head_target": accuracy(target, head),
            "wrong_ids": [r["id"] for r in target if review_prediction(r) != r["label"]],
            "distribution": {"feature": feature, "groups": groups, "counts": counts},
        }
    return {"scenarios": scenarios, "short_limit": short_limit,
            "labels": ["Skip", "Recommend"], "baseline_head": {"-1": 0, "0": 0, "1": 1}}


def budget_data():
    """Заданные учебные кривые качества и относительной стоимости."""
    sizes = [256, 1024, 4096, 16384]
    curves = {
        "bert": {
            "same": {"baseline": [0.65] * 4, "head": [0.76, 0.80, 0.82, 0.83],
                     "lora": [0.80, 0.86, 0.89, 0.90], "ft": [0.73, 0.84, 0.91, 0.94]},
            "new": {"baseline": [0.58] * 4, "head": [0.69, 0.74, 0.77, 0.78],
                    "lora": [0.75, 0.81, 0.86, 0.88], "ft": [0.66, 0.79, 0.90, 0.93]},
            "uncovered": {"baseline": [0.58] * 4, "head": [0.58, 0.59, 0.60, 0.60],
                          "lora": [0.59, 0.61, 0.63, 0.64], "ft": [0.57, 0.58, 0.59, 0.59]},
        },
        "gpt": {
            "same": {"baseline": [0.88] * 4, "head": [0.90] * 4,
                     "lora": [0.86, 0.89, 0.91, 0.92], "ft": [0.78, 0.87, 0.92, 0.94]},
            "new": {"baseline": [0.65] * 4, "head": [0.74] * 4,
                    "lora": [0.77, 0.83, 0.88, 0.90], "ft": [0.69, 0.81, 0.91, 0.95]},
            "uncovered": {"baseline": [0.65] * 4, "head": [0.68] * 4,
                          "lora": [0.65, 0.67, 0.68, 0.69], "ft": [0.62, 0.63, 0.64, 0.64]},
        },
    }
    return {"sizes": sizes, "curves": curves, "cost": {"baseline": 0, "head": 1, "lora": 4, "ft": 10},
            "targets": [0.8, 0.85, 0.9, 0.95],
            "target": 0.85, "provenance": "Authored teaching scenarios; no model was trained. Cost is in arbitrary units."}


def author_cases():
    """Факты из опубликованных авторами карточек и описаний обучения."""
    return {
        "tbank": {"name": "T-pro-it-2.1", "base": "Qwen3-32B", "midtraining_tokens": 40_000_000_000,
                  "sft_examples": 670_000, "experts": 3, "article_date": "23 December 2025",
                  "card": "https://huggingface.co/t-tech/T-pro-it-2.1",
                  "article": "https://habr.com/ru/companies/tbank/articles/979650/"},
        "saiga": {"name": "Saiga/Gemma3 12B", "base": "mlabonne/gemma-3-12b-it-abliterated",
                  "card": "https://huggingface.co/IlyaGusev/saiga_gemma3_12b",
                  "sft_config": "https://github.com/IlyaGusev/saiga/blob/main/configs/models/saiga_gemma3_12b_sft_m2.json",
                  "preference_config": "https://github.com/IlyaGusev/saiga/blob/main/configs/models/saiga_gemma3_12b_smpo_m3.json"},
    }


def teaching_data():
    """Числа и источники новых блоков демо и ноутбука."""
    return {"landscape": landscape_data(), "distributions": distribution_data(),
            "budget": budget_data(), "authors": author_cases()}
