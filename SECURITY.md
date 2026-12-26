# Security

## Supported versions

Security fixes are prepared for the latest released line, currently **1.2.x**, on the DSH range declared in `package.json`.

## Reporting

Use [Security → Report a vulnerability](https://github.com/ArkTsing/dsh-ai-receipt/security/advisories/new) for non-public reports. Include the plugin version, DSH version, reproduction steps, and affected files. Do not attach real API keys, conversation content, or private receipts.

## Data flow

The plugin stores settings, a receipt index, and generated receipt files in the local DSH data folder. It reads token usage from committed session events. It does not upload conversation content. The only optional outbound request is the public `models.dev` price catalog.

## Generated files

Ticket JSON intentionally excludes prompts, replies, tool arguments, and credentials. If “Show conversation title” is enabled, the title is written into receipt JSON and rendered on the receipt; it is off by default.
