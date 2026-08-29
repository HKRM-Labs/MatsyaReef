import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const index = readJson(join(root, 'index.json'))

for (const agent of index.agents) {
  const packagePath = join(root, 'agents', agent.id, 'versions', agent.latestVersion, 'package.tgz')
  assert(existsSync(packagePath), `${agent.id} archive is missing`)

  const entries = new Set(
    execFileSync('tar', ['-tzf', packagePath], { encoding: 'utf8' })
      .split(/\r?\n/)
      .filter(Boolean)
      .map((entry) => entry.replace(/^\.\//, '').replace(/\/$/, '')),
  )

  for (const required of [
    'matsya-agent.json',
    'README.md',
    'icon.svg',
    'contributes/runtime.json',
    'contributes/dependencies.json',
    'contributes/setup.json',
    'contributes/health.json',
    'contributes/permissions.json',
  ]) {
    assert(entries.has(required), `${agent.id} archive is missing ${required}`)
  }

  if (agent.protocol === 'acp') {
    assert(entries.has('contributes/acp.json'), `${agent.id} archive is missing contributes/acp.json`)
  }
  if (agent.runtimeType === 'sidecar') {
    assert(entries.has('contributes/sidecar.json'), `${agent.id} archive is missing contributes/sidecar.json`)
  }
  if (agent.runtimeType === 'http') {
    assert(entries.has('contributes/http.json'), `${agent.id} archive is missing contributes/http.json`)
  }
}

console.log(`Tested ${index.agents.length} Matsya Reef package archives.`)

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}
