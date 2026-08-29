import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const index = readJson(join(root, 'index.json'))
const seen = new Set()

assert(index.schemaVersion, 'index.schemaVersion is required')
assert(index.displayName === 'Matsya Reef', 'index.displayName must be Matsya Reef')
assert(Array.isArray(index.agents), 'index.agents must be an array')
assert(index.agents.length === 41, `expected 41 agents, found ${index.agents.length}`)

for (const agent of index.agents) {
  assert(!seen.has(agent.id), `duplicate agent id: ${agent.id}`)
  seen.add(agent.id)
  assert(agent.name, `${agent.id} name is required`)
  assert(agent.description, `${agent.id} description is required`)
  assert(agent.latestVersion, `${agent.id} latestVersion is required`)
  assert(['builtin', 'stdio', 'acp', 'sidecar', 'http'].includes(agent.runtimeType), `${agent.id} has invalid runtimeType`)

  const manifestPath = join(root, 'agents', agent.id, 'manifest.json')
  const packageManifestPath = join(root, 'agents', agent.id, 'package', 'matsya-agent.json')
  const packagePath = join(root, 'agents', agent.id, 'versions', agent.latestVersion, 'package.tgz')
  const shaPath = join(root, 'agents', agent.id, 'versions', agent.latestVersion, 'sha256.txt')
  const sourceShaPath = join(root, 'agents', agent.id, 'versions', agent.latestVersion, 'source.sha256')

  assert(existsSync(manifestPath), `${agent.id} manifest.json is missing`)
  assert(existsSync(packageManifestPath), `${agent.id} package matsya-agent.json is missing`)
  assert(existsSync(packagePath), `${agent.id} package.tgz is missing`)
  assert(existsSync(shaPath), `${agent.id} sha256.txt is missing`)
  assert(existsSync(sourceShaPath), `${agent.id} source.sha256 is missing`)
  assert(statSync(packagePath).size > 0, `${agent.id} package.tgz is empty`)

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
