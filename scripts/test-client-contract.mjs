import { readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const registry = JSON.parse(await readFile(join(root, 'runtime-registry.json'), 'utf8'))
const contract = await readFile(join(root, 'docs', 'reef-client-contract.md'), 'utf8')

assert(typeof registry.schemaVersion === 'string' && registry.schemaVersion.length > 0, 'registry schemaVersion is required')
assert(registry.agents.length === 49, `expected 49 agents, found ${registry.agents.length}`)
for (const agent of registry.agents) {
  assert(agent.id && agent.name && agent.latestVersion, `${agent.id || 'agent'} identity/version is incomplete`)
  assert(agent.manifest?.schemaVersion, `${agent.id} manifest schemaVersion is required`)
  assert(agent.packageUrl && /^[a-f0-9]{64}$/i.test(agent.sha256), `${agent.id} package integrity is incomplete`)
  assert(agent.manifest.runtime?.type, `${agent.id} runtime type is required`)
  assert(agent.manifest.runtime?.protocol, `${agent.id} runtime protocol is required`)
  assert(Array.isArray(agent.manifest.dependencies), `${agent.id} dependencies must be an array`)
  assert(agent.manifest.setup && agent.manifest.healthCheck && agent.manifest.permissions, `${agent.id} lifecycle contract is incomplete`)
  const confirmed = new Set(agent.manifest.research?.capabilities?.confirmed ?? [])
  for (const [field, value] of Object.entries(agent.manifest.capabilities ?? {})) {
    if (value === true) assert(agent.manifest.runtime.type === 'builtin' || confirmed.has(field), `${agent.id} claims ${field} without evidence`)
  }
}

for (const required of [
  'Registry', 'Package', 'Runtime', 'Setup', 'Capability discovery',
  'schemaVersion', 'SHA-256', 'offline', 'Authentication',
]) {
  assert(contract.toLowerCase().includes(required.toLowerCase()), `client contract is missing ${required}`)
}

console.log(`Validated Matsya Reef client contract for ${registry.agents.length} agents.`)

function assert(condition, message) {
  if (!condition) throw new Error(message)
}
