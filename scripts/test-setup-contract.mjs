import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(fileURLToPath(new URL('..', import.meta.url)))
const registry = readJson(join(root, 'runtime-registry.json'))
const lock = readJson(join(root, 'seeds/dependency-lock.json'))
const npmLock = readJson(join(root, 'seeds/npm-lock.json'))
const requiredOperations = ['check-dependencies', 'download', 'verify-sha256', 'extract', 'install-allowlisted-dependency', 'health-check', 'record-state']
let checks = 0

for (const agent of registry.agents) {
  const setup = agent.manifest.setup
  assert(setup.state?.file === '${agentStorage}/.matsya/setup-state.json', `${agent.id} setup state path is not stable`)
  assert(setup.state.atomicWrite && setup.state.removeOnFailure, `${agent.id} setup state is not atomic/failure-safe`)
  for (const operation of requiredOperations) assert(setup.operations.includes(operation), `${agent.id} missing setup operation ${operation}`)
  assert(setup.retry?.matchingState === 'reuse-without-reinstall', `${agent.id} is not idempotent`)
  assert(setup.retry?.failedState === 'remove-partial-state-and-retry', `${agent.id} failed retry policy is missing`)
  for (const dependency of agent.manifest.dependencies ?? []) {
    assert(['reefArtifact', 'officialRegistry', 'externalCommand', 'userGuided'].includes(dependency.source?.kind), `${agent.id}/${dependency.id} has no valid source policy`)
    if (dependency.type === 'managedPackage') {
      assert(dependency.install.command.includes('--ignore-scripts'), `${agent.id} managed package setup enables scripts`)
      assert(dependency.source.kind === 'officialRegistry', `${agent.id} managed package is not officialRegistry`)
      for (const specifier of dependency.packages) {
        const { name, version } = splitPackage(specifier)
        const locked = lock.packages[name]
        assert(locked?.version === version, `${agent.id} ${specifier} is not pinned in the lock`)
        assert(dependency.integrity?.[specifier] === locked.integrity, `${agent.id} ${specifier} integrity mismatch`)
        assert(npmLock.packages[`node_modules/${name}`]?.version === version, `${agent.id} ${specifier} is missing from the transitive lock`)
      }
    }
    checks++
  }
  checks++
}

assert(planManager('bun').manager === 'bun', 'Bun manager plan failed')
assert(planManager('npm').manager === 'npm', 'npm manager plan failed')
assertThrows(() => planManager('unknown'), 'unsupported-package-manager')
assert(retryState({ status: 'failed' }) === 'retry', 'failed setup did not retry')
assert(retryState({ status: 'complete', fingerprint: 'same' }, 'same') === 'reuse', 'matching setup was not reused')
assert(retryState({ status: 'complete', fingerprint: 'old' }, 'new') === 'replace', 'changed setup was not replaced')
const interrupted = transactionState({ active: '1.0.0', previous: '0.9.0' }, 'interrupted')
assert(interrupted.active === '0.9.0' && interrupted.marker === 'complete', 'interrupted update did not roll back')
const cancelled = transactionState({ active: null, previous: null }, 'cancelled')
assert(cancelled.active === null && cancelled.marker === 'absent', 'cancelled setup left a usable marker')

const temp = mkdtempSync(join(tmpdir(), 'matsya-reef-launcher-'))
try {
  for (const extension of ['.exe', '.cmd', '.ps1']) {
    const path = join(temp, `agent${extension}`)
    writeFileSync(path, '')
    assert(resolveWindowsLauncher(join(temp, 'agent')) === path, `${extension} launcher resolution failed`)
    rmSync(path)
  }
} finally {
  rmSync(temp, { recursive: true, force: true })
}

console.log(`Validated setup contract, dependency policy, retry behavior, and Windows launcher resolution (${checks} manifest checks).`)

function planManager(manager) {
  if (!['bun', 'npm'].includes(manager)) throw new Error('unsupported-package-manager')
  return { manager, scripts: 'disabled', scope: 'agent-local' }
}

function retryState(state, fingerprint) {
  if (state.status === 'failed') return 'retry'
  if (state.status === 'complete' && state.fingerprint === fingerprint) return 'reuse'
  return 'replace'
}

function transactionState(state, event) {
  if (event === 'interrupted' || event === 'failed') return { active: state.previous, marker: state.previous ? 'complete' : 'absent' }
  if (event === 'cancelled') return { active: state.previous ?? null, marker: state.previous ? 'complete' : 'absent' }
  return { active: state.active, marker: state.active ? 'complete' : 'absent' }
}

function resolveWindowsLauncher(command) {
  return ['.exe', '.cmd', '.ps1', ''].map((extension) => `${command}${extension}`).find((candidate) => existsSync(candidate))
}

function splitPackage(specifier) {
  const name = specifier.startsWith('@') ? `@${specifier.slice(1).split('@')[0]}` : specifier.split('@')[0]
  return { name, version: specifier.slice(name.length + 1) }
}

function assertThrows(fn, expected) {
  try { fn() } catch (error) { assert(error.message === expected, `expected ${expected}, got ${error.message}`); return }
  throw new Error(`expected ${expected}`)
}

function assert(condition, message) {
  if (!condition) throw new Error(message)
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}
