import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const config = readJson(join(root, 'registry.config.json'))
const seed = readJson(join(root, 'seeds', 'agents.json'))
const profileCatalog = readJson(join(root, 'seeds', 'agent-profiles.json'))
const researchCatalog = readJson(join(root, 'seeds', 'agent-research.json'))
const dependencyLock = readJson(join(root, 'seeds', 'dependency-lock.json'))
const researchById = new Map(researchCatalog.agents.map((record) => [record.id, record]))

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
    const research = researchById.get(agent.id) ?? {}
    const profile = resolveProfile(agent, research)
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
      researchStatus: research.status ?? 'unverified',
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
writeJson(join(root, 'runtime-registry.json'), {
  schemaVersion: index.schemaVersion,
  displayName: index.displayName,
  description: index.description,
  updatedAt: index.updatedAt,
  agents: index.agents.map((entry) => ({
    ...entry,
    executables: seed.agents.find((agent) => agent.id === entry.id)?.executables ?? [],
    manifest: readJson(join(root, 'agents', entry.id, 'package', 'matsya-agent.json')),
  })),
})
console.log(`Generated ${seed.agents.length} Matsya Reef agents.`)

function generateAgent(agent) {
  const version = agent.version ?? config.defaultVersion
  const agentRoot = join(root, 'agents', agent.id)
  const packageRoot = join(agentRoot, 'package')
  const contributesRoot = join(packageRoot, 'contributes')
  const versionRoot = join(agentRoot, 'versions', version)
  const sourceHashPath = join(versionRoot, 'source.sha256')
  const research = researchById.get(agent.id) ?? {}
  const profile = resolveProfile(agent, research)

  mkdirSync(contributesRoot, { recursive: true })
  mkdirSync(versionRoot, { recursive: true })

  const runtimeType = profile.runtimeType ?? agent.runtimeType
  const protocol = profile.protocol ?? (runtimeType === 'acp' ? 'acp' : runtimeType)
  const transport = profile.transport ?? protocol
  const primaryCommand = profile.entryCommand ?? agent.executables?.[0] ?? agent.id
  const args = profile.entryArgs ?? agent.runtimeArgs ?? []
  const promptMode = profile.promptMode ?? (runtimeType === 'builtin' ? 'argument' : 'stdin')
  const promptArgs = profile.promptArgs ?? (runtimeType === 'builtin' ? ['chat'] : [])
  const dependencyRequired = profile.dependencyStrategy !== 'none' && !agent.isBundled

  const runtimeEntry = runtimeType === 'builtin'
    ? { builtinId: agent.id }
    : profile.localLauncher
      ? {
          command: '${agentStorage}/node_modules/.bin/' + profile.localLauncher.binary,
          args: profile.localLauncher.args ?? args,
          resolve: 'agent-local-bin',
          package: profile.localLauncher.package,
        }
      : { command: primaryCommand, args }

  const runtime = {
    type: runtimeType,
    protocol,
    transport,
    entry: runtimeEntry,
    prompt: { mode: promptMode, args: promptArgs },
    outputFormat: profile.outputFormat ?? 'text',
    workingDirectory: profile.workingDirectory ?? '${workspace}',
  }

  const dependencies = buildDependencies(agent, profile, primaryCommand, dependencyRequired)
  const capabilityContract = buildCapabilities(agent, profile, runtimeType, protocol, research)
  const modeContract = buildModes(agent, profile, protocol, research)
  const modelContract = buildModels(agent, profile, protocol, primaryCommand, research)
  const commandContract = buildCommands(agent, profile, protocol, primaryCommand, research)
  const skillContract = buildSkills(agent, profile, research)
  const mcpContract = buildMcp(agent, profile, protocol, research)
  const discoveryContract = buildDiscovery(protocol, runtimeType, primaryCommand, profile)
  const healthCheck = runtimeType === 'builtin'
    ? { type: 'builtin', id: agent.id }
    : {
        command: profile.localLauncher
          ? '${agentStorage}/node_modules/.bin/' + profile.localLauncher.binary
          : primaryCommand,
        args: profile.healthArgs ?? ['--version'],
        ...(profile.localLauncher ? { resolve: 'agent-local-bin' } : {}),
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
    environment: profile.environment ?? [],
    setup: buildSetup(agent, profile, primaryCommand, dependencyRequired),
    capabilities: buildManifestCapabilities(runtimeType, research),
    capabilityDiscovery: discoveryContract,
    configuration: modelContract.configurationOptions,
    healthCheck,
    auth: profile.auth ?? null,
    authCheck: profile.authCheck ?? null,
    contributes: {
      capabilities: capabilityContract,
      modes: modeContract,
      models: modelContract,
      commands: commandContract,
      skills: skillContract,
      mcp: mcpContract,
      discovery: discoveryContract,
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
      reference: profile.source,
      adapter: profile.adapter,
      note: profile.notes ?? 'Runtime profile follows Matsya local agent behavior.',
    },
    dependencyPolicy: {
      schemaVersion: dependencyLock.schemaVersion,
      sources: ['reefArtifact', 'officialRegistry', 'externalCommand', 'userGuided'],
      minimumTools: dependencyLock.policy.minimumTools,
      installScripts: dependencyLock.policy.installScripts,
      lockfile: dependencyLock.policy.lockfile,
      transitiveLockfile: dependencyLock.policy.transitiveLockfile,
    },
    research: research,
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
    researchStatus: research.status ?? 'unverified',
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
  writeJson(join(contributesRoot, 'dependencies.json'), {
    schemaVersion: dependencyLock.schemaVersion,
    policy: manifest.dependencyPolicy,
    dependencies,
  })
  writeJson(join(contributesRoot, 'capabilities.json'), capabilityContract)
  writeJson(join(contributesRoot, 'modes.json'), modeContract)
  writeJson(join(contributesRoot, 'models.json'), modelContract)
  writeJson(join(contributesRoot, 'commands.json'), commandContract)
  writeJson(join(contributesRoot, 'skills.json'), skillContract)
  writeJson(join(contributesRoot, 'mcp.json'), mcpContract)
  writeJson(join(contributesRoot, 'discovery.json'), discoveryContract)
  writeJson(join(contributesRoot, 'research.json'), research)
  writeJson(join(contributesRoot, 'aionui.json'), {
    source: 'Aion UI / AionHub reference',
    verified: Boolean(profile.aionHubExtension),
    extension: profile.aionHubExtension,
    reference: profile.source,
    adapter: profile.adapter,
    mapping: {
      models: 'session/new.available_models or config_options',
      modes: 'session/new.available_modes or config_options',
      commands: 'available_commands or available_commands_update',
      mcp: 'initialize.agentCapabilities.mcpCapabilities',
      skills: 'native_skills_dirs plus Matsya skill discovery',
    },
    researchStatus: research.status ?? 'unverified',
    sources: research.sources ?? [],
  })
  writeJson(join(contributesRoot, 'setup.json'), {
    ...buildSetup(agent, profile, primaryCommand, dependencyRequired),
  })
  writeJson(join(contributesRoot, 'health.json'), healthCheck)
  writeJson(join(contributesRoot, 'permissions.json'), manifest.permissions)
  for (const optionalFile of ['builtin.json', 'stdio.json', 'acp.json', 'sidecar.json', 'http.json', 'sdk.json']) {
    rmSync(join(contributesRoot, optionalFile), { force: true })
  }
  if (runtimeType === 'builtin') {
    writeJson(join(contributesRoot, 'builtin.json'), {
      runtimeType: 'builtin',
      builtinId: agent.id,
      lifecycle: ['initialize', 'session', 'prompt', 'cancel', 'shutdown'],
    })
  }
  if (protocol === 'stdio') {
    writeJson(join(contributesRoot, 'stdio.json'), {
      protocol: 'stdio',
      transport: 'stdio',
      command: runtimeEntry.command,
      args: runtimeEntry.args ?? [],
      prompt: runtime.prompt,
      outputFormat: runtime.outputFormat,
      lifecycle: ['start', 'stdin', 'stdout', 'stderr', 'exit', 'shutdown'],
    })
  }
  if (protocol === 'acp') {
    writeJson(join(contributesRoot, 'acp.json'), {
      protocol: 'acp',
      transport: 'stdio',
      command: primaryCommand,
      args,
      adapter: profile.adapter ?? 'local-command',
    })
  }
  if (runtimeType === 'sdk' || protocol === 'sdk') {
    writeJson(join(contributesRoot, 'sdk.json'), profile.sdk ?? {
      protocol: 'sdk',
      lifecycle: ['initialize', 'session', 'prompt', 'cancel', 'shutdown'],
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
  if (profile.aionHubExtension) {
    const referencePath = join(root, 'references', 'aionhub', 'extensions', profile.aionHubExtension)
    if (existsSync(referencePath)) {
      cpSync(referencePath, join(packageRoot, 'adapters', 'aionhub', profile.aionHubExtension), { recursive: true })
    }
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

  const dependencies = []
  if (!profile.managedOnly) dependencies.push({
    id: `${agent.id}-command`,
    type: 'externalCommand',
    command: primaryCommand,
    alternatives: agent.executables ?? [primaryCommand],
    required: true,
    source: { kind: 'externalCommand', ownership: 'user-managed' },
    detect: {
      command: primaryCommand,
      args: profile.detectArgs ?? ['--version'],
    },
    install: {
      strategy: profile.dependencyStrategy ?? 'user-guided',
      instructions: `Install ${agent.name} locally, then click Check Again in Matsya.`,
    },
  })

  if (profile.managedPackages?.length) {
    const manager = profile.managedPackageManager ?? 'bun'
    const lockedPackages = profile.managedPackages.map((specifier) => resolveLockedPackage(specifier))
    const packages = lockedPackages.map((entry) => entry.specifier).join(' ')
    dependencies.push({
      id: `${agent.id}-managed-package`,
      type: 'managedPackage',
      manager,
      scope: 'agent-local',
      packages: lockedPackages.map((entry) => entry.specifier),
      required: true,
      integrity: Object.fromEntries(lockedPackages.map((entry) => [entry.specifier, entry.lock.integrity])),
      source: {
        kind: 'officialRegistry',
        registry: dependencyLock.policy.registry,
        manager,
        minimumTool: dependencyLock.policy.minimumTools[manager],
        packages: lockedPackages.map((entry) => ({ name: entry.name, version: entry.lock.version, integrity: entry.lock.integrity })),
        lockfile: dependencyLock.policy.lockfile,
      },
      install: {
        strategy: 'agent-local',
        workingDirectory: '${agentStorage}',
        operation: 'install-official-package',
        command: manager === 'npm'
          ? `npm install --prefix \${agentStorage} --ignore-scripts --no-save ${packages}`
          : `bun add --cwd \${agentStorage} --ignore-scripts --no-save ${packages}`,
      },
    })
  }

  if (profile.managedBinary) {
    dependencies.push({
      id: `${agent.id}-managed-binary`,
      type: 'managedBinary',
      required: true,
      source: {
        kind: 'userGuided',
        provider: profile.managedBinary.provider ?? 'external-vendor',
        reason: 'Reef does not redistribute this third-party binary.',
      },
      ...profile.managedBinary,
    })
  }

  if (profile.installUrl) {
    dependencies.push({
      id: `${agent.id}-installer`,
      type: 'externalInstaller',
      url: profile.installUrl,
      required: true,
      source: { kind: 'userGuided', provider: agent.name, reason: 'External installer remains user-controlled.' },
      install: {
        strategy: 'user-guided',
        instructions: `Follow the official ${agent.name} installer, then click Check Again in Matsya.`,
      },
    })
  }

  if (profile.installCommands?.length) {
    dependencies.push({
      id: `${agent.id}-install-commands`,
      type: 'installCommands',
      required: true,
      source: { kind: 'userGuided', provider: agent.name, reason: 'Shell commands require explicit user execution.' },
      commands: profile.installCommands,
      execution: 'user-guided',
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
    operations: ['check-dependencies', 'download', 'verify-sha256', 'extract', 'install-allowlisted-dependency', 'health-check', 'record-state'],
    state: {
      file: '${agentStorage}/.matsya/setup-state.json',
      successMarker: 'setup-complete',
      atomicWrite: true,
      removeOnFailure: true,
    },
    retry: {
      matchingState: 'reuse-without-reinstall',
      failedState: 'remove-partial-state-and-retry',
      cancellation: 'remove-partial-state-and-cleanup',
    },
    network: dependencyRequired ? 'user-confirmed' : 'none',
    skillsDirs: profile.skillsDirs ?? [],
    commandDirs: profile.commandDirs ?? [],
    notes: profile.notes,
  }
}

function resolveLockedPackage(specifier) {
  const name = specifier.startsWith('@')
    ? specifier.slice(1).split('@')[0].replace(/^/, '@')
    : specifier.split('@')[0]
  const requestedVersion = specifier.startsWith('@')
    ? specifier.slice(name.length + 1)
    : specifier.includes('@') ? specifier.slice(name.length + 1) : ''
  const lock = dependencyLock.packages[name]
  if (!lock) throw new Error(`${name} is missing from seeds/dependency-lock.json`)
  if (requestedVersion && requestedVersion !== lock.version) {
    throw new Error(`${name} requests ${requestedVersion}, but dependency-lock.json pins ${lock.version}`)
  }
  return { name, specifier: `${name}@${lock.version}`, lock }
}

function status(supported, source, note) {
  return { supported, source, ...(note ? { note } : {}) }
}

function buildCapabilities(agent, profile, runtimeType, protocol, research) {
  const builtin = runtimeType === 'builtin'
  const acp = protocol === 'acp'
  const declared = builtin
  const unknown = status('unknown', 'runtime', 'The local agent must confirm this capability.')
  const fields = {
      streaming: status(declared ? true : 'unknown', acp ? 'protocol' : builtin ? 'matsya' : 'runtime'),
      tools: status(declared ? true : 'unknown', acp ? 'protocol' : builtin ? 'matsya' : 'runtime'),
      fileEditing: status(declared ? true : 'unknown', acp ? 'protocol' : 'runtime'),
      terminal: status(declared ? true : 'unknown', acp ? 'protocol' : 'runtime'),
      permissions: status(declared ? true : 'unknown', acp ? 'protocol' : 'runtime'),
      promptImage: acp ? unknown : status('unknown', 'runtime'),
      promptAudio: acp ? unknown : status('unknown', 'runtime'),
      embeddedContext: acp ? unknown : status('unknown', 'runtime'),
      planUpdates: status(builtin ? true : 'unknown', builtin ? 'matsya' : 'runtime'),
      diffPreviews: status(builtin ? true : 'unknown', builtin ? 'matsya' : 'runtime'),
      cancellation: status(builtin ? true : 'unknown', builtin ? 'matsya' : 'runtime'),
      sessions: status(builtin ? true : 'unknown', builtin ? 'matsya' : 'runtime'),
      resumeSessions: status(acp ? 'runtime' : 'unknown', acp ? 'protocol' : 'runtime'),
      modelSwitching: status(acp ? 'runtime' : 'unknown', 'runtime'),
      modeSwitching: status(acp ? 'runtime' : 'unknown', 'runtime'),
      configOptions: status(acp ? 'runtime' : 'unknown', 'runtime'),
      slashCommands: status(acp ? 'runtime' : 'unknown', 'runtime'),
      skills: status(profile.skillsDirs?.length ? 'declared' : 'unknown', profile.skillsDirs?.length ? 'manifest' : 'runtime'),
      mcp: status(acp ? 'runtime' : 'unknown', acp ? 'protocol' : 'runtime'),
      plugins: status('unknown', 'runtime'),
      contextUsage: status(acp ? 'runtime' : 'unknown', 'runtime'),
      auth: status(acp ? 'runtime' : 'unknown', 'runtime'),
  }

  for (const field of research.capabilities?.confirmed ?? []) {
    if (fields[field]) fields[field] = status(true, 'research')
  }
  for (const field of research.capabilities?.runtime ?? []) {
    if (fields[field]) fields[field] = status('runtime', 'research')
  }
  for (const field of research.capabilities?.unsupported ?? []) {
    if (fields[field]) fields[field] = status(false, 'research')
  }

  return {
    schemaVersion: '1.0.0',
    fields,
    precedence: ['runtime', 'manifest', 'protocol', 'unknown'],
  }
}

function buildManifestCapabilities(runtimeType, research) {
  const confirmed = new Set(research.capabilities?.confirmed ?? [])
  const runtime = new Set(research.capabilities?.runtime ?? [])
  const value = (field) => runtimeType === 'builtin' || confirmed.has(field)
    ? true
    : runtime.has(field) ? 'runtime' : 'unknown'
  return Object.fromEntries(['streaming', 'tools', 'fileEditing', 'terminal', 'permissions'].map((field) => [field, value(field)]))
}

function buildModes(agent, profile, protocol, research) {
  return {
    schemaVersion: '1.0.0',
    declared: profile.modes ?? research.modes ?? [],
    current: null,
    canSwitch: protocol === 'acp' ? 'runtime' : 'unknown',
    discovery: protocol === 'acp'
      ? [{ method: 'session/new', field: 'available_modes' }, { method: 'session/new', field: 'config_options', category: 'mode' }]
      : [{ method: 'command', command: agent.executables?.[0] ?? agent.id, args: ['--help'], parser: 'declared-cli-help' }],
    ui: { showSelectorWhen: 'available.length > 0', planMode: 'use-agent-reported-mode-id' },
  }
}

function buildModels(agent, profile, protocol, primaryCommand, research) {
  return {
    schemaVersion: '1.0.0',
    declared: profile.models ?? research.models ?? [],
    current: null,
    canSwitch: protocol === 'acp' ? 'runtime' : 'unknown',
    providers: 'runtime',
    discovery: protocol === 'acp'
      ? [{ method: 'session/new', field: 'available_models' }, { method: 'session/new', field: 'config_options', category: 'model' }]
      : [{ method: 'command', command: primaryCommand, args: ['models'], optional: true }, { method: 'command', command: primaryCommand, args: ['--help'], parser: 'declared-cli-help' }],
    note: 'Do not hardcode the user\'s model list; it depends on local installation, authentication, and configuration.',
    configurationOptions: [],
  }
}

function buildCommands(agent, profile, protocol, primaryCommand, research) {
  return {
    schemaVersion: '1.0.0',
    prefix: '/',
    declared: profile.commands ?? research.commands ?? [],
    discovery: protocol === 'acp'
      ? [{ method: 'initialize/session', field: 'available_commands' }, { method: 'notification', field: 'available_commands_update' }]
      : [{ method: 'command', command: primaryCommand, args: ['--help'], parser: 'declared-cli-help' }],
    localDirectories: profile.commandDirs ?? [],
    ui: { autocomplete: true, hideWhenEmpty: true },
  }
}

function buildSkills(agent, profile, research) {
  return {
    schemaVersion: '1.0.0',
    support: research.skills?.support ?? (profile.skillsDirs?.length ? 'declared' : 'unknown'),
    nativeDirectories: profile.skillsDirs ?? [],
    discovery: 'workspace-and-user-config',
    reload: research.skills?.reload ?? 'unknown',
    fallback: 'matsya-prompt-injection',
    pathSafety: 'resolve-and-restrict-to-skill-root',
  }
}

function buildMcp(agent, profile, protocol, research) {
  return {
    schemaVersion: '1.0.0',
    support: research.mcp?.support ?? (protocol === 'acp' ? 'runtime' : 'unknown'),
    transports: {
      stdio: research.mcp?.transports?.stdio ?? (protocol === 'acp' ? 'runtime' : 'unknown'),
      http: research.mcp?.transports?.http ?? (protocol === 'acp' ? 'runtime' : 'unknown'),
      sse: research.mcp?.transports?.sse ?? (protocol === 'acp' ? 'runtime' : 'unknown'),
    },
    discovery: protocol === 'acp'
      ? [{ method: 'initialize', field: 'agentCapabilities.mcpCapabilities' }]
      : [{ method: 'manifest', field: 'declared-mcp-config', optional: true }],
    configuration: { source: 'matsya-or-agent', scope: ['user', 'workspace', 'session'] },
    toolPassthrough: 'runtime',
  }
}

function buildDiscovery(protocol, runtimeType, primaryCommand, profile) {
  return {
    schemaVersion: '1.0.0',
    identity: runtimeType === 'builtin' ? 'manifest' : 'health-check',
    capabilities: protocol === 'acp' ? 'acp-initialize' : 'manifest-and-safe-cli-probes',
    runtimeSequence: [
      'check-dependencies',
      'start-local-runtime',
      'initialize-protocol',
      'create-or-resume-session',
      'read-capabilities',
      'cache-snapshot',
    ],
    probes: runtimeType === 'builtin' ? [] : [{ command: primaryCommand, args: profile.detectArgs ?? ['--version'], timeoutMs: profile.healthTimeoutMs ?? 5000 }],
    unknownPolicy: 'preserve-unknown-and-hide-unsupported-controls',
  }
}

function packageReadme(agent, primaryCommand) {
  return `# ${agent.name}\n\nThis is the Matsya Reef integration package for ${agent.name}.\n\nIt is designed for local execution inside Matsya. Matsya installs this package on demand, checks dependencies, and starts the local runtime when the user runs the agent.\n\nPrimary command: \`${primaryCommand}\`\nSee \`matsya-agent.json\` and \`contributes/\` for the complete runtime, ACP, sidecar, dependency, setup, health, and permission contract.\n`
}

function resolveProfile(agent, research) {
  return {
    ...profileCatalog.defaults,
    ...(profileCatalog.profiles[agent.id] ?? {}),
    ...(research.integration ?? {}),
  }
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
