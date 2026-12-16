# Matsya Reef

![Matsya Reef banner](banner.png)

Matsya Reef is the public agent registry for Matsya.

It stores lightweight, on-demand local integration packages for Matsya agents. Matsya uses this repository to discover available agents, download only the selected agent's package, verify it, install it into local user storage, check dependencies, and run the agent locally.

Matsya Reef does not run agents in the cloud. It distributes metadata, manifests, setup rules, ACP adapter definitions, sidecar files, health checks, and package releases that Matsya can use on the user's own machine.

## Repository Shape

```text
MatsyaReef/
  index.json
  runtime-registry.json        # Rust-consumable aggregate runtime contract
  agents/
    {agent-id}/
      manifest.json
      package/
        matsya-agent.json
          contributes/
            runtime.json
            capabilities.json
            discovery.json
            modes.json
            models.json
            commands.json
            skills.json
            mcp.json
            aionui.json
            research.json
            dependencies.json
          setup.json
          health.json
          permissions.json
          acp.json           # ACP agents only
          sidecar.json          # sidecar agents only
          http.json             # HTTP agents only
        adapters/
          aionhub/            # copied AionHub adapter reference, when available
      versions/
        1.0.0/
          package.tgz
          sha256.txt
          source.sha256
          changelog.md
  seeds/
    agents.json
    agent-profiles.json
    agent-research.json
    dependency-lock.json       # exact direct package versions and integrity
    npm-lock.json               # committed npm v3 transitive lock
  protocols/
    protocol-contracts.json    # supported and reserved lifecycle contracts
  schemas/
    registry-index.schema.json
    agent-manifest.schema.json
    agent-capability.schema.json
    agent-research.schema.json
  scripts/
    generate-registry.mjs
    generate-capability-matrix.mjs
    validate-registry.mjs
    test-runtime-registry.mjs
    test-packages.mjs
    test-research.mjs
    test-protocol-contracts.mjs
    test-setup-contract.mjs
    probe-agent.mjs
    test-local-runtime.mjs
```

## Agent Package Rule

One agent gets one dedicated folder under `agents/`.

Most third-party agents are represented by a Matsya integration package, not by redistributing the full third-party product. For example, a Claude Code package can contain Matsya metadata, command detection, setup guidance, health checks, and runtime configuration for the local `claude` command.

The package can also declare agent-local package dependencies or Matsya-owned adapter/sidecar files. The external agent binary, API key, and model files are not silently copied into the package.

Every package also includes a capability contract. It describes stable facts
and the exact local discovery steps for models, modes, configuration options,
slash commands, skills, MCP transports, permissions, sessions, and other
runtime features. ACP runtime responses take precedence over static metadata;
unknown values remain unknown so the UI does not show controls that the local
agent cannot support.

The initial profiles mirror the working Matsya catalog and the available AionHub ACP integrations. A profile is complete when it declares its runtime, transport, command alternatives, dependency checks, setup steps, health check, permissions, and any ACP, sidecar, or HTTP contribution required by that runtime.

`seeds/agent-research.json` is the per-agent evidence record. It stores the
research date, source URLs, verification status, local command, install path,
protocol, capability evidence, model/mode/command discovery, skills, and MCP
transport notes. `verified` means the public source supports the declared
integration shape; `partial`, `ambiguous`, and `unverified` entries remain
installable only through explicitly gated local/manual paths until the missing
evidence is added.

The `references/aionhub` directory contains the upstream AionHub extension
manifests, install scripts, and resources for concrete adapters. They are
reference assets for the Rust runtime integration, not a replacement for the
Matsya application and not a license to run arbitrary installer code.

## Local-First Runtime

The expected product flow is:

1. Matsya loads the embedded `runtime-registry.json`, then uses its validated local cache when one exists. Normal startup does not contact Reef.
2. The user chooses an agent.
3. Matsya downloads only that agent's package and its declared adapter assets.
4. Matsya verifies `sha256`.
5. Matsya extracts the package locally.
6. Matsya automatically installs typed, agent-local dependencies and records setup state.
7. Matsya reads the selected package's dependency, environment, auth, mode, command, skill, MCP, and permission contracts.
8. Matsya starts the agent locally and performs the declared protocol connection.

The registry is static distribution, not an execution service. `index.json`, `runtime-registry.json`, and the package URLs are the remote read API; the Rust runtime manager in Matsya performs installation and process management locally. Packages never run install scripts automatically. Managed package lifecycle scripts are disabled during setup. Managed packages are installed automatically into the selected agent's private directory; external binaries, credentials, and model files remain user-managed local dependencies. A registry refresh is an explicit update action, not a startup action. A matching local package is reused without another Reef download, and a completed setup is reused without running its dependency installer again.

The stable client contract is documented in `docs/reef-client-contract.md`.
Dependency source and update rules are documented in `docs/dependency-policy.md`.
Connection lifecycle rules are documented in `docs/protocol-contracts.md`.

## Development

Generate the registry after editing `seeds/agents.json`:

```bash
npm run generate
```

Validate generated files:

```bash
npm run validate
```

Build and validate together:

```bash
npm test
```

The package test opens every generated archive and confirms that its runtime, dependency, setup, health, permission, and protocol-specific contribution files are actually present inside the downloadable package.

The protocol test verifies every emitted protocol against its lifecycle fixture.
The setup test verifies source policy, exact package pins, direct and transitive
lock agreement, disabled install scripts, atomic state/retry behavior, and
Windows launcher resolution.

The generated `docs/agent-capability-matrix.md` and
`docs/agent-capability-matrix.json` files summarize the evidence and runtime
discovery contract for all 49 agents. The matrix deliberately keeps uncertain
capabilities marked as unknown instead of inventing UI controls for them.

To probe an already-installed local agent without starting a session, run
`npm run probe -- <agent-id>`. The probe uses only the package's safe health
command, normally `--version`; it never installs a dependency or sends a user
prompt. `npm run probe -- --all` checks every declared health command and is
expected to report missing commands on machines where those agents are not
installed.

For an isolated setup and ACP handshake test, use `npm run test:local --
--setup --acp <agent-id>`. It installs only into a temporary directory, sends
`initialize` and `session/new`, never sends a prompt, and removes the temporary
directory when finished. Use `npm run test:local -- --dry-run --all` to inspect
all plans without downloading or changing files.
