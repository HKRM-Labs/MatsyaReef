import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const config = readJson(join(root, 'registry.config.json'))
const seed = readJson(join(root, 'seeds', 'agents.json'))

for (const agent of seed.agents) {
  generateAgent(agent)
}

const index = {
  schemaVersion: seed.schemaVersion,
  displayName: config.displayName,
  description: config.description,
  updatedAt: seed.updatedAt,
  agents: seed.agents.map((agent) => {
    const version = agent.version ?? config.defaultVersion
    const packagePath = join(root, 'agents', agent.id, 'versions', version, 'package.tgz')
    const shaPath = join(root, 'agents', agent.id, 'versions', version, 'sha256.txt')
    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      latestVersion: version,
      runtimeType: agent.runtimeType,
      protocol: agent.runtimeType === 'acp' ? 'acp' : agent.runtimeType,
      tags: agent.tags ?? [],
      bundled: Boolean(agent.isBundled),
      installSizeBytes: statSync(packagePath).size,
      manifestUrl: `${config.baseRawUrl}/agents/${agent.id}/manifest.json`,
      packageUrl: `${config.baseRawUrl}/agents/${agent.id}/versions/${version}/package.tgz`,
      sha256: readFileSync(shaPath, 'utf8').trim(),
    }
  }),
}

writeJson(join(root, 'index.json'), index)
console.log(`Generated ${seed.agents.length} Matsya Reef agents.`)

function generateAgent(agent) {
  const version = agent.version ?? config.defaultVersion
  const agentRoot = join(root, 'agents', agent.id)
  const packageRoot = join(agentRoot, 'package')
  const contributesRoot = join(packageRoot, 'contributes')
  const versionRoot = join(agentRoot, 'versions', version)
  const sourceHashPath = join(versionRoot, 'source.sha256')

  mkdirSync(contributesRoot, { recursive: true })
  mkdirSync(versionRoot, { recursive: true })

  const primaryCommand = agent.executables?.[0] ?? agent.id
  const args = agent.runtimeArgs ?? []
  const dependencyRequired = !agent.isBundled

  const runtime = {
    type: agent.runtimeType,
    entry: agent.runtimeType === 'builtin'
      ? { builtinId: agent.id }
      : { command: primaryCommand, args },
    workingDirectory: '${workspace}',
  }

  const dependencies = dependencyRequired
    ? [{
        id: `${agent.id}-command`,
        type: 'externalCommand',
        command: primaryCommand,
        alternatives: agent.executables ?? [primaryCommand],
        required: true,
        detect: {
          command: primaryCommand,
          args: ['--version'],
        },
        install: {
          strategy: 'user-guided',
          instructions: `Install ${agent.name} locally, then click Check Again in Matsya.`,
        },
      }]
    : []

  const manifest = {
    schemaVersion: seed.schemaVersion,
    id: agent.id,
    name: agent.name,
    version,
    publisher: agent.publisher ?? 'Matsya',
    description: agent.description,
    compatibility: {
      matsya: '>=0.1.0',
      os: ['windows', 'macos', 'linux'],
      arch: ['x64', 'arm64'],
    },
    runtime,
    dependencies,
    capabilities: {
      streaming: true,
      tools: true,
      fileEditing: true,
      terminal: true,
      permissions: true,
    },
    configuration: [],
    healthCheck: agent.runtimeType === 'builtin'
      ? { type: 'builtin', id: agent.id }
      : {
          command: primaryCommand,
          args: ['--version'],
          timeoutMs: 5000,
        },
    permissions: {
      filesystem: 'workspace',
      network: 'declared',
      shell: agent.runtimeType === 'builtin' ? 'internal' : 'declared',
    },
    assets: {
      icon: 'icon.svg',
    },
    source: {
      copiedFrom: 'Matsya static agent registry',
      note: 'Initial package generated from Matsya agent metadata. Runtime details can be refined per agent.',
    },
  }

  const publicManifest = {
    schemaVersion: seed.schemaVersion,
    id: agent.id,
    name: agent.name,
    description: agent.description,
    latestVersion: version,
    runtimeType: agent.runtimeType,
    protocol: agent.runtimeType === 'acp' ? 'acp' : agent.runtimeType,
    tags: agent.tags ?? [],
    bundled: Boolean(agent.isBundled),
    executables: agent.executables ?? [],
    package: {
      file: `versions/${version}/package.tgz`,
      sha256: '',
    },
  }

  writeJson(join(agentRoot, 'manifest.json'), publicManifest)
  writeJson(join(packageRoot, 'matsya-agent.json'), manifest)
  writeJson(join(contributesRoot, 'runtime.json'), runtime)
  writeJson(join(contributesRoot, 'setup.json'), {
    setupRequired: dependencyRequired,
    steps: dependencyRequired
      ? [`Install ${agent.name} so the '${primaryCommand}' command is available on PATH.`]
      : ['This agent is provided by Matsya and does not require an external command.'],
  })
  writeJson(join(contributesRoot, 'health.json'), manifest.healthCheck)
  writeJson(join(contributesRoot, 'permissions.json'), manifest.permissions)
  writeFileSync(join(packageRoot, 'README.md'), packageReadme(agent, primaryCommand), 'utf8')
  writeFileSync(join(packageRoot, 'icon.svg'), iconSvg(agent.name), 'utf8')
  writeFileSync(join(versionRoot, 'changelog.md'), `# ${agent.name} ${version}\n\n- Initial Matsya Reef package generated from Matsya's current agent metadata.\n`, 'utf8')

  const tgzPath = join(versionRoot, 'package.tgz')
  const sourceHash = hashDirectory(packageRoot)
  const previousSourceHash = existsSync(sourceHashPath) ? readFileSync(sourceHashPath, 'utf8').trim() : ''

  if (!existsSync(tgzPath) || previousSourceHash !== sourceHash) {
    if (existsSync(tgzPath)) {
      rmSync(tgzPath)
    }
    execFileSync('tar', ['-czf', tgzPath, '-C', packageRoot, '.'], { stdio: 'ignore' })
    writeFileSync(sourceHashPath, `${sourceHash}\n`, 'utf8')
  }

  const sha = sha256File(tgzPath)
  writeFileSync(join(versionRoot, 'sha256.txt'), `${sha}\n`, 'utf8')
  publicManifest.package.sha256 = sha
  writeJson(join(agentRoot, 'manifest.json'), publicManifest)
}

function packageReadme(agent, primaryCommand) {
  return `# ${agent.name}\n\nThis is the Matsya Reef integration package for ${agent.name}.\n\nIt is designed for local execution inside Matsya. Matsya installs this package on demand, checks dependencies, and starts the local runtime when the user runs the agent.\n\nPrimary command: \`${primaryCommand}\`\nRuntime type: \`${agent.runtimeType}\`\n`
}

function iconSvg(name) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256" role="img" aria-label="${escapeXml(name)} icon"><rect width="256" height="256" rx="48" fill="#062b35"/><circle cx="190" cy="62" r="28" fill="#36d1b7"/><path d="M34 154c32-52 74-78 126-78 28 0 50 8 66 24-16 16-38 24-66 24-42 0-78 10-108 30 30 20 66 30 108 30 28 0 50 8 66 24-16 16-38 24-66 24-52 0-94-26-126-78z" fill="#f6fbfa"/><text x="128" y="148" text-anchor="middle" font-family="Arial, sans-serif" font-size="54" font-weight="700" fill="#062b35">${escapeXml(initials)}</text></svg>\n`
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

function sha256File(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex')
}

function hashDirectory(path) {
  const hash = createHash('sha256')
  for (const file of listFiles(path)) {
    hash.update(file.slice(path.length + 1).replaceAll('\\', '/'))
    hash.update('\0')
    hash.update(sha256File(file))
    hash.update('\0')
  }
  return hash.digest('hex')
}

function listFiles(path) {
  return readdirSync(path, { withFileTypes: true })
    .flatMap((entry) => {
      const fullPath = join(path, entry.name)
      return entry.isDirectory() ? listFiles(fullPath) : [fullPath]
    })
    .sort()
}

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}
