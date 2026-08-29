# AionHub Reference Adapters

These extension files are copied from the public AionHub repository for the
seven ACP integrations that currently have concrete AionHub packages in this
checkout: Auggie, Claude Code, CodeBuddy, Codex, Goose, OpenCode, and Qwen.

Source: https://github.com/iOfficeAI/AionHub

The files are retained as protocol and installer references for Matsya Reef.
Matsya's Rust runtime must use the Reef contribution files as its source of
truth and must not execute an installer script without applying its own
permission, platform, checksum, and cancellation checks.

The copied files are distributed under the AionHub Apache License 2.0. See
`licenses/AionHub-LICENSE.txt`.
