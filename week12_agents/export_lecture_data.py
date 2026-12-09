"""Подсчитать токены для учебных снимков контекста."""

import json
from pathlib import Path

from huggingface_hub import hf_hub_download
from tokenizers import Tokenizer

TOKENIZER_REVISION = "607a30d783dfa663caf39e06633721c8d4cfcd7e"
CONTEXT_LIMIT = 256
RESERVE = 64

INSTRUCTIONS = """System: Use shop records and respect the customer's requested channel.
Current date: 2026-10-09.
Tools: get_order(order_id), get_return_policy(item)."""
USER_REQUEST = "User: Can I return the unopened kettle from order 1042? Email only."
ORDER = "Order 1042: kettle, delivered 2026-10-06. Lookup verified on 2026-10-09."
POLICY = "returns/kettles: unopened kettles can be returned within 30 days of delivery."
ORDER_DUMP = """Earlier tool result: full order export, archived after the delivery date was verified.
Receipt columns: quantity, item, unit price, VAT, discount code, payment method, line total.
Other lines: paper filters, cleaning brush, coffee cups, kitchen timer, dish towel, tea strainer.
Shipment events: label created, sorted at depot, out for delivery, first attempt, delivered.
Extra fields: payment reference, carrier tracking history, warehouse location, packaging codes,
stock batch, storefront category, next-day delivery surcharge and marketing campaign."""
FOLLOW_UP = """Agent: The delivery lookup timed out earlier, then succeeded on retry. I have the date and the policy.
Customer: Yes, the box is sealed. There is also a tea strainer on the receipt. That is a separate item.
Agent: Do you want me to open a return for the kettle, or are you checking whether it qualifies?
Customer: I only want to check eligibility. Please wait for my confirmation before creating anything.
Agent: I can use the order record for the delivery date and the shop's rule for the return window.
Customer: Thanks. Just tell me whether the unopened kettle qualifies and reply by email only."""

GOAL = """Task: Check eligibility for the unopened kettle from order 1042.
User constraint: Email only.
Open: Verify delivery date and read the policy."""
ORDER_STATE = """Task: Check eligibility for the unopened kettle from order 1042.
User constraint: Email only.
Verified delivery: 2026-10-06 (get_order).
Open: Read the policy."""
ANSWER_STATE = """Task: Check eligibility for the unopened kettle from order 1042.
User constraint: Email only.
Verified delivery: 2026-10-06 (get_order).
Policy: 30 days after delivery for unopened kettles (returns/kettles).
Open: Answer the eligibility question."""

SNAPSHOTS = [
    (1, "The request and tool definitions have just entered the window.", (), (), GOAL),
    (5, "The order lookup has returned the delivery date.", (ORDER,), (), ORDER_STATE),
    (20, "The window still holds a full order export after its useful fields were copied.", (ORDER, POLICY), (ORDER_DUMP,), ANSWER_STATE),
    (
        40,
        "The current dialogue has grown and the next call needs room for an answer.",
        (ORDER, POLICY, FOLLOW_UP),
        (ORDER_DUMP,),
        ANSWER_STATE.replace("Open: Answer", "User decision: Check eligibility only. Wait for confirmation before starting a return.\nOpen: Answer"),
    ),
]


def main():
    tokenizer_file = hf_hub_download("gpt2", "tokenizer.json", revision=TOKENIZER_REVISION)
    tokenizer = Tokenizer.from_file(tokenizer_file)
    snapshots = []
    for step, note, current, obsolete, summary in SNAPSHOTS:
        versions = (
            ("keep", (INSTRUCTIONS, USER_REQUEST, *current, *obsolete)),
            ("clear", (INSTRUCTIONS, USER_REQUEST, *current)),
            ("compact", (INSTRUCTIONS, summary)),
        )
        measured = {}
        for action, parts in versions:
            prompt = "\n\n".join(parts)
            measured[action] = {"text": prompt, "tokens": len(tokenizer.encode(prompt, add_special_tokens=False).ids)}
        snapshots.append({"step": step, "note": note, "versions": measured})

    data = {
        "context_budget": {
            "tokenizer": "GPT-2",
            "tokenizer_revision": TOKENIZER_REVISION,
            "limit": CONTEXT_LIMIT,
            "reserve": RESERVE,
            "snapshots": snapshots,
        }
    }
    path = Path(__file__).parent / "artifacts" / "lecture_data.json"
    path.parent.mkdir(exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    for snapshot in snapshots:
        print(snapshot["step"], {action: version["tokens"] for action, version in snapshot["versions"].items()})


if __name__ == "__main__":
    main()
