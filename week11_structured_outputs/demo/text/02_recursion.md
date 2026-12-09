## tree-p1

The evidence object adds one level of nesting. If evidence becomes a tree of subclaims, every node can contain a list of more nodes through a recursive `$ref`. The empty list gives the grammar a base case. A decoder can track open lists on a stack.

## bet-tree

What happens if the decoder keeps opening another node? Try both choices under the same output budget.

## tree-p2

**A legal next token leaves the decoder a choice.** It may keep adding array elements or opening nodes until the output cap. Give recursion a base case and apply limits where depth or length matters.

A separate case is whitespace in JSON mode. OpenAI documents that JSON mode also needs an explicit JSON instruction. Missing instructions can lead to whitespace until the output cap.

## tool-loop

The shop agent can also loop across requests: the same tool call leaves the agent with the same observation. This trace stops at the step budget without a final reply. A retry after a transient error has a different purpose: it can obtain a new observation.
