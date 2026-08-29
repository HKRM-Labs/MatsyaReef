import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const seed = readJson(join(root, 'seeds', 'agents.json'))
const research = readJson(join(root, 'seeds', 'agent-research.json'))
const seedIds = new Set(seed.agents.map((agent) => agent.id))
const researchIds = new Set()
const allowedStatuses = new Set(['verified', 'partial', 'ambiguous', 'unverified'])

assert(research.agents.length === seed.agents.length, 'research must have one record per seed agent')
for (const record of research.agents) {
  assert(!researchIds.has(record.id), `duplicate research record: ${record.id}`)
  researchIds.add(record.id)
  assert(seedIds.has(record.id), `research record is not in the agent seed: ${record.id}`)
  assert(allowedStatuses.has(record.status), `${record.id} has an invalid research status`)
  assert(Array.isArray(record.sources) && record.sources.length > 0, `${record.id} needs a source`)
  assert(record.sources.every((source) => /^https?:\/\//.test(source)), `${record.id} has a non-web source`)
  if (record.integration?.protocol === 'acp') {
    assert(record.integration.entryCommand, `${record.id} ACP integration needs an entry command`)
    assert(Array.isArray(record.integration.entryArgs), `${record.id} ACP integration needs entryArgs`)
  }
  for (const field of [
    ...(record.capabilities?.confirmed ?? []),
    ...(record.capabilities?.runtime ?? []),
    ...(record.capabilities?.unsupported ?? []),
  ]) {
    assert(/^[a-z][A-Za-z0-9]*$/.test(field), `${record.id} has invalid capability key ${field}`)
  }
  assert(!JSON.stringify(record).match(/(api[_-]?key|token|secret)\s*[:=]\s*['"][^'"]+/i), `${record.id} research contains a possible secret`)
}
for (const id of seedIds) assert(researchIds.has(id), `missing research record: ${id}`)

console.log(`Tested ${research.agents.length} per-agent research contracts.`)

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}
