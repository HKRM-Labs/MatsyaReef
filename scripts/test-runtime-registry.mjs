import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..')
const index = readJson(join(root, 'index.json'))
const runtime = readJson(join(root, 'runtime-registry.json'))

if (runtime.agents.length !== index.agents.length) {
  throw new Error(`Runtime registry has ${runtime.agents.length} agents; index has ${index.agents.length}.`)
}

const indexIds = new Set(index.agents.map((agent) => agent.id))
for (const agent of runtime.agents) {
  if (!indexIds.has(agent.id)) throw new Error(`Runtime registry contains unknown agent ${agent.id}.`)
  if (!agent.manifest?.runtime) throw new Error(`Missing runtime manifest for ${agent.id}.`)
  if (!agent.packageUrl || !/^[a-f0-9]{64}$/i.test(agent.sha256)) {
    throw new Error(`Missing package integrity metadata for ${agent.id}.`)
  }
}

console.log(`Tested ${runtime.agents.length} runtime registry entries.`)

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}
