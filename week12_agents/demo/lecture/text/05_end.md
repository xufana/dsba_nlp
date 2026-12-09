## q-design · write

Design a campus library assistant that answers whether a reader can renew a book. It can read the loan record and the library's rules. A lookup sometimes times out. Sketch the next two calls and explain what you would preserve if you had to resume tomorrow.

- Goal and the data needed to answer it
- What code controls and what the model can choose
- Tool result and the evidence it contributes
- What happens on a timeout or missing record
- Which state survives a context reset
- How to check task success
> Start by reading the loan and its renewal rule. A fixed workflow can retry one failed lookup and report that the loan status is unverified if it still fails. A successful response needs evidence about the loan status and any holds. Persist the loan ID, the latest verified facts and their source, and any unresolved work. Refresh changing facts when the task resumes. Check whether the answer matches the current loan record and rule.

## end-refs

* OpenAI. [*Function calling.*](https://developers.openai.com/api/docs/guides/function-calling) API documentation.
* Yao et al. (2023). [*ReAct: Synergizing Reasoning and Acting in Language Models.*](https://arxiv.org/abs/2210.03629) ICLR.
* Schluntz and Zhang (2024). [*Building effective agents.*](https://www.anthropic.com/research/building-effective-agents) Anthropic.
* Sumers et al. (2024). [*Cognitive Architectures for Language Agents.*](https://arxiv.org/abs/2309.02427) Transactions on Machine Learning Research.
* Anthropic (2025). [*Effective context engineering for AI agents.*](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents) Engineering.
* Model Context Protocol. [*Build your first client.*](https://ts.sdk.modelcontextprotocol.io/v2/get-started/first-client) TypeScript SDK documentation.
