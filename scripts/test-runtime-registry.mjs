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
  const entry = agent.manifest.runtime.entry
  if (agent.id === 'codex' && (entry.resolve !== 'agent-local-bin' || !entry.command.includes('codex-acp'))) {
    throw new Error('Codex ACP runtime must resolve to the local codex-acp adapter, never the interactive TUI.')
  }
  if (agent.protocol === 'acp' && entry.resolve === 'agent-local-bin') {
    if (!entry.command.includes('${agentStorage}/node_modules/.bin/')) {
      throw new Error(`Local ACP entry is not agent-local for ${agent.id}.`)
    }
    if (!entry.package) throw new Error(`Local ACP entry has no package for ${agent.id}.`)
    const managed = agent.manifest.dependencies?.find((dependency) => dependency.type === 'managedPackage')
    if (!managed) throw new Error(`Local ACP entry has no managed packages for ${agent.id}.`)
    if (!managed.packages.every((value) => /^(?:@[^/]+\/[^@]+|[^@]+)@[^@]+$/.test(value))) {
      throw new Error(`Managed packages are not pinned for ${agent.id}.`)
    }
    if (!managed.integrity || Object.keys(managed.integrity).length !== managed.packages.length) {
      throw new Error(`Managed package integrity metadata is incomplete for ${agent.id}.`)
    }
  }
}

console.log(`Tested ${runtime.agents.length} runtime registry entries.`)

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}
