# Protocol Contracts

The generated agent manifest selects the connection strategy. Matsya must not infer ACP from an interactive CLI name, and it must not render a sidecar or HTTP control for a package that does not declare a real lifecycle.

## Supported classes

- `builtin`: Matsya-owned runtime with internal session, prompt, cancellation, and shutdown lifecycle.
- `stdio`: local executable using declared stdin/stdout/stderr behavior and exit handling.
- `acp`: local executable or adapter using JSON-RPC over stdio with `initialize`, `session/new`, prompt, cancellation, and shutdown.

Every supported class has a contribution fixture in `protocols/protocol-contracts.json` and a generated contribution file inside each applicable package.

## Reserved classes

`sidecar`, `http`, and `sdk` are modeled as reserved extension points. They are not emitted for any current catalog entry because there is no reviewed real implementation to test. Adding one requires a manifest, lifecycle contribution, readiness/authentication behavior, shutdown ownership, and a conformance fixture before it can be published.

Unknown or incomplete protocol records fail validation and remain setup-required. They never fall back to an interactive command pretending to be ACP.
