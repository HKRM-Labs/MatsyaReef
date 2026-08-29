import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const config = readJson(join(root, 'registry.config.json'))
const seed = readJson(join(root, 'seeds', 'agents.json'))
const profileCatalog = readJson(join(root, 'seeds', 'agent-profiles.json'))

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
    const profile = {
      ...profileCatalog.defaults,
      ...(profileCatalog.profiles[agent.id] ?? {}),
    }
    const runtimeType = profile.runtimeType ?? agent.runtimeType
    const protocol = profile.protocol ?? (runtimeType === 'acp' ? 'acp' : runtimeType)
    const packagePath = join(root, 'agents', agent.id, 'versions', version, 'package.tgz')
    const shaPath = join(root, 'agents', agent.id, 'versions', version, 'sha256.txt')
    return {
      id: agent.id,
      name: agent.name,
      description: agent.description,
      latestVersion: version,
      runtimeType,
      protocol,
      transport: profile.transport ?? protocol,
      packageClass: profile.packageClass ?? 'external-cli',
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
  const profile = {
    ...profileCatalog.defaults,
    ...(profileCatalog.profiles[agent.id] ?? {}),
  }

  mkdirSync(contributesRoot, { recursive: true })
  mkdirSync(versionRoot, { recursive: true })

  const runtimeType = profile.runtimeType ?? agent.runtimeType
  const protocol = profile.protocol ?? (runtimeType === 'acp' ? 'acp' : runtimeType)
  const transport = profile.transport ?? protocol
  const primaryCommand = profile.entryCommand ?? agent.executables?.[0] ?? agent.id
  const args = profile.entryArgs ?? agent.runtimeArgs ?? []
  const dependencyRequired = profile.dependencyStrategy !== 'none' && !agent.isBundled

  const runtime = {
    type: runtimeType,
    protocol,
    transport,
    entry: runtimeType === 'builtin'
      ? { builtinId: agent.id }
      : { command: primaryCommand, args },
    workingDirectory: profile.workingDirectory ?? '${workspace}',
  }

  const dependencies = buildDependencies(agent, profile, primaryCommand, dependencyRequired)
  const healthCheck = runtimeType === 'builtin'
    ? { type: 'builtin', id: agent.id }
    : {
        command: primaryCommand,
        args: profile.healthArgs ?? ['--version'],
        timeoutMs: profile.healthTimeoutMs ?? 5000,
      }

  const manifest = {
    schemaVersion: seed.schemaVersion,
    id: agent.id,
    name: agent.name,
    version,
    publisher: agent.publisher ?? 'Matsya',
    description: agent.description,
    packageClass: profile.packageClass ?? 'external-cli',
    compatibility: {
      matsya: '>=0.1.0',
      os: profile.platforms ?? ['windows', 'macos', 'linux'],
      arch: ['x64', 'arm64'],
    },
    runtime,
    dependencies,
    setup: buildSetup(agent, profile, primaryCommand, dependencyRequired),
    capabilities: {
      streaming: true,
      tools: true,
      fileEditing: true,
      terminal: true,
      permissions: true,
    },
    configuration: [],
    healthCheck,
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
      reference: profile.source,
      adapter: profile.adapter,
      note: profile.notes ?? 'Runtime profile follows Matsya local agent behavior.',
    },
  }

  const publicManifest = {
    schemaVersion: seed.schemaVersion,
    id: agent.id,
    name: agent.name,
    description: agent.description,
    latestVersion: version,
    runtimeType,
    protocol,
    transport,
    packageClass: profile.packageClass ?? 'external-cli',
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
  writeJson(join(contributesRoot, 'dependencies.json'), { dependencies })
  writeJson(join(contributesRoot, 'setup.json'), {
    ...buildSetup(agent, profile, primaryCommand, dependencyRequired),
  })
  writeJson(join(contributesRoot, 'health.json'), healthCheck)
  writeJson(join(contributesRoot, 'permissions.json'), manifest.permissions)
  if (protocol === 'acp') {
    writeJson(join(contributesRoot, 'acp.json'), {
      protocol: 'acp',
      transport: 'stdio',
      command: primaryCommand,
      args,
      adapter: profile.adapter ?? 'local-command',
    })
  }
  if (profile.sidecar) {
    writeJson(join(contributesRoot, 'sidecar.json'), profile.sidecar)
  }
  if (protocol === 'http') {
    writeJson(join(contributesRoot, 'http.json'), profile.http ?? {
      host: '127.0.0.1',
      port: 'dynamic',
    })
  }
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

function buildDependencies(agent, profile, primaryCommand, dependencyRequired) {
  if (!dependencyRequired) return []

  const dependencies = [{
    id: `${agent.id}-command`,
    type: 'externalCommand',
    command: primaryCommand,
    alternatives: agent.executables ?? [primaryCommand],
    required: true,
    detect: {
      command: primaryCommand,
      args: profile.detectArgs ?? ['--version'],
    },
    install: {
      strategy: profile.dependencyStrategy ?? 'user-guided',
      instructions: `Install ${agent.name} locally, then click Check Again in Matsya.`,
    },
  }]

  if (profile.managedPackages?.length) {
    dependencies.push({
      id: `${agent.id}-managed-package`,
      type: 'managedPackage',
      manager: 'bun',
      scope: 'agent-local',
      packages: profile.managedPackages,
      required: true,
      install: {
        strategy: 'agent-local',
        workingDirectory: '${agentStorage}',
        command: 'bun install --cwd ${agentStorage} --no-save',
      },
    })
  }

  if (profile.managedBinary) {
    dependencies.push({
      id: `${agent.id}-managed-binary`,
      type: 'managedBinary',
      required: true,
      ...profile.managedBinary,
    })
  }

  if (profile.installUrl) {
    dependencies.push({
      id: `${agent.id}-installer`,
      type: 'externalInstaller',
      url: profile.installUrl,
      required: true,
      install: {
        strategy: 'user-guided',
        instructions: `Follow the official ${agent.name} installer, then click Check Again in Matsya.`,
      },
    })
  }

  return dependencies
}

function buildSetup(agent, profile, primaryCommand, dependencyRequired) {
  const steps = dependencyRequired
    ? [`Check whether '${primaryCommand}' is available.`, `Install or enable ${agent.name} using the declared dependency instructions.`, 'Run the health check and click Continue when it passes.']
    : ['This agent is provided by Matsya and does not require an external command.']

  return {
    setupRequired: dependencyRequired || Boolean(profile.sidecar || profile.managedPackages?.length),
    confirmationRequired: dependencyRequired,
    steps,
    skillsDirs: profile.skillsDirs ?? [],
    notes: profile.notes,
  }
}

function packageReadme(agent, primaryCommand) {
  return `# ${agent.name}\n\nThis is the Matsya Reef integration package for ${agent.name}.\n\nIt is designed for local execution inside Matsya. Matsya installs this package on demand, checks dependencies, and starts the local runtime when the user runs the agent.\n\nPrimary command: \`${primaryCommand}\`\nSee \`matsya-agent.json\` and \`contributes/\` for the complete runtime, ACP, sidecar, dependency, setup, health, and permission contract.\n`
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
