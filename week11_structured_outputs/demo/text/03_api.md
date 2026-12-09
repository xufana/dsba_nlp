## api-p1

**The client describes and reads the annotation. The server constrains generation.** The SDK turns the Pydantic class into a strict JSON Schema, sends it to the API, and parses the returned text into that class. The application still has to check whether the cited step belongs to this trace.

## api-code

```python
class TraceEvidence(BaseModel):
    model_config = ConfigDict(extra="forbid")
    step: int
    quote: str

class TraceReview(BaseModel):
    model_config = ConfigDict(extra="forbid")
    outcome: Literal["success", "partial", "fail"]
    first_error_step: int | None
    error_category: Literal[
        "none", "false_claim", "missing_step",
        "unrequested_side_effect", "bad_error_handling", "loop",
    ]
    evidence: TraceEvidence | None

response = client.responses.parse(
    model=model, input=messages,
    text_format=TraceReview, max_output_tokens=350,
)
review = response.output_parsed
```

## bet-api

This shorter example grades a reply against the shop policy. Which responses can the application use?

## api-p2

In the OpenAI strict subset, each object needs `additionalProperties: false` and its fields are required. A field such as `first_error_step` can be required and nullable. In Chat Completions the matching Python helper is `client.chat.completions.parse(response_format=TraceReview)`.

The SDK helper can raise a validation error while trying to parse partial text. The notebook also shows how to read status and refusal using the raw `responses.create` path.
