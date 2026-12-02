## walk-howto

**How to use the page:** the request, scheduling, cache, configuration and quantization panels follow short sequences. The template panels are independent: click code to inspect it, select checkpoints to compare, and edit Jinja to test your own version. Read the current step and press the highlighted button. **Back** retraces it. **Explore freely** opens the manual controls after you have seen the sequence.

## walk-requests-0

**Before the first request.** The model is loaded, both slots are free, and the queue is empty. Read the server settings, then send Alex's request.

## walk-requests-1

**Alex sends one request.** The server starts processing it. The model weights are already loaded; this request gets its own K/V state.

## walk-requests-2

**Bo sends another request.** Both requests are active. They use the same model weights and keep separate K/V states.

## walk-requests-3

**Chris arrives while both slots are occupied.** C1 waits in the purple queue. In-flight requests include both the active work and the queue.

## walk-requests-4

**Bo's short answer finishes first.** C1 takes the freed slot while Alex's longer answer continues. Watch the IDs move from the queue into the active batch.

## walk-requests-5

**Alex receives part of the answer.** Orange tiles generate output. The client can display pieces before the complete answer is ready.

## walk-requests-6

**All requests finish.** Alex has the full answer. The model weights stay loaded for the next request. The responses here are scripted examples.

## walk-batching-0

**First, process requests sequentially.** Only one row has work at a time. Purple dots mark requests waiting for their turn.

## walk-batching-1

**Now use static batches.** A short request can finish while a long one continues. New requests wait until the current batch is done.

## walk-batching-2

**Switch to continuous batching.** A waiting request can take a completed request's place. Follow the newly admitted row while the long answer continues.

## walk-batching-3

**Compare the same arrivals.** These conditional steps explain scheduling. Real latency and throughput still need a hardware benchmark.

## walk-cache-0

**Send Alex's conversation to an empty cache.** The server applies the Qwen template, tokenizes the conversation and computes new K/V blocks. Blue blocks are new.

## walk-cache-1

**Send exactly the same conversation again.** Its full prefix blocks are reused in green. The partial block still needs processing.

## walk-cache-2

**Send Bo's conversation.** It has the same system instruction and a different order number. The shared early blocks are reused; the branch gets new blocks.

## walk-cache-3

**Change Alex's earlier question.** Blocks before the changed tokens can survive. Later blocks depend on the changed prefix and must be computed again.

## walk-cache-4

**Change the system instruction at the start.** The prefix changes from the beginning, so the old full blocks do not match this request.

## walk-cache-5

**Start two replicas with separate local caches.** Alex's request goes to replica 1. Each replica has its own copy of the weights and its own cache.

## walk-cache-6

**Round robin sends the repeat to replica 2.** Replica 1 has the prefix, but replica 2 has to compute it. Local cache reuse depends on routing.

## walk-cache-7

**The next repeat returns to replica 1.** Its full prefix blocks are reused. Keeping a conversation on one replica can preserve this locality.

## walk-configuration-0

**Read `hidden_size` in the checkpoint configuration.** It gives the width of each token's representation. Saved weight shapes must agree with architectural fields.

## walk-configuration-1

**Read the number of KV heads.** The query heads share fewer key/value heads. This count enters the per-token cache calculation beside the full configuration. Open **Model and KV shapes** to inspect the tensor shapes.

## walk-configuration-2

**Inspect the runtime context limit.** This example permits input plus output within 4,096 tokens. The launch setting is separate from the checkpoint's architectural fields.

## walk-configuration-3

**The input alone reaches the runtime limit.** There is no room for the requested answer. The budget check identifies the conflict.

## walk-configuration-4

**Shorten the input to leave room for output.** The same budget now fits. The numbers describe a configured upper bound on K/V storage.

## walk-configuration-5

**Read the corresponding Ollama recipe.** Locate `num_ctx` and `num_predict`. The file names and setting names differ; the input/output budget still needs checking.

## walk-tools-0

**The client receives plain text.** A program would need extra logic to recover fields from this answer. Next, inspect an agreed JSON structure.

## walk-tools-1

**The model returns JSON fields.** Parsing and checking the field types can validate this structure. They have not checked the order's actual status.

## walk-tools-2

**The model proposes a tool call.** It names a function and supplies an order ID. The application must validate this proposal before executing it.

## walk-tools-3

**The application validates the call.** The function name and argument type match the schema. The next step executes the local example function.

## walk-tools-4

**The function returns the order status.** The result goes back into the conversation. The final sentence here is composed from that result by the demonstration.

## walk-tools-5

**An unknown order is still a valid request.** Its fields pass validation, but the database returns “order not found”. Structure and factual lookup answer different questions.

## walk-scalar-0

**Start with 8 bits.** Follow the same number through original value → stored code → reconstructed value. Blue and orange mark the two values on the scale.

## walk-scalar-1

**Change only the bit width to 4.** The number and calibration range stay fixed. The grid becomes coarser; follow the changed code, reconstruction and error in the same places.

## walk-scalar-2

**Keep 4 bits; move the number outside the range.** The same operation now clips the code to an endpoint. The scale and reconstruction formula stay in place.

## walk-matrix-0

**Start with a matrix without a large outlier.** All weights share one scale. Compare the original and reconstructed values under the same color scale.

## walk-matrix-1

**Increase one weight to 8.** The shared range stretches around that outlier. Ordinary weights lose resolution too.

## walk-matrix-2

**Give each output channel its own scale.** The outlier affects its own row. The other rows can use smaller ranges.

## walk-matrix-3

**Use groups of four weights.** More local scales reduce error in this example and require more metadata. Inspect the storage count along with the error.

## walk-matrix-4

**Pass the same input through both versions of the layer.** Compare the output changes. Weight reconstruction error and task quality are separate quantities.

## walk-matrix-5

**Compare bit widths and grouping policies.** These curves are exact calculations for this matrix. The colored lines identify tensor, channel and group scales.

## walk-tradeoffs-0

**Choose a format for 12 GiB and at least 85% quality.** Select one candidate, then reveal the three estimated curves. These are illustrative numbers, not a benchmark.

## walk-tradeoffs-1

**Start with estimated task quality.** The workload stays fixed across the rows. Compare each format with the 85% requirement before looking at its speed and memory.

## walk-tradeoffs-2

**Inspect estimated output speed.** The INT8 example is slower than FP16. A lower bit width alone does not establish a speedup; the kernel and hardware matter.

## walk-tradeoffs-3

**Inspect estimated occupied memory.** Blue is weights, green is K/V, and orange is runtime expenses. Weight compression leaves the FP16 K/V-cache unchanged in this example.

## walk-tradeoffs-4

**Reduce the memory budget to 8 GiB.** Check the same estimated rows against both constraints. A smaller model format can still miss the quality requirement.
