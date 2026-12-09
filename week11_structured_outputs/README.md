# Week 11 — Structured outputs, judges and synthetic data

## Как провести семинар

| Экран | Что показать и спросить |
|---|---|
| **The missing return** | Покажи только ответы A и B. Спроси, был ли возврат, затем открой журналы. У B есть чтение заказа и сообщение клиенту. Какая запись доказывает, что возврат действительно создан? |
| **Give that verdict a schema** | Покажи третий прогон: возврат создан, проверка заказа пропущена. Из этого выведи поля разметки: исход задачи, первый ошибочный шаг, категория и цитата. Затем сузь задачу до одного поля. В схеме вероятностей сначала спроси, что станет с самым вероятным `maybe`. После раскрытия выбери `pass` и посмотри, что разрешено дальше. |
| **When can generation stop?** | Один вызов может продолжать открывать вложенные узлы, пока не закончится бюджет. На примере восьми чтений заказа из исходного семинара покажи второй случай: агент повторяет вызовы на уровне приложения. |
| **Python client** | Покажи один вызов `responses.parse` с моделью разметки. Попроси указать, где появляется схема, кто маскирует токены и в какой момент клиент получает объект. Для разбора ошибок открой пример с обрывом. |
| **Annotate the trace** | Дай парам исходные трассы про две операции, лишний возврат и таймаут. Пусть независимо запишут три поля и фразу-обоснование. Затем сравни с подготовленной меткой и открой замеры судьи. Посмотри на T06-v2-r2, где журнал явно показывает лишнее действие. В конце поменяй ответы A и B и попроси назвать победителя по содержанию. |
| **Generate the case and its answer** | Покажи «Move my meeting with Anya». Оставь запрос и время прежними, поменяй только календарь. Затем возьми рабочий запрос на создание встречи и проверь две мутации: опечатку и ложную предпосылку. Закрой вопросом, какие поля нужно сохранить, чтобы этот набор можно было сгенерировать и проверить ещё раз. |

Упражнение про покрытие и дубли в конце страницы использует отдельный сохранённый прогон Qwen. Таблица методов отвечает на вопрос, что генерировать, если уже есть контракт, исходные кейсы, документы или проверяемые задачи.

## Run and rebuild

Run the notebook with Python 3.12 and the shared environment (`uv sync --all-packages`). The saved Qwen run and the deterministic exercises work without an API key. To use the optional live cells, set `OPENAI_API_KEY` and enable `RUN_WEEK11_OPENAI=1` for the SDK example or `RUN_WEEK11_OPENAI_COMPARISON=1` for the three-format experiment. `WEEK11_OPENAI_MODEL` selects a supported model.

```sh
uv run python week11_structured_outputs/export_demo_data.py
uv run python scripts/build_demo.py week11_structured_outputs
node scripts/check_demo.js week11_structured_outputs
```

`artifacts/shop_traces.json` contains translated source traces and their prepared annotations. `artifacts/local_runs.json` contains Qwen2.5-0.5B-Instruct outputs, exact messages, settings and the model revision. The decoder probability diagram and OpenAI response examples use illustrative scores and payloads.

To rerun local generation, install the `local` extra and run `python precompute.py` from the week directory. Select `--device cuda` on a Colab GPU. The CPU run uses a pinned checkpoint and two threads. The seed fixes the sampling sequence for the same environment and batch order. Replay the saved artifact for the exact run.
