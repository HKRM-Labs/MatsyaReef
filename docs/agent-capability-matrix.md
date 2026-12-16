# Matsya Reef Agent Capability Matrix

Research snapshot: 2026-08-30. This is generated from seeds/agent-research.json and seeds/agents.json; run npm run generate:capabilities after changing either file.

Evidence summary: verified: 33, partial: 14, unverified: 1, ambiguous: 1.

The status is evidence quality, not a promise that every feature is available on every machine. `confirmed` means the cited first-party material supports the capability; `runtime` means Matsya should discover it from the local agent; `partial`, `ambiguous`, and `unverified` records remain gated until the missing evidence or installer exists.

| Agent | Status | Local entry | Protocol / transport | Confirmed capabilities | Runtime-discovered capabilities | Commands / modes | Skills / MCP | Sources |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Matsya CLI (`matsya-cli`) | verified | `built-in` | builtin / internal | streaming, tools, fileEditing, terminal, permissions, sessions, modelSwitching, modeSwitching, slashCommands, skills, mcp, auth | none declared | not declared | not declared | [source](https://github.com/HKRM-Labs/Matsya) |
| Aider (`aider`) | verified | `aider` | stdio / stdio | tools, fileEditing, terminal, modeSwitching, slashCommands | streaming, models, sessions | commands: help, add, drop, commit, diff, undo, models<br>modes: code, architect, ask | not declared | [source](https://aider.chat/docs/usage.html)<br>[source](https://github.com/Aider-AI/aider) |
| Amp (`amp-acp`) | partial | `amp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, slashCommands, mcp | models, modes, skills, auth | not declared | not declared | [source](https://ampcode.com/manual)<br>[source](https://github.com/sourcegraph/amp-examples-and-guides) |
| Antigravity (`antigravity`) | verified | `agy` | stdio / stdio | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modeSwitching, slashCommands, auth | models, skills, mcp | commands: config, settings, permissions, rewind, undo, fork, clear, resume<br>modes: plan | not declared | [source](https://www.antigravity.google/docs/cli/using)<br>[source](https://www.antigravity.google/docs/cli/headless/)<br>[source](https://antigravity.google/docs/cli-getting-started) |
| Auggie (`auggie`) | verified | `auggie --acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, planUpdates, diffPreviews, cancellation, sessions, skills, mcp, auth | models, modes, slashCommands | not declared | skills: runtime<br>MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.augmentcode.com/cli/reference)<br>[source](https://github.com/iOfficeAI/AionHub/tree/main/extensions/aionext-auggie) |
| Autohand Code (`autohand`) | verified | `autohand` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, resumeSessions, modeSwitching, slashCommands, skills, mcp, auth | streaming, models | commands: help, init, plan, mcp, skills, models, resume<br>modes: plan, auto, yolo | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: unknown | [source](https://github.com/autohandai/code-cli/)<br>[source](https://docs.autohand.ai/working-with-autohand-code/cli) |
| Claude Code (`claude-code`) | verified | `claude-agent-acp` | acp / stdio | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, slashCommands, skills, mcp, auth | models, modes, planUpdates, diffPreviews, cancellation | not declared | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.anthropic.com/en/docs/claude-code/cli-usage)<br>[source](https://github.com/iOfficeAI/AionHub/tree/main/extensions/aionext-claude) |
| Cline CLI (`cline`) | verified | `cline --acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, modeSwitching, skills, mcp, auth | models, slashCommands | modes: plan, act | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.cline.bot/cline-cli/overview)<br>[source](https://github.com/cline/cline) |
| CodeBuddy (`codebuddy`) | verified | `codebuddy --acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, skills, mcp, auth | models, modes, slashCommands | not declared | skills: declared<br>MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://staging-codebuddy.tencent.com/docs/cli/reference)<br>[source](https://github.com/iOfficeAI/AionHub/tree/main/extensions/aionext-codebuddy) |
| Codex CLI (`codex`) | verified | `codex-acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, promptImage, promptAudio, sessions, resumeSessions, skills, mcp, auth | models, modes, planUpdates, diffPreviews, cancellation, slashCommands | not declared | skills: declared<br>MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://help.openai.com/en/articles/11096431)<br>[source](https://github.com/iOfficeAI/AionHub/tree/main/extensions/aionext-codex) |
| Continue CLI (`continue-cli`) | verified | `cn` | stdio / stdio | tools, fileEditing, terminal, permissions, skills, mcp | streaming, models, sessions, modes | not declared | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: unknown | [source](https://docs.continue.dev/guides/cli)<br>[source](https://github.com/continuedev/continue) |
| Copilot (`copilot`) | verified | `copilot --acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, slashCommands, skills, mcp, auth | modes, planUpdates | commands: help, clear, context, mcp, model, plugin, resume, usage | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.github.com/en/copilot/get-started/cli-quickstart)<br>[source](https://docs.github.com/en/copilot/reference/copilot-cli-reference/cli-command-reference)<br>[source](https://docs.github.com/en/copilot/reference/copilot-cli-reference/acp-server) |
| Cortex Code (`cortex-code`) | verified | `cortex code` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, resumeSessions, auth | streaming, models, modes, slashCommands, skills, mcp | commands: help, mcp, models, resume<br>modes: plan, build | not declared | [source](https://docs.snowflake.com/en/user-guide/cortex-code/cortex-code-cli)<br>[source](https://snowcli.com/) |
| Corust Agent (`corust-agent`) | unverified | `corust-agent-acp` | acp / acp | none declared | streaming, tools, fileEditing, terminal, permissions, models, modes, sessions, mcp, auth | not declared | not declared | [source](https://github.com/agentclientprotocol/registry) |
| Crush (`crush`) | verified | `crush` | stdio / stdio | streaming, tools, fileEditing, terminal, sessions, modelSwitching, mcp | permissions, modes, skills | not declared | MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://github.com/charmbracelet/crush) |
| Cursor (`cursor`) | verified | `cursor-agent` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, skills, mcp, auth | streaming, modes, slashCommands | commands: help, mcp, login, logout, status, update, resume | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.cursor.com/en/cli/overview)<br>[source](https://docs.cursor.com/en/cli/reference/parameters)<br>[source](https://docs.cursor.com/en/cli/using) |
| DeepAgents (`deepagents`) | partial | `deepagents` | stdio / stdio | tools, fileEditing, terminal, sessions, auth | streaming, permissions, models, modes, skills, mcp | commands: help, models, resume<br>modes: plan, build | not declared | [source](https://docs.langchain.com/oss/python/deepagents/overview)<br>[source](https://github.com/langchain-ai/deepagents) |
| Devin (`devin`) | partial | `devin` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, auth | streaming, models, modes, skills, mcp | commands: help, mcp, skills, models, resume | not declared | [source](https://cli.devin.ai/reference/commands) |
| DimCode (`dimcode`) | verified | `dim acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, promptImage, promptAudio, sessions, resumeSessions, modelSwitching, modeSwitching, slashCommands, skills, mcp, auth | diffPreviews, contextUsage | commands: help, plan, models, mcp, plugins, resume<br>modes: plan, build | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://dimcode.dev/en/docs/cli/)<br>[source](https://www.dimcode.dev/en/docs/acp/) |
| Dirac (`dirac`) | partial | `dirac` | stdio / stdio | tools, fileEditing, terminal, permissions, modeSwitching, slashCommands, auth | streaming, models, sessions, mcp, skills | commands: help, plan, act, yolo, models, resume<br>modes: plan, act, yolo | not declared | [source](https://dirac.run/docs/cli)<br>[source](https://github.com/agentclientprotocol/registry) |
| Droid (`droid`) | partial | `droid` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, skills, mcp, auth | streaming, models, modes | commands: help, exec, mcp, skills, resume<br>modes: interactive, headless | not declared | [source](https://docs.factory.ai/droid-cli/overview)<br>[source](https://github.com/agentclientprotocol/registry) |
| fast-agent (`fast-agent`) | verified | `fast-agent --transport acp` | acp / acp | streaming, tools, sessions, modeSwitching, slashCommands, mcp | fileEditing, terminal, permissions, models, skills | not declared | MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://fast-agent.ai/)<br>[source](https://github.com/evalstate/fast-agent) |
| ForgeCode (`forgecode`) | partial | `forge` | stdio / stdio | tools, fileEditing, terminal, slashCommands | streaming, permissions, models, modes, sessions, mcp, skills | commands: help, compact, sage, muse, forge | not declared | [source](https://forgecode.dev/docs/)<br>[source](https://github.com/antinomyhq/forge) |
| Gemini CLI (`gemini-cli`) | verified | `gemini --acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, modelSwitching, modeSwitching, mcp, auth | slashCommands, skills, planUpdates | commands: help, models, mcp, resume<br>modes: default, auto_edit, yolo, plan | MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://github.com/google-gemini/gemini-cli/blob/main/docs/reference/configuration.md) |
| GLM Agent (`glm-acp-agent`) | verified | `glm-acp-agent` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, modelSwitching, modeSwitching, mcp, auth | models, slashCommands, skills | not declared | MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://www.npmjs.com/package/glm-acp-agent)<br>[source](https://github.com/stefandevo/glm-acp-agent) |
| Goose (`goose`) | verified | `goose acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, mcp, auth | models, modes, skills, slashCommands | not declared | skills: declared<br>MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://block.github.io/goose/index.html)<br>[source](https://github.com/aaif-goose/goose/blob/main/documentation/docs/guides/acp-clients.md)<br>[source](https://github.com/iOfficeAI/AionHub/tree/main/extensions/aionext-goose) |
| Grok Build (`grok`) | verified | `grok acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, modelSwitching, skills, mcp, auth | modes, slashCommands, contextUsage | commands: help, inspect, models, mcp, plugin, login | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.x.ai/build/overview)<br>[source](https://docs.x.ai/build/cli/reference) |
| Harn (`harn`) | ambiguous | `harn` | stdio / stdio | none declared | tools, fileEditing, terminal, permissions, models, modes, sessions, mcp, skills | not declared | not declared | [source](https://github.com/burin-labs/harn)<br>[source](https://github.com/agentclientprotocol/registry) |
| Hermes (`hermes`) | partial | `hermes` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, resumeSessions, auth | streaming, models, modes, skills, mcp | commands: help, profile, resume<br>modes: interactive, yolo | not declared | [source](https://hermes-agent.nousresearch.com/docs/)<br>[source](https://github.com/nousresearch/hermes-agent) |
| Junie (`junie`) | verified | `junie` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, resumeSessions, modeSwitching, skills, mcp, auth | streaming, models, slashCommands | commands: help, review, mcp, skills, resume<br>modes: classic, chat, plan | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: unknown | [source](https://junie.jetbrains.com/docs/junie-cli.html) |
| Kilo (`kilo`) | verified | `kilo acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, modeSwitching, skills, mcp, auth | slashCommands, planUpdates | commands: help, models, mcp, plugins, resume<br>modes: architect, ask, debug, orchestrator | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://kilo.ai/docs/code-with-ai/platforms/cli)<br>[source](https://github.com/Kilo-Org/kilocode/blob/main/packages/kilo-docs/pages/automate/mcp/using-in-cli.md) |
| Kimi (`kimi`) | verified | `kimi acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, modeSwitching, skills, mcp, auth | models, slashCommands | commands: help, models, mcp, plugins, resume, web | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://www.kimi.com/code/docs/en/)<br>[source](https://www.kimi.com/code/docs/en/kimi-code-cli/reference/kimi-command)<br>[source](https://github.com/MoonshotAI/kimi-cli) |
| Kiro (`kiro`) | verified | `kiro` | stdio / stdio | tools, fileEditing, terminal, permissions, sessions, modeSwitching, skills, mcp, auth | streaming, models, slashCommands | commands: help, agent, mcp, hooks, resume<br>modes: plan, build | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: unknown | [source](https://kiro.dev/docs/)<br>[source](https://kiro.dev/docs/cli/reference/slash-commands/)<br>[source](https://kiro.dev/docs/cli/chat/help-agent/) |
| MiMo Code (`mimo-code`) | partial | `mimo` | stdio / stdio | tools, fileEditing, terminal, auth | streaming, permissions, models, sessions, mcp, skills | commands: help, models, resume | not declared | [source](https://mimo.mi.com/docs/en-US/tokenplan/integration/mimo-code)<br>[source](https://www.npmjs.com/package/@mimo-ai/cli) |
| Nova (`nova`) | verified | `nova` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, auth | models, modes, skills, mcp, slashCommands | commands: setup, help, resume | not declared | [source](https://github.com/Compass-Agentic-Platform/nova)<br>[source](https://github.com/agentclientprotocol/registry) |
| omp (`omp`) | verified | `omp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, skills, mcp, auth | modes, slashCommands | commands: help, models, resume | skills: declared<br>MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://github.com/can1357/oh-my-pi)<br>[source](https://github.com/open-horizon-labs/oh-omp) |
| OpenClaw (`openclaw`) | partial | `openclaw agent exec --local` | stdio / stdio | tools, fileEditing, terminal, sessions, skills, auth | streaming, permissions, models, mcp | commands: agent, config, mcp, sessions, skills | skills: declared | [source](https://docs.openclaw.ai/cli/agent)<br>[source](https://docs.openclaw.ai/cli) |
| OpenCode (`opencode`) | verified | `opencode acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, modeSwitching, mcp, auth | models, skills, slashCommands | not declared | MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://thdxr.dev.opencode.ai/docs/cli/)<br>[source](https://github.com/iOfficeAI/AionHub/tree/main/extensions/aionext-opencode) |
| OpenHands CLI (`openhands`) | verified | `openhands acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, skills, mcp | models, modes, slashCommands | not declared | skills: declared<br>MCP: runtime; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.openhands.dev/)<br>[source](https://github.com/OpenHands/OpenHands) |
| Pi (`pi`) | partial | `pi` | stdio / stdio | tools, fileEditing, terminal, sessions, resumeSessions, skills, auth | streaming, permissions, models, mcp, slashCommands | commands: help, models, resume | skills: declared | [source](https://pi.dev/docs/latest)<br>[source](https://pi.dev/docs/latest/rpc) |
| Plandex (`plandex`) | partial | `plandex` | stdio / stdio | tools, fileEditing, terminal, diffPreviews, sessions | streaming, permissions, models, modes | not declared | not declared | [source](https://docs.plandex.ai/)<br>[source](https://github.com/plandex-ai/plandex) |
| Poolside (`poolside`) | verified | `pool acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, auth | models, modes, skills, mcp, slashCommands | commands: help, exec, resume<br>modes: interactive, headless | not declared | [source](https://docs.poolside.ai/cli/pool)<br>[source](https://github.com/poolsideai/pool) |
| Qoder (`qoder`) | verified | `qoder --acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, skills, mcp, auth | modes, slashCommands | commands: help, models, mcp, plugins, skills, hooks, agents, login, update, resume | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.qoder.com/cli/overview)<br>[source](https://docs.qoder.com/cli/cli-reference) |
| Qwen (`qwen-code`) | verified | `qwen-code --acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, skills, mcp, auth | modes, slashCommands | commands: help, skills, mcp, models, resume | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://qwenlm.github.io/qwen-code-docs/en/users/features/mcp/)<br>[source](https://github.com/QwenLM/qwen-code/blob/main/docs/users/features/skills.md)<br>[source](https://github.com/iOfficeAI/AionHub/tree/main/extensions/aionext-qwen) |
| siGit Code (`sigit`) | partial | `sigit` | acp / acp | tools, fileEditing, terminal, sessions, auth | streaming, permissions, models, modes, skills, mcp | commands: help, models, resume | not declared | [source](https://docs.sigit.si/) |
| Snow (`snow`) | partial | `snow` | stdio / stdio | tools, fileEditing, terminal, sessions, resumeSessions, mcp, auth | streaming, permissions, models, skills, slashCommands | commands: init, clear, resume, mcp, yolo, compact | not declared | [source](https://snowcli.com/)<br>[source](https://snowcli.com/docs) |
| Stakpak (`stakpak`) | partial | `stakpak` | stdio / stdio | tools, fileEditing, terminal, permissions, skills, mcp, auth | streaming, models, sessions, modes | commands: help, mcp, skills, resume | skills: declared | [source](https://github.com/stakpak/agent) |
| Vibe (`vibe`) | verified | `vibe-acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modeSwitching, skills, mcp, auth | models, slashCommands | commands: help, models, resume<br>modes: plan, accept-edits, auto-approve | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://docs.mistral.ai/getting-started/quickstarts/vibe-code/install-cli)<br>[source](https://docs.mistral.ai/vibe/code/cli/work-with-cli)<br>[source](https://docs.mistral.ai/vibe/code/choose-cli-vscode-web-sessions) |
| VT Code (`vtcode`) | verified | `vtcode acp` | acp / acp | streaming, tools, fileEditing, terminal, permissions, sessions, resumeSessions, modelSwitching, modeSwitching, skills, mcp, auth | models, slashCommands | commands: help, models, resume<br>modes: plan, build, auto | skills: declared<br>MCP: declared; stdio: runtime, http: runtime, sse: runtime | [source](https://github.com/vinhnx/VTCode)<br>[source](https://github.com/vinhnx/VTCode/blob/main/docs/guides/zed-acp.md) |

## Per-agent notes

### Matsya CLI (`matsya-cli`)

Matsya's built-in local agent. No external download is needed.

### Aider (`aider`)

Git-native terminal coding CLI supporting OpenAI-compatible and Ollama local models via environment configuration.

### Amp (`amp-acp`)

Amp CLI behavior is documented, but a stable vendor-managed ACP distribution was not verified for Matsya's package contract.

### Antigravity (`antigravity`)

Windows uses the PowerShell installer URL; Unix platforms use the vendor shell installer. ACP was not verified in the official CLI material.

### Autohand Code (`autohand`)

The CLI documents OpenRouter, Ollama, llama.cpp, and MLX providers. Matsya does not run a remote worker.

### Cline CLI (`cline`)

Cline CLI 2.0 supports headless execution, ACP via `cline --acp`, MCP, Plan/Act modes, and local models via Ollama or OpenAI-compatible endpoints.

### Continue CLI (`continue-cli`)

Continue CLI (`cn`) supports headless `-p` prompting, `config.yaml`, MCP tools, and local Ollama / OpenAI-compatible endpoints.

### Cortex Code (`cortex-code`)

The official command is the subcommand form `cortex code`; the registry keeps cortex as the executable and preserves the subcommand in entryArgs.

### Corust Agent (`corust-agent`)

The ACP registry names this adapter, but a stable authoritative source and release artifact were not located. Matsya must require a user-installed executable and hide managed download controls.

### Crush (`crush`)

Charmbracelet Crush documents terminal coding workflows, LSP, MCP, session switching, and automatic discovery for local Ollama, llama.cpp, and LM Studio models.

### Cursor (`cursor`)

The current CLI executable is cursor-agent; cursor remains a compatibility executable in the seed catalog.

### DeepAgents (`deepagents`)

The SDK, CLI, and ACP integration are documented, but exact release command wiring varies by distribution. Keep install user-guided until the ACP executable is pinned.

### Devin (`devin`)

Devin for Terminal is a local CLI, but its documented workflows can require Cognition service authentication. Matsya should disclose that network/provider dependency while keeping process execution local.

### Dirac (`dirac`)

The CLI flags and package are documented; ACP availability appears in registry metadata but was not confirmed in the primary CLI reference.

### Droid (`droid`)

Factory documents the local Droid CLI, approvals, MCP, Missions, and skills. ACP daemon syntax is kept gated until confirmed by the primary docs.

### fast-agent (`fast-agent`)

MCP-native workflow agent CLI supporting ACP via `--transport acp` (or `fast-agent-acp`), custom slash commands, modes, and local Ollama / OpenAI-compatible providers.

### ForgeCode (`forgecode`)

Terminal AI engineering harness with local OpenAI-compatible provider support, subagents, and slash commands. Wire dedicated non-interactive ACP/stdio flags in a later integration pass.

### GLM Agent (`glm-acp-agent`)

Requires a Z.AI credential and exposes ACP initialization, authentication, sessions, model/mode selection, streaming, and tool updates.

### Goose (`goose`)

AionHub's installer does not provide a Windows artifact; the package must expose platform availability before download.

### Grok Build (`grok`)

Grok Build supports local CLI, headless, and ACP workflows. Inspect is the preferred runtime discovery path for rules, skills, plugins, hooks, and MCP.

### Harn (`harn`)

The public Harn source describes an agent programming language/runtime. It is not yet verified as the same end-user coding agent represented by the catalog entry; no managed installer is offered.

### Hermes (`hermes`)

Hermes documents profiles, resume, providers, and autonomous execution. Pin the package/version in a later release before enabling managed installation.

### Junie (`junie`)

JetBrains documents cross-platform installation, plan mode, approvals, headless operation, skills, and MCP.

### Kilo (`kilo`)

Matsya launches Kilo locally; remote provider or service choices remain user-configured agent dependencies.

### Kimi (`kimi`)

Kimi exposes a local ACP process and separately documents local web HTTP/WebSocket service modes. Matsya uses ACP process mode.

### Kiro (`kiro`)

Kiro documents steering, permissions, hooks, MCP, custom agents, and slash commands under the .kiro configuration tree.

### MiMo Code (`mimo-code`)

MiMo Code installation and authentication are documented. MCP, skills, and ACP support were not sufficiently confirmed in the public primary material.

### Nova (`nova`)

This record refers to Compass Agentic Platform Nova, matching the Matsya catalog description, not Amazon Nova models.

### omp (`omp`)

Oh-My-Pi documents many providers, terminal tools, sessions, ACP, skills, and extensions. Provider credentials remain local configuration.

### OpenClaw (`openclaw`)

OpenClaw is an agent coordinator with gateway/session concepts. Matsya explicitly selects the documented local embedded path and does not provision a gateway.

### OpenHands CLI (`openhands`)

Open-source OpenHands CLI supports `openhands acp`, local execution, and local Ollama / OpenAI-compatible endpoints via configuration.

### Pi (`pi`)

Pi's local coding harness, RPC, session information, and skills are documented. A first-party ACP adapter was not confirmed, so Matsya uses the local CLI contract.

### Plandex (`plandex`)

Open-source Go terminal agent for multi-file tasks with staged diff review and custom local OpenAI-compatible / Ollama model configuration.

### Poolside (`poolside`)

The official CLI documents pool, pool exec, pool acp, working directory, model, mode, and resume flags.

### siGit Code (`sigit`)

siGit documents a local-first coding agent and ACP/editor integration. Pinning an install artifact and exact CLI command remains a release task.

### Snow (`snow`)

The official CLI documents Node installation, model/provider settings, MCP, and slash commands. ACP was not confirmed in the primary docs.

### Stakpak (`stakpak`)

Stakpak documents local DevOps/infrastructure workflows, MCP, skills/rule books, providers, and autopilot behavior. Treat it as infrastructure-focused rather than a generic coding adapter.

### Vibe (`vibe`)

Mistral Vibe supports local/OpenAI-compatible providers, skills, MCP, and a documented vibe-acp process.

### VT Code (`vtcode`)

Rust-native local agent with providers including Ollama/LM Studio/llama.cpp, tools, skills, MCP, ACP, A2A, sessions, and safety controls.

