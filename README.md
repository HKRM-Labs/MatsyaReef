# Matsya Reef

Matsya Reef is the public agent registry for Matsya.

It stores lightweight, on-demand local integration packages for Matsya agents. Matsya uses this repository to discover available agents, download only the selected agent's package, verify it, install it into local user storage, check dependencies, and run the agent locally.

Matsya Reef does not run agents in the cloud. It distributes metadata, manifests, setup rules, ACP adapter definitions, sidecar files, health checks, and package releases that Matsya can use on the user's own machine.

## Repository Shape

```text
MatsyaReef/
  index.json
  agents/
    {agent-id}/
      manifest.json
      package/
        matsya-agent.json
        contributes/
          runtime.json
          setup.json
          health.json
          permissions.json
      versions/
        1.0.0/
          package.tgz
          sha256.txt
          source.sha256
          changelog.md
  seeds/
    agents.json
  schemas/
    registry-index.schema.json
    agent-manifest.schema.json
  scripts/
    generate-registry.mjs
    validate-registry.mjs
```

## Agent Package Rule

One agent gets one dedicated folder under `agents/`.

Most third-party agents are represented by a Matsya integration package, not by redistributing the full third-party product. For example, a Claude Code package can contain Matsya metadata, command detection, setup guidance, health checks, and runtime configuration for the local `claude` command.

If Matsya owns a sidecar or adapter, the package may also include real local runtime files.

## Local-First Runtime

The expected product flow is:

1. Matsya loads `index.json`.
2. The user chooses an agent.
3. Matsya downloads only that agent's package.
4. Matsya verifies `sha256`.
5. Matsya extracts the package locally.
6. Matsya checks dependencies.
7. Matsya guides setup if required.
8. Matsya starts the agent locally.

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
