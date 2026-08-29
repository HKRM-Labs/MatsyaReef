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
- Entry command.
- Dependency checks.
- Health check.
- Permissions.
- Assets.
- Compatibility.

This lets Matsya install and run agents without hardcoding each agent into the app.
