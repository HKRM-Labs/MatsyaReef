import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const index = readJson(join(root, 'index.json'))
const seed = readJson(join(root, 'seeds', 'agents.json'))
const profileCatalog = readJson(join(root, 'seeds', 'agent-profiles.json'))
const researchCatalog = readJson(join(root, 'seeds', 'agent-research.json'))
const dependencyLock = readJson(join(root, 'seeds', 'dependency-lock.json'))
const npmLock = readJson(join(root, 'seeds', 'npm-lock.json'))
const protocolContracts = readJson(join(root, 'protocols', 'protocol-contracts.json'))
const researchById = new Map(researchCatalog.agents.map((record) => [record.id, record]))
const seen = new Set()

assert(index.schemaVersion, 'index.schemaVersion is required')
assert(index.displayName === 'Matsya Reef', 'index.displayName must be Matsya Reef')
assert(Array.isArray(index.agents), 'index.agents must be an array')
assert(index.agents.length === 49, `expected 49 agents, found ${index.agents.length}`)
assert(seed.agents.length === index.agents.length, 'seed and generated agent counts differ')
assert(researchCatalog.agents.length === seed.agents.length, 'research and seed agent counts differ')
assert(dependencyLock.schemaVersion, 'dependency lock schemaVersion is required')
assert(dependencyLock.policy?.registry, 'dependency lock registry is required')
assert(dependencyLock.policy?.minimumTools?.node, 'dependency lock minimum Node version is required')
assert(dependencyLock.policy?.installScripts === 'disabled', 'managed install scripts must be disabled')
assert(dependencyLock.policy?.transitiveLockfile === 'seeds/npm-lock.json', 'transitive npm lockfile is required')
assert(npmLock.lockfileVersion === 3 && npmLock.packages?.[''], 'committed npm lockfile is incomplete')
assert(Object.keys(protocolContracts.supported ?? {}).length > 0, 'supported protocol contracts are required')

const seedIds = new Set(seed.agents.map((agent) => agent.id))
assert(seedIds.size === seed.agents.length, 'seed contains duplicate agent ids')
assert(researchById.size === researchCatalog.agents.length, 'research contains duplicate agent ids')

for (const agent of index.agents) {
  assert(!seen.has(agent.id), `duplicate agent id: ${agent.id}`)
  seen.add(agent.id)
  assert(agent.name, `${agent.id} name is required`)
  assert(agent.description, `${agent.id} description is required`)
  assert(agent.latestVersion, `${agent.id} latestVersion is required`)
  assert(['builtin', 'stdio', 'acp', 'sidecar', 'http'].includes(agent.runtimeType), `${agent.id} has invalid runtimeType`)
  assert(typeof agent.protocol === 'string', `${agent.id} protocol is required`)
  assert(typeof agent.packageClass === 'string', `${agent.id} packageClass is required`)
  assert(Array.isArray(agent.executables), `${agent.id} executables array is required in index.json`)
  assert(protocolContracts.supported[agent.protocol], `${agent.id} uses a protocol without a supported contract`)

  const seedAgent = seed.agents.find((candidate) => candidate.id === agent.id)
  assert(seedAgent, `${agent.id} is missing from seeds/agents.json`)
  const research = researchById.get(agent.id)
  assert(research, `${agent.id} is missing from seeds/agent-research.json`)
  assert(['verified', 'partial', 'ambiguous', 'unverified'].includes(research.status), `${agent.id} has invalid research status`)
  assert(Array.isArray(research.sources) && research.sources.length > 0, `${agent.id} must have at least one research source`)
  for (const source of research.sources) {
    assert(/^https?:\/\//.test(source), `${agent.id} has an invalid research source URL`)
  }
  const profile = {
    ...profileCatalog.defaults,
    ...(profileCatalog.profiles[agent.id] ?? {}),
    ...(research.integration ?? {}),
  }
  assert(profile.packageClass, `${agent.id} has no resolved package class`)
  assert((profile.runtimeType ?? seedAgent.runtimeType) === agent.runtimeType, `${agent.id} runtimeType profile mismatch`)

  const manifestPath = join(root, 'agents', agent.id, 'manifest.json')
  const packageManifestPath = join(root, 'agents', agent.id, 'package', 'matsya-agent.json')
  const runtimePath = join(root, 'agents', agent.id, 'package', 'contributes', 'runtime.json')
  const dependenciesPath = join(root, 'agents', agent.id, 'package', 'contributes', 'dependencies.json')
  const setupPath = join(root, 'agents', agent.id, 'package', 'contributes', 'setup.json')
  const healthPath = join(root, 'agents', agent.id, 'package', 'contributes', 'health.json')
  const permissionsPath = join(root, 'agents', agent.id, 'package', 'contributes', 'permissions.json')
  const capabilityPath = join(root, 'agents', agent.id, 'package', 'contributes', 'capabilities.json')
  const discoveryPath = join(root, 'agents', agent.id, 'package', 'contributes', 'discovery.json')
  const modesPath = join(root, 'agents', agent.id, 'package', 'contributes', 'modes.json')
  const modelsPath = join(root, 'agents', agent.id, 'package', 'contributes', 'models.json')
  const commandsPath = join(root, 'agents', agent.id, 'package', 'contributes', 'commands.json')
  const skillsPath = join(root, 'agents', agent.id, 'package', 'contributes', 'skills.json')
  const mcpPath = join(root, 'agents', agent.id, 'package', 'contributes', 'mcp.json')
  const aionUiPath = join(root, 'agents', agent.id, 'package', 'contributes', 'aionui.json')
  const researchPath = join(root, 'agents', agent.id, 'package', 'contributes', 'research.json')
  const packagePath = join(root, 'agents', agent.id, 'versions', agent.latestVersion, 'package.tgz')
  const shaPath = join(root, 'agents', agent.id, 'versions', agent.latestVersion, 'sha256.txt')
  const sourceShaPath = join(root, 'agents', agent.id, 'versions', agent.latestVersion, 'source.sha256')

  assert(existsSync(manifestPath), `${agent.id} manifest.json is missing`)
  assert(existsSync(packageManifestPath), `${agent.id} package matsya-agent.json is missing`)
  assert(existsSync(runtimePath), `${agent.id} runtime contribution is missing`)
  assert(existsSync(dependenciesPath), `${agent.id} dependency contribution is missing`)
  assert(existsSync(setupPath), `${agent.id} setup contribution is missing`)
  assert(existsSync(healthPath), `${agent.id} health contribution is missing`)
  assert(existsSync(permissionsPath), `${agent.id} permission contribution is missing`)
  for (const [path, label] of [
    [capabilityPath, 'capability'],
    [discoveryPath, 'discovery'],
    [modesPath, 'mode'],
    [modelsPath, 'model'],
    [commandsPath, 'command'],
    [skillsPath, 'skill'],
    [mcpPath, 'MCP'],
    [aionUiPath, 'Aion UI'],
    [researchPath, 'research'],
  ]) {
    assert(existsSync(path), `${agent.id} ${label} contribution is missing`)
  }
  assert(existsSync(packagePath), `${agent.id} package.tgz is missing`)
  assert(existsSync(shaPath), `${agent.id} sha256.txt is missing`)
  assert(existsSync(sourceShaPath), `${agent.id} source.sha256 is missing`)
  assert(statSync(packagePath).size > 0, `${agent.id} package.tgz is empty`)

  const packageManifest = readJson(packageManifestPath)
  assert(packageManifest.id === agent.id, `${agent.id} package id mismatch`)
  assert(packageManifest.version === agent.latestVersion, `${agent.id} package version mismatch`)
  assert(packageManifest.runtime?.type === agent.runtimeType, `${agent.id} package runtime mismatch`)
  assert(packageManifest.runtime?.protocol === agent.protocol, `${agent.id} package protocol mismatch`)
  assert(Array.isArray(packageManifest.dependencies), `${agent.id} package dependencies must be an array`)
  assert(packageManifest.setup && Array.isArray(packageManifest.setup.steps), `${agent.id} package setup is incomplete`)
  assert(packageManifest.capabilityDiscovery?.schemaVersion, `${agent.id} capability discovery is incomplete`)
  const confirmedCapabilities = new Set(research.capabilities?.confirmed ?? [])
  for (const [field, value] of Object.entries(packageManifest.capabilities ?? {})) {
    if (value === true) assert(agent.runtimeType === 'builtin' || confirmedCapabilities.has(field), `${agent.id} claims ${field} without research confirmation`)
  }
  for (const [field, value] of Object.entries(packageManifest.contributes.capabilities?.fields ?? {})) {
    if (value.supported === true) assert(agent.runtimeType === 'builtin' || confirmedCapabilities.has(field), `${agent.id} capability contract claims ${field} without research confirmation`)
  }
  assert(packageManifest.dependencyPolicy?.schemaVersion === dependencyLock.schemaVersion, `${agent.id} dependency policy schema mismatch`)
  assert(packageManifest.setup?.state?.atomicWrite === true, `${agent.id} setup state must be atomic`)
  assert(packageManifest.setup?.state?.removeOnFailure === true, `${agent.id} setup state must be failure-safe`)
  for (const dependency of packageManifest.dependencies) {
    assert(['reefArtifact', 'officialRegistry', 'externalCommand', 'userGuided'].includes(dependency.source?.kind), `${agent.id}/${dependency.id} has invalid dependency source`)
    if (dependency.type !== 'managedPackage') continue
    assert(dependency.source.kind === 'officialRegistry', `${agent.id}/${dependency.id} must use officialRegistry`)
    assert(dependency.source.registry === dependencyLock.policy.registry, `${agent.id}/${dependency.id} registry mismatch`)
    assert(['npm', 'bun'].includes(dependency.source.manager), `${agent.id}/${dependency.id} has invalid package manager`)
    for (const specifier of dependency.packages ?? []) {
      const { name, version } = splitPackage(specifier)
      const locked = dependencyLock.packages[name]
      assert(locked?.version === version, `${agent.id}/${dependency.id} package is not pinned: ${specifier}`)
      assert(dependency.integrity?.[specifier] === locked.integrity, `${agent.id}/${dependency.id} integrity mismatch: ${specifier}`)
      assert(npmLock.packages[`node_modules/${name}`]?.version === version, `${agent.id}/${dependency.id} transitive lock mismatch: ${specifier}`)
    }
  }

  if (agent.protocol === 'acp') {
    assert(existsSync(join(root, 'agents', agent.id, 'package', 'contributes', 'acp.json')), `${agent.id} ACP contribution is missing`)
  }
  if (agent.protocol === 'stdio') assert(existsSync(join(root, 'agents', agent.id, 'package', 'contributes', 'stdio.json')), `${agent.id} stdio contribution is missing`)
  if (agent.protocol === 'builtin') assert(existsSync(join(root, 'agents', agent.id, 'package', 'contributes', 'builtin.json')), `${agent.id} builtin contribution is missing`)
  if (agent.runtimeType === 'sidecar') {
    assert(existsSync(join(root, 'agents', agent.id, 'package', 'contributes', 'sidecar.json')), `${agent.id} sidecar contribution is missing`)
  }

  const aionUi = readJson(aionUiPath)
  if (aionUi.verified) {
    assert(typeof aionUi.extension === 'string', `${agent.id} verified Aion UI reference has no extension`)
    assert(existsSync(join(root, 'references', 'aionhub', 'extensions', aionUi.extension)), `${agent.id} AionHub reference extension is missing`)
  }

  const packageResearch = readJson(researchPath)
  assert(packageResearch.id === agent.id, `${agent.id} research id mismatch`)
  assert(packageResearch.status === research.status, `${agent.id} research status mismatch`)
  assert(packageResearch.sources.length > 0, `${agent.id} packaged research has no sources`)

  const expectedSha = readFileSync(shaPath, 'utf8').trim()
  const actualSha = sha256File(packagePath)
  assert(expectedSha === actualSha, `${agent.id} sha256 mismatch`)
  assert(agent.sha256 === actualSha, `${agent.id} index sha256 mismatch`)
}

console.log(`Validated ${index.agents.length} Matsya Reef agents.`)

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

function splitPackage(specifier) {
  const name = specifier.startsWith('@') ? `@${specifier.slice(1).split('@')[0]}` : specifier.split('@')[0]
  return { name, version: specifier.slice(name.length + 1) }
}
