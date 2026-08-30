import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const seed = readJson(join(root, 'seeds', 'agents.json'))
const research = readJson(join(root, 'seeds', 'agent-research.json'))
const researchById = new Map(research.agents.map((record) => [record.id, record]))

const records = seed.agents.map((agent) => {
  const record = researchById.get(agent.id) ?? {}
  const integration = record.integration ?? {}
  const capabilities = record.capabilities ?? {}
  return {
    id: agent.id,
    name: agent.name,
    status: record.status ?? 'unverified',
    protocol: integration.protocol ?? agent.runtimeType,
    runtimeType: integration.runtimeType ?? agent.runtimeType,
    transport: integration.transport ?? integration.protocol ?? agent.runtimeType,
    entryCommand: integration.entryCommand ?? null,
    entryArgs: integration.entryArgs ?? [],
    managedPackages: integration.managedPackages ?? [],
    installCommands: integration.installCommands ?? [],
    confirmedCapabilities: capabilities.confirmed ?? [],
    runtimeCapabilities: capabilities.runtime ?? [],
    unsupportedCapabilities: capabilities.unsupported ?? [],
    commands: integration.commands ?? [],
    modes: integration.modes ?? [],
    skills: record.skills ?? null,
    mcp: record.mcp ?? null,
    sources: record.sources ?? [],
    notes: integration.notes ?? record.notes ?? null,
  }
})

writeFileSync(
  join(root, 'docs', 'agent-capability-matrix.json'),
  `${JSON.stringify({ schemaVersion: research.schemaVersion, researchedAt: research.researchedAt, agents: records }, null, 2)}\n`,
)

const lines = [
  '# Matsya Reef Agent Capability Matrix',
  '',
  `Research snapshot: ${research.researchedAt}. This is generated from seeds/agent-research.json and seeds/agents.json; run npm run generate:capabilities after changing either file.`,
  '',
  `Evidence summary: ${Object.entries(Object.groupBy(records, (record) => record.status)).map(([status, group]) => `${status}: ${group.length}`).join(', ')}.`,
  '',
  'The status is evidence quality, not a promise that every feature is available on every machine. `confirmed` means the cited first-party material supports the capability; `runtime` means Matsya should discover it from the local agent; `partial`, `ambiguous`, and `unverified` records remain gated until the missing evidence or installer exists.',
  '',
  '| Agent | Status | Local entry | Protocol / transport | Confirmed capabilities | Runtime-discovered capabilities | Commands / modes | Skills / MCP | Sources |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
]

for (const record of records) {
  const entry = [record.entryCommand, ...record.entryArgs].filter(Boolean).join(' ') || 'built-in'
  const commandsModes = [
    record.commands.length ? `commands: ${record.commands.join(', ')}` : '',
    record.modes.length ? `modes: ${record.modes.join(', ')}` : '',
  ].filter(Boolean).join('<br>') || 'not declared'
  const skillsMcp = [
    record.skills ? `skills: ${record.skills.support ?? 'declared'}` : '',
    record.mcp ? `MCP: ${formatMcp(record.mcp)}` : '',
  ].filter(Boolean).join('<br>') || 'not declared'
  lines.push(`| ${record.name} (\`${record.id}\`) | ${record.status} | \`${entry}\` | ${record.protocol} / ${record.transport} | ${formatList(record.confirmedCapabilities)} | ${formatList(record.runtimeCapabilities)} | ${commandsModes} | ${skillsMcp} | ${record.sources.map((source) => `[source](${source})`).join('<br>')} |`)
}

lines.push('', '## Per-agent notes', '')
for (const record of records) {
  if (record.notes || record.unsupportedCapabilities.length) {
    const details = []
    if (record.notes) details.push(record.notes)
    if (record.unsupportedCapabilities.length) details.push(`Unsupported or not confirmed: ${record.unsupportedCapabilities.join(', ')}`)
    lines.push(`### ${record.name} (\`${record.id}\`)`, '', details.join(' '), '')
  }
}

writeFileSync(join(root, 'docs', 'agent-capability-matrix.md'), `${lines.join('\n')}\n`)
console.log(`Generated capability matrix for ${records.length} agents.`)

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function formatList(values) {
  return values.length ? values.join(', ') : 'none declared'
}

function formatMcp(value) {
  if (!value) return 'not declared'
  const transports = value.transports ? Object.entries(value.transports).map(([name, status]) => `${name}: ${status}`).join(', ') : ''
  return [value.support, transports].filter(Boolean).join('; ')
}
