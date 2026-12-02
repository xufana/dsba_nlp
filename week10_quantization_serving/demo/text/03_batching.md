## batching-p1

Static batching waits for the current batch to finish before admitting new requests. Continuous batching can replace completed requests while others continue. The timeline uses a simplified scheduling model with conditional steps.

## batching-bet

**Bet:** the short request finishes while a long request is still decoding. Which policy can admit a waiting request immediately?

## batching-note

Blue cells process the prompt; orange cells generate one output piece. Empty cells have no work for that request. Columns are scheduling iterations with variable real duration. This model has a request cap and fixed prefill work units; a real scheduler also budgets tokens and KV memory. Hardware throughput and real TTFT require a server benchmark.

## batching-mixed

**Blue and orange in the same column:** a serving engine can pack a chunk of prompt tokens and one current token per decoding request into one forward pass. The tokens use the same model weights; attention stays within each request's history and each request keeps its own KV state.

## batching-mixed-detail

Prefill tokens are already known; a decode request contributes its latest token to predict the next one. Across requests, these inputs are available together. Within one request, the next decode step waits for the previous prediction.

Token-wise operations, such as linear projections and the FFN, process the packed rows together. Attention uses sequence boundaries, causal constraints and the corresponding cached K/V, so conversations stay separate.

A long prefill can lengthen the whole iteration and delay streamed answers. **Chunked prefill** splits its prompt across iterations, saving K/V between chunks. A scheduler can reserve space for decode tokens and fill the remaining token budget with prefill chunks. Chunk size trades prefill progress against decode latency; continuous batching alone does not fix this policy.

## batching-guide

Hugging Face: [**Continuous batching from first principles**](https://huggingface.co/blog/continuous_batching) · [Scheduling and chunked prefill](https://huggingface.co/docs/transformers/continuous_batching_architecture#chunked-prefill).

## cache-p1

A shared prefix can reuse previously computed KV blocks. Several histories can coexist, sharing early blocks and branching later. Reuse requires the same prefix tokens and compatible cache context. A repeated sentence after different earlier text is a different prefix.

Each server replica in this example has its own loaded weights and local cache. Compare keeping a user on one replica with round-robin routing. A prefix stored on another replica must be computed here too.

## cache-bet

**Bet:** send A, then B, then A again. Which blocks survive? Choose before revealing the block lookup.

## cache-note

Each tile represents a block of token positions with K/V stored for every layer. A block key includes its preceding prefix. This simulation caches full blocks and evicts unused blocks by recency; active blocks need memory too. The application supplies the conversation, and the server applies the checkpoint template before looking up its tokens. A cache is separate from application conversation storage.
