## quant-p1

Quantization maps a real number to one of a finite set of codes. A scale sets the distance between neighboring reconstructed values; the zero point identifies the code for zero. Rounding merges nearby numbers, and clipping maps values outside the representable range to an endpoint.

## quant-axis-note

The teaching quantizer uses unsigned integer codes, affine scales and round-to-nearest with ties to even. Blue marks the original value; orange marks its reconstruction. The segment below the scale shows the reconstruction error. The endpoints shown are the representable values after choosing the integer zero point.

## quant-scale-detail

For a nonzero calibrated range $[a,b]$ containing zero, $k$ bits give codes $0 … 2^k-1$. The scale $s$ sets the spacing between reconstructed values; the zero point $z$ is the integer code for zero. First choose $s$ and $z$, then use the same quantize/reconstruct operation for each number.

## quant-rounding-result

Rounding merges values within the same quantization bin.

## quant-clipping-result

The code is clipped to an endpoint. Values beyond that endpoint lose their distance from the representable range.

## quant-matrix-p1

A large weight stretches a shared range. Smaller groups can give ordinary weights a finer scale, while adding scale and zero-point metadata. Inspect reconstructed weights and the resulting layer output. Weight reconstruction error alone does not determine task quality.

## quant-matrix-note

The same input vector goes through the original and reconstructed layer. Select a weight to inspect its code and group scale. The storage model assumes packed weight bits plus one float32 scale and one int32 zero point per group; a tiny matrix can spend more on metadata than it saves on weights. Error curves use float64 arithmetic for this matrix.

## estimate-warning

**ESTIMATED — no benchmark was run.** Quality, speed and occupied GPU memory below are illustrative estimates. They are not results from a paper, a GitHub benchmark or a local run.

## tradeoffs-p1

Compare three separate quantities: task quality; output tokens per second after the first token; and occupied GPU memory split into weights, KV-cache and runtime expenses. The x-axis is nominal weight compression relative to 16-bit storage. It does not imply the same reduction in total memory.

## tradeoffs-bet

**Choose first:** which configuration meets both the memory budget and the quality requirement? Reveal the estimated curves to check your choice.

## tradeoffs-note

Estimated rows describe a single hypothetical workload. The INT8 example is slower than FP16; lower bit width alone does not establish a speedup. Actual outcomes depend on the checkpoint, quantizer, kernel, accelerator and request mix. Quantizing weights leaves the FP16 KV-cache in this example unchanged.
