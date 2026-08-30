import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const registry = JSON.parse(await readFile(resolve(root, 'runtime-registry.json'), 'utf8'))
const contracts = JSON.parse(await readFile(resolve(root, 'protocols/protocol-contracts.json'), 'utf8'))
const supported = Object.keys(contracts.supported)
const counts = Object.fromEntries(supported.map((protocol) => [protocol, 0]))

for (const [protocol, contract] of Object.entries(contracts.supported)) {
  assert(contract.runtimeType, `${protocol} runtimeType is required`)
  assert(contract.transport, `${protocol} transport is required`)
  assert(contract.lifecycle.length > 0, `${protocol} lifecycle is empty`)
}
for (const [protocol, contract] of Object.entries(contracts.reserved)) {
  assert(contract.reason && contract.requiredLifecycle.length > 0, `${protocol} reserved contract is incomplete`)
  assert(!contracts.supported[protocol], `${protocol} cannot be both supported and reserved`)
}

for (const agent of registry.agents) {
  const protocol = agent.protocol
  assert(contracts.supported[protocol], `${agent.id} uses unsupported protocol ${protocol}`)
  counts[protocol]++
  assert(agent.manifest.runtime.protocol === protocol, `${agent.id} runtime protocol mismatch`)
  if (protocol === 'builtin') assert(agent.manifest.runtime.entry.builtinId === agent.id, `${agent.id} builtin entry is incomplete`)
  if (protocol === 'stdio' || protocol === 'acp') assert(agent.manifest.runtime.entry.command, `${agent.id} ${protocol} command is missing`)
}

for (const [protocol, count] of Object.entries(counts)) assert(count > 0, `no conformance agent for ${protocol}`)
assert(!registry.agents.some((agent) => ['sidecar', 'http', 'sdk'].includes(agent.protocol)), 'reserved protocol emitted without reviewed implementation')
console.log(`Validated protocol contracts for ${registry.agents.length} agents: ${Object.entries(counts).map(([key, value]) => `${key}=${value}`).join(', ')}.`)

function assert(condition, message) {
  if (!condition) throw new Error(message)
}
