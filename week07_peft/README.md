# Week 7 — Parameter-Efficient Fine-Tuning

GPT-2 small on SST-2, five ways: full fine-tuning, linear probing, LoRA, prompt tuning, LP-FT.

Новые блоки: проверка необходимости адаптации, распределения входов и ошибки, поверхность ошибки LP→FT, выбор данных и метода, рецепты T-pro 2.1 и Saiga/Gemma3.

`teaching_scenarios.py` задаёт учебные данные: распределения и градиентные траектории вычисляются на маленьких моделях; кривые объёма данных и стоимости синтетические. Факты об авторских моделях снабжены источниками. Все новые блоки читают `artifacts/demo_data.json`.

Обновление учебных сценариев без обучения моделей: `uv run python week07_peft/export_demo_data.py --teaching-only` из корня репозитория. Затем `uv run python scripts/build_demo.py week07_peft` и `node scripts/check_demo.js week07_peft`.

В ноутбуке есть необязательное задание с реальным обучением пары FT/LoRA на SST-2 или IMDb. Вызов функции закомментирован; запуск делает студент. Синтетические кривые демо от него не меняются.
Ported from the autumn-2025 seminar (`seminars/week10_PEFT.ipynb`); the outputs in the notebook are that run (Colab T4, transformers 4.x).

- `week07_peft.ipynb` — the seminar
- `export_demo_data.py` — every number of the demo page -> `artifacts/demo_data.json`
- `demo/` — the interactive page (`uv run python scripts/build_demo.py week07_peft`)
