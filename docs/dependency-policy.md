# Dependency Distribution Policy

Matsya Reef distributes local integration contracts. It does not host agent execution and does not silently redistribute third-party products.

## Source classes

- `reefArtifact`: a Matsya-owned or explicitly redistributable archive stored under an agent version. The manifest must include platform, architecture, license, provenance, SHA-256, and an immutable layout.
- `officialRegistry`: a package downloaded from its official package registry. Every package is pinned in `seeds/dependency-lock.json` with an exact version and registry integrity value. Matsya installs it into the selected agent's private directory with lifecycle scripts disabled.
- `externalCommand`: a binary already managed by the user. Reef declares detection and health checks but never imports or replaces the executable automatically.
- `userGuided`: an external installer or command sequence that requires the user to review and execute it. The package records the reason and vendor instructions.

## Installation rules

Matsya downloads one selected integration package, verifies its archive SHA-256, and performs only the operations listed in the package setup contract. Package installation is agent-local, uses the declared package manager, and passes `--ignore-scripts`. Setup state is written atomically to `${agentStorage}/.matsya/setup-state.json`; failed or cancelled setup removes the success marker and partial state.

A matching version and integrity record is reused without another installation. Updates are a new Reef commit and package version. Matsya must retain the previous complete state until the replacement passes verification and health checks, then atomically switch the active marker. A failed update rolls back to the previous complete state.

The committed direct lock in `seeds/dependency-lock.json` is paired with the generated npm v3 transitive lock in `seeds/npm-lock.json`. A registry refresh cannot change a managed dependency without changing both locks, generated manifests, package archives, checksums, and changelog in a pull request.
