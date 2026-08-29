# Matsya Reef Architecture

Matsya Reef is a registry of local agent integration packages.

The repository is intentionally static-first. Matsya can read `index.json`, download one selected package, verify it, and install it locally without needing a registry server.

## Key Rules

- One agent has one folder under `agents/`.
- `index.json` is the catalog Matsya reads first.
- `manifest.json` is the public per-agent metadata.
- `package/` contains files that are packed into the downloadable agent package.
- `versions/{version}/package.tgz` is immutable after release.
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

The package also exposes contribution files for the runtime manager:

- `contributes/runtime.json` is the common launch contract.
- `contributes/dependencies.json` describes external commands, managed packages, managed binaries, and official installers.
- `contributes/setup.json` describes the user-visible setup flow.
- `contributes/health.json` describes the readiness probe.
- `contributes/permissions.json` describes requested capabilities.
- `contributes/acp.json` is present for ACP transports.
- `contributes/sidecar.json` is present for locally managed sidecars.
- `contributes/http.json` is present for locally managed HTTP runtimes.

This lets Matsya install and run agents without hardcoding each agent into the app.

## Profile Sources

`seeds/agents.json` is the 41-agent catalog copied from Matsya's current Rust/UI agent registry. `seeds/agent-profiles.json` adds the runtime-specific contract. The eight AionHub-derived profiles retain their reference adapter and installer package information; the remaining agents use Matsya's existing local executable detection and execution behavior until an official managed installer is added.

This distinction is deliberate. A registry package can be downloaded dynamically without claiming ownership of, or redistributing, an upstream agent product.
