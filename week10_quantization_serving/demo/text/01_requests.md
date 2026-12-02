## requests-p1

The application stores each conversation and sends its history with a request. The server keeps the model loaded and schedules work. Several requests can be in flight while only some are executing. A request can wait before its first generated token.

## requests-note

Select a request to inspect its own history and stream. **Active slots** limit executing requests; in-flight requests also include the queue. Blue active tiles process input; orange tiles produce output. The simulation shares one loaded model. TTFT includes waiting and processing before the first output reaches the client.

## request-setup-deployment

**One replica · one loaded model**

The model is already on one GPU. All users share its weights.

## request-setup-capacity

**Limit: two active requests**

We set this limit to two for the example. Each slot holds one active generation.

## request-setup-queue

**FIFO queue · continuous admission**

Arrivals wait in order. A freed slot admits the next request while others continue.

## request-setup-state

**Per-request K/V · streamed answers**

Each active request keeps its own K/V state and streams answer pieces to its client.
