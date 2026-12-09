## s-call

**A tool call requests an action.** The API exposes the request as an item in the response. The application runs the named function and sends its result back to the model.

## call-caption

Step through the request, the model's call, and the application's reply. The illustrative payloads show selected fields from the OpenAI Responses API. The application supplies the model and tool definitions on requests that need them.

## call-detail

**Before the call.** The application sends tool definitions with names, descriptions and parameter schemas. The model uses those definitions to choose an available tool and supply arguments. Here `get_order` takes an integer `order_id`.

**After the call.** In this API, a response can include a message, one or more tool calls, or other output items. The application inspects the type of each item. For a `function_call`, it reads `name`, parses the JSON string in `arguments`, validates it and dispatches to a registered function. It uses `call_id` to match each result to its request. The item's own `id` identifies that item in the response.

The next request carries the earlier context and the tool outputs. The example uses `previous_response_id` to continue the exchange. The model can ask for another tool or produce a user-facing message. The application also handles refusal, incomplete responses and execution errors.

## q-match-call · point

The policy lookup finishes first. Which ID goes into the result? Click it in the model response.

<div data-fig="match-call"></div>

- [ ] fc_order: fc_order
- [ ] call_order: call_order
- [ ] fc_policy: fc_policy
- [x] call_policy: call_policy
> Copy `call_policy` from the policy call's `call_id`. The application can match results to calls even when the results arrive out of order.

## s-contract

Imagine giving a model with a five-year-old’s judgment access to an email tool. It asks to send your password to someone else.

**Who is responsible if the email goes through? Which layer has to enforce the rule, the model or the application?**

A well-formed email request can still contain a password. The schema checks the shape of the request.

## q-valid-call · pick

The strict schema accepts an integer order ID. The model requests order 1043 for a customer whose only order is 1042.

**What should the application do?**

- [ ] Run the lookup because the arguments satisfy the schema.
- [x] Reject the request at the customer access check and return a tool error.
- [ ] Change the ID to 1042 and report a successful lookup for 1043.
> Both IDs are valid integers. The application must enforce the customer's access to the requested order before reading its data.
>
> The same responsibility applies to email. Keep passwords outside the model's context and enforce rules about who can send what to whom in the application, before any message is sent. The model can also learn to refuse unsafe requests.
