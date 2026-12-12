import { execFile, spawn } from 'node:child_process'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const setup = args.includes('--setup') || args.includes('--health') || args.includes('--acp-smoke')
const dryRun = !setup
const acp = args.includes('--acp') || args.includes('--acp-smoke')
const all = args.includes('--all')
const jsonOnly = args.includes('--json')
const ids = args.filter((value) => !value.startsWith('--'))
const index = JSON.parse(await readFile(join(root, 'runtime-registry.json'), 'utf8'))
const agents = all ? index.agents : index.agents.filter((agent) => ids.includes(agent.id))

if (agents.length === 0) {
  console.error('Usage: node scripts/test-local-runtime.mjs [--dry-run|--setup|--health] [--acp|--acp-smoke] [--json] <agent-id>')
  console.error('       node scripts/test-local-runtime.mjs --all --dry-run')
  process.exit(2)
}

const results = []
for (const agent of agents) results.push(await testAgent(agent))
if (!jsonOnly) {
  for (const result of results) {
    const detail = result.detail || result.reason || result.stage || ''
    console.log(`${result.status} ${result.id}${detail ? `: ${detail}` : ''}`)
  }
}
console.log(JSON.stringify({ dryRun, acp, results }, null, 2))
if (results.some((result) => result.status === 'FAIL')) process.exitCode = 1

async function testAgent(agent) {
  const manifest = agent.manifest
  const managed = (manifest.dependencies ?? []).find((dependency) => dependency.type === 'managedPackage')
  const local = manifest.runtime?.entry?.resolve === 'agent-local-bin'
  if (dryRun) {
    return {
      id: agent.id,
      status: 'PLAN',
      runtime: manifest.runtime,
      dependencies: manifest.dependencies ?? [],
      launcher: manifest.runtime?.entry?.command ?? null,
    }
  }
  if (!managed) return { id: agent.id, status: 'SKIP', reason: 'no managed package dependency' }
  const tempRoot = await mkdtemp(join(process.env.TEMP ?? process.cwd(), 'matsya-reef-test-'))
  try {
    const manager = managed.manager === 'npm' ? (process.platform === 'win32' ? 'npm.cmd' : 'npm') : 'bun'
    const installArgs = manager === 'bun'
      ? ['add', '--cwd', tempRoot, '--ignore-scripts', '--no-save', ...(managed.packages ?? [])]
      : ['install', '--prefix', tempRoot, '--ignore-scripts', '--no-save', ...(managed.packages ?? [])]
    const install = await run(manager, installArgs, tempRoot, 180000)
    if (install.code !== 0) return { id: agent.id, status: 'FAIL', stage: 'setup', detail: lastLine(install.stderr || install.stdout) }

    const rawCommand = manifest.runtime.entry.command.replace('${agentStorage}', tempRoot)
    const launcher = local ? resolveLauncher(rawCommand) : rawCommand
    if (!launcher) return { id: agent.id, status: 'FAIL', stage: 'launcher', detail: 'local launcher was not installed' }
    const health = await run(launcher, manifest.healthCheck?.args ?? ['--version'], tempRoot, manifest.healthCheck?.timeoutMs ?? 10000)
    if (health.code !== 0) return { id: agent.id, status: 'FAIL', stage: 'health', detail: lastLine(health.stderr || health.stdout) }
    if (acp && manifest.runtime?.protocol === 'acp') {
      const handshake = await acpHandshake(launcher, manifest.runtime.entry.args ?? [], tempRoot)
      if (!handshake.ok) return { id: agent.id, status: 'FAIL', stage: 'acp', detail: handshake.detail }
    }
    return { id: agent.id, status: 'PASS', launcher, health: firstLine(health.stdout || health.stderr), acp: acp && manifest.runtime?.protocol === 'acp' }
  } finally {
    try { await rm(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }) } catch (error) {
      return { id: agent.id, status: 'FAIL', stage: 'cleanup', detail: error.message }
    }
  }
}

function resolveLauncher(command) {
  const candidates = process.platform === 'win32' && !extname(command)
    ? [`${command}.exe`, `${command}.cmd`, `${command}.ps1`, command]
    : [command]
  return candidates.find((candidate) => existsSync(candidate))
}

function run(command, commandArgs, cwd, timeout) {
  return new Promise((resolveResult) => {
    try {
      const usesCmd = process.platform === 'win32' && command.toLowerCase().endsWith('.cmd')
      const program = usesCmd ? (process.env.ComSpec ?? 'cmd.exe') : command
      const args = usesCmd ? ['/d', '/s', '/c', command, ...commandArgs] : commandArgs
      execFile(program, args, { cwd, timeout, windowsHide: true, env: { ...process.env, TERM: '' } }, (error, stdout, stderr) => {
        resolveResult({ code: error ? (error.code === 'ETIMEDOUT' ? 124 : (error.code ?? 1)) : 0, stdout, stderr })
      })
    } catch (error) {
      resolveResult({ code: error.code ?? 1, stdout: '', stderr: error.message })
    }
  })
}

function acpHandshake(command, commandArgs, cwd) {
  return new Promise((resolveResult) => {
    const usesCmd = process.platform === 'win32' && command.toLowerCase().endsWith('.cmd')
    const program = usesCmd ? (process.env.ComSpec ?? 'cmd.exe') : command
    const args = usesCmd ? ['/d', '/s', '/c', command, ...commandArgs] : commandArgs
    let child
    try {
      child = spawn(program, args, { cwd, windowsHide: true, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, TERM: '' } })
    } catch (error) {
      resolveResult({ ok: false, detail: error.message })
      return
    }
    let buffer = ''
    let step = 0
    const timer = setTimeout(() => { child.kill(); resolveResult({ ok: false, detail: 'ACP handshake timed out' }) }, 20000)
    let finished = false
    const finish = (result) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      child.kill()
      const cleanupTimer = setTimeout(() => resolveResult(result), 2000)
      child.once('close', () => { clearTimeout(cleanupTimer); resolveResult(result) })
    }
    child.on('error', (error) => finish({ ok: false, detail: error.message }))
    child.stdout.on('data', (chunk) => {
      buffer += chunk.toString()
      for (;;) {
        const index = buffer.indexOf('\n')
        if (index < 0) return
        const line = buffer.slice(0, index).trim()
        buffer = buffer.slice(index + 1)
        if (!line) continue
        let message
        try { message = JSON.parse(line) } catch { continue }
        if (step === 0 && (message.id === 1 || message.id === undefined)) {
          step = 1
          child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'session/new', params: { cwd, mcpServers: [] } })}\n`)
        } else if (message.id === 2) {
          finish(message.result ? { ok: true } : { ok: false, detail: JSON.stringify(message.error ?? message) })
        }
      }
    })
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: 1 } })}\n`)
  })
}

function firstLine(value) { return String(value).trim().split(/\r?\n/, 1)[0] }
function lastLine(value) { return String(value).trim().split(/\r?\n/).filter(Boolean).at(-1) ?? 'command failed' }
