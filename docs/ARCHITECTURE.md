# Matsya Reef Architecture

Matsya Reef is a registry of local agent integration packages.

The repository is intentionally static-first. Matsya can read `index.json`, download one selected package, verify it, and install it locally without needing a registry server.

## Key Rules

- One agent has one folder under `agents/`.
- `index.json` is the catalog Matsya reads first.
- `manifest.json` is the public per-agent metadata.
- `package/` contains files that are packed into the downloadable agent package.
- `versions/{version}/package.tgz` is immutable after release.
- `seeds/dependency-lock.json` pins direct managed packages and registry integrity.
- `seeds/npm-lock.json` records the transitive npm dependency graph.
- `protocols/protocol-contracts.json` is the lifecycle fixture source for emitted protocols.
- Matsya runs agents locally.
- Matsya does not download every package at startup.

## Package Classes

- `builtin`: provided by Matsya itself.
- `stdio`: local command executed through stdin/stdout/stderr.
- `acp`: local command or adapter that speaks Agent Client Protocol.
- `sidecar`: local helper process managed by Matsya.
- `http`: local HTTP process or endpoint managed by Matsya.

## First Runtime Contract

Each package contains `matsya-agent.json` with:

- Runtime type.
- Protocol and transport.
- Entry command.
- Dependency checks.
- Agent-local managed package or binary requirements.
- Health check.
- Permissions.
- Assets.
- Compatibility.

The setup contract also declares the allowlisted operations, atomic state file,
retry/cancellation behavior, and network confirmation policy. Managed package
operations always use exact locked versions and disable lifecycle scripts.

The package also exposes contribution files for the runtime manager:

- `contributes/runtime.json` is the common launch contract.
- `contributes/dependencies.json` describes external commands, managed packages, managed binaries, and official installers.
- `contributes/setup.json` describes the user-visible setup flow.
- `contributes/health.json` describes the readiness probe.
- `contributes/permissions.json` describes requested capabilities.
- `contributes/capabilities.json` describes normalized feature support and
  whether each value is declared, runtime-discovered, unsupported, or unknown.
- `contributes/discovery.json` describes the local probes and runtime sequence.
- `contributes/modes.json` describes Plan, Build, Review, and other mode
  discovery and switching behavior.
- `contributes/models.json` describes model/provider discovery without storing
  a volatile model list in the registry.
- `contributes/commands.json` describes slash-command discovery and local
  command directories.
- `contributes/skills.json` describes native skill directories and the Matsya
  fallback loading strategy.
- `contributes/mcp.json` describes MCP transport and configuration discovery.
- `contributes/aionui.json` maps the contract to the Aion UI/AionHub reference
  behavior.
- `contributes/research.json` carries the per-agent source URLs, verification
  status, local install/runtime evidence, and known capability boundaries.
- `contributes/acp.json` is present for ACP transports.
- `contributes/sidecar.json` is present for locally managed sidecars.
- `contributes/http.json` is present for locally managed HTTP runtimes.

This lets Matsya install and run agents without hardcoding each agent into the app.

## Runtime Discovery

The Rust runtime manager should read the static contribution files, start the
selected local process, perform ACP `initialize` and `session/new` when ACP is
available, and cache one normalized capability snapshot for the UI. The
snapshot should include the actual models, modes, config options, commands,
MCP transports, authentication methods, sessions, and permissions reported by
the local agent.

For non-ACP agents, Matsya may run only declared safe probes such as
`--version`, `--help`, or an optional model-list command. A failed or missing
probe must produce `unknown`, never an invented capability. The UI should show
agent controls only when the snapshot says they are available.

The Aion UI reference uses `available_models`, `available_modes`,
`config_options`, and `available_commands` from ACP session data, and uses
`agentCapabilities.mcpCapabilities` for MCP transport support. Matsya Reef
preserves those mappings while keeping execution and permissions in the Rust
backend.

## Profile Sources

`seeds/agents.json` is the 41-agent catalog copied from Matsya's current Rust/UI agent registry. `seeds/agent-profiles.json` adds the stable runtime defaults. `seeds/agent-research.json` is the evidence layer that overrides those defaults when official documentation or source confirms a more precise command, protocol, installer, skill location, model/mode behavior, or MCP transport. The seven AionHub extension profiles currently available in the checked-out AionHub repository retain their reference adapter and installer package information; the remaining agents use their documented local executable contract, or an explicit manual/unknown state when evidence is incomplete.

Research status is intentionally part of the public manifest. Matsya should
show a verified integration as ready for its declared setup flow, while
partial, ambiguous, and unverified entries should expose only the controls
that are actually known and require manual confirmation for the rest. This
prevents a catalog name from becoming a false promise of launchability.

This distinction is deliberate. A registry package can be downloaded dynamically without claiming ownership of, or redistributing, an upstream agent product.
