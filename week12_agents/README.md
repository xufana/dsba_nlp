# Week 12 — LLM Agents

- [Lecture](demo/week12_lecture.html) follows an assistant from a function call through a fixed workflow, a ReAct loop, agent coordination and context management.
- [Seminar demo](demo/week12_demo.html) lets you inspect child sessions, coordinate a task board, build metric trees, replay and compare shop traces, inspect judge errors, and explore repeated-run reliability.
- [Seminar notebook](week12_agents.ipynb) contains the Python replay, trajectory checks and repeated-run metrics. The exercises use the standard library and saved data.

The teaching timelines are illustrative. The evaluation uses scripted attempts from the source shop and saved text and trace judgments from week 11. The source fixture records their provenance. The exported JSON contains Python reference scores for the browser checks.

From the repository root:

```sh
uv run python week12_agents/export_demo_data.py
uv run python scripts/build_demo.py week12_agents
node scripts/check_demo.js week12_agents
node scripts/check_demo.js week12_agents --lecture
```

The context-budget exercise uses token counts from the pinned GPT-2 tokenizer. Regenerate its data with `uv run python week12_agents/export_lecture_data.py`.
