import { execFile } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const index = readJson(join(root, 'index.json'))
const requested = process.argv.slice(2)
const all = requested.includes('--all')
const ids = requested.filter((value) => value !== '--all')

if (!all && ids.length !== 1) {
  console.error('Usage: node scripts/probe-agent.mjs <agent-id>')
  console.error('       node scripts/probe-agent.mjs --all')
  process.exitCode = 2
} else {
  const agents = all ? index.agents : index.agents.filter((agent) => ids.includes(agent.id))
  if (!all && agents.length !== 1) {
    console.error(`Unknown agent id: ${ids[0]}`)
    process.exitCode = 2
  } else {
    const results = await Promise.all(agents.map((agent) => probe(agent)))
    for (const result of results) {
      console.log(`${result.status} ${result.id}${result.detail ? `: ${result.detail}` : ''}`)
    }
    if (results.some((result) => result.status === 'FAIL')) process.exitCode = 1
  }
}

function probe(agent) {
  if (agent.runtimeType === 'builtin') return Promise.resolve({ id: agent.id, status: 'PASS', detail: 'built-in runtime' })
  const manifest = readJson(join(root, 'agents', agent.id, 'package', 'matsya-agent.json'))
  const health = manifest.healthCheck
  if (!health?.command || !Array.isArray(health.args)) {
    return Promise.resolve({ id: agent.id, status: 'FAIL', detail: 'no safe health command declared' })
  }
  if (health.command.includes('${agentStorage}')) {
    return Promise.resolve({ id: agent.id, status: 'SKIP', detail: 'agent-local setup required' })
  }

  return new Promise((resolveResult) => {
    execFile(health.command, health.args, { timeout: health.timeoutMs ?? 5000, windowsHide: true }, (error, stdout, stderr) => {
      if (error) {
        resolveResult({ id: agent.id, status: error.code === 'ENOENT' ? 'SKIP' : 'FAIL', detail: error.code === 'ENOENT' ? 'not installed' : (stderr || error.message).trim() })
        return
      }
      resolveResult({ id: agent.id, status: 'PASS', detail: (stdout || stderr || 'health check passed').trim().split(/\r?\n/)[0] })
    })
  })
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}
