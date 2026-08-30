# Matsya Reef Client Contract

Matsya Reef is a read-only distribution API for local agent integrations. It
does not execute an agent or host a model.

## Registry

Matsya ships with `runtime-registry.json` and uses a validated local registry
cache when available. Normal startup and agent detection do not request the
remote registry. The raw repository URL is used only by an explicit refresh or
update action. The registry contains `schemaVersion`, display metadata, and one
`agents` entry per agent. Each entry contains the stable agent ID, latest package
version, runtime protocol, package URL, and SHA-256 checksum, plus the complete
embedded `matsya-agent.json` manifest.

Matsya must validate the registry before replacing its embedded or cached
registry. An invalid remote response is ignored and the last validated cache,
then the embedded registry, is used, so offline startup remains supported.

## Package

Each package URL is a gzip tar archive. Matsya must verify the declared SHA-256
before extraction and reject absolute paths, parent traversal, symbolic links,
and hard links. The archive contains the integration contract and adapter
assets. It is not a copy of the third-party agent's credentials or model data.

## Runtime

`runtime.entry.resolve: agent-local-bin` means the command is a path template
under the agent's local installation directory. Matsya resolves the platform
launcher (`.exe`, `.cmd`, or `.ps1` on Windows) without invoking a shell. Other
entries are user-managed local commands.

The protocol determines the connection lifecycle:

- `builtin`: Matsya-owned runtime.
- `stdio`: local command with the manifest's input/output contract.
- `acp`: local JSON-RPC process; Matsya sends `initialize`, then
  `session/new`, then session messages.
- `sidecar`: local managed process with a declared readiness and shutdown
  contract.
- `http`: local or user-configured endpoint with a declared health and request
  contract.
- `sdk`: a future typed local SDK contract; it must not be emitted until an
  implementation and fixture exist.

Existing installations that predate `agent-local-bin` must be treated as
legacy. Matsya must ignore their old global ACP command for connection, remove
only the matching agent/version Reef directory when its archive checksum
changes, and run setup again. User-installed CLI commands remain untouched.

## Setup

`dependencies` is declarative. Only typed, allowlisted operations may be
executed by Matsya. `managedPackage` supports the declared package manager and
installs into the agent-local directory as part of the download operation.
Re-running the operation is idempotent for a matching package/checksum. A
valid package found during agent detection is reconciled automatically once per
process in the same way; this is a local filesystem check and does not contact
Reef. Managed package lifecycle scripts are disabled. External installers,
external commands, and arbitrary shell strings
remain user-guided until a platform-specific implementation and test are
published.

The setup-ready state means the package checksum, dependency setup, and local
launcher resolution have succeeded. The connection-ready state is separate and
is only reached after launcher health and the protocol handshake. Authentication
is a separate state. This distinction prevents a downloaded package from being
reported as connected before Matsya has actually spoken to its local process.

## Capability discovery

Static contributions describe only verified facts. Runtime responses take
precedence for models, modes, commands, MCP capabilities, skills, and optional
features. Unknown values remain unknown and must not produce an enabled UI
control.
