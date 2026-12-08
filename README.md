# @indrava/mcp

[![npm](https://img.shields.io/npm/v/@indrava/mcp)](https://www.npmjs.com/package/@indrava/mcp)
[![CI](https://github.com/IndravaPosting/indrava-mcp/actions/workflows/ci.yml/badge.svg)](https://github.com/IndravaPosting/indrava-mcp/actions/workflows/ci.yml)

Use [Indrava](https://indrava.net), a social media scheduler, from any AI client that speaks the
Model Context Protocol. Every operation of the Indrava API is an MCP tool: list channels, draft,
schedule and retry posts, read analytics, manage media.

Indrava hosts the MCP server at **`https://api.indrava.net/mcp`** (streamable HTTP, bearer
token). Clients that support remote HTTP servers can connect to it directly. For clients that
only run local commands, this package is a tiny stdio bridge: `npx -y @indrava/mcp`.

## Get a key

Make an API key under **Developers** in the app (<https://app.indrava.net>). Give an agent only
the scopes it needs: without `posts:publish` it can only save drafts, which is the safe default
for an assistant that should prepare posts for a human to approve.

Below, `YOUR_API_KEY` is that key. The bridge reads it from `INDRAVA_API_KEY`; set
`INDRAVA_MCP_URL` only to point at another endpoint.

## Claude Code

```sh
# remote HTTP
claude mcp add --transport http indrava https://api.indrava.net/mcp \
  --header "Authorization: Bearer YOUR_API_KEY"

# or stdio
claude mcp add indrava --env INDRAVA_API_KEY=YOUR_API_KEY -- npx -y @indrava/mcp
```

## Claude Desktop

Settings > Developer > Edit Config (`claude_desktop_config.json`). Claude Desktop runs local
commands, so use the stdio bridge:

```json
{
  "mcpServers": {
    "indrava": {
      "command": "npx",
      "args": ["-y", "@indrava/mcp"],
      "env": { "INDRAVA_API_KEY": "YOUR_API_KEY" }
    }
  }
}
```

Remote alternative: Settings > Connectors > Add custom connector with
`https://api.indrava.net/mcp` (it signs in with OAuth, no key needed).

## Cursor

`~/.cursor/mcp.json` (or `.cursor/mcp.json` in a project).

Remote HTTP:

```json
{
  "mcpServers": {
    "indrava": {
      "url": "https://api.indrava.net/mcp",
      "headers": { "Authorization": "Bearer YOUR_API_KEY" }
    }
  }
}
```

stdio:

```json
{
  "mcpServers": {
    "indrava": {
      "command": "npx",
      "args": ["-y", "@indrava/mcp"],
      "env": { "INDRAVA_API_KEY": "YOUR_API_KEY" }
    }
  }
}
```

## VS Code

`.vscode/mcp.json`. Remote HTTP:

```json
{
  "servers": {
    "indrava": {
      "type": "http",
      "url": "https://api.indrava.net/mcp",
      "headers": { "Authorization": "Bearer ${input:indrava-key}" }
    }
  },
  "inputs": [
    { "id": "indrava-key", "type": "promptString", "description": "Indrava API key", "password": true }
  ]
}
```

stdio:

```json
{
  "servers": {
    "indrava": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "@indrava/mcp"],
      "env": { "INDRAVA_API_KEY": "${input:indrava-key}" }
    }
  },
  "inputs": [
    { "id": "indrava-key", "type": "promptString", "description": "Indrava API key", "password": true }
  ]
}
```

## Windsurf

`~/.codeium/windsurf/mcp_config.json`. Remote HTTP:

```json
{
  "mcpServers": {
    "indrava": {
      "serverUrl": "https://api.indrava.net/mcp",
      "headers": { "Authorization": "Bearer YOUR_API_KEY" }
    }
  }
}
```

stdio:

```json
{
  "mcpServers": {
    "indrava": {
      "command": "npx",
      "args": ["-y", "@indrava/mcp"],
      "env": { "INDRAVA_API_KEY": "YOUR_API_KEY" }
    }
  }
}
```

## How the bridge works

It connects to the remote server with your key, then serves the same tools over stdio and
forwards each `tools/list` and `tools/call` unchanged, errors included. It keeps no state and
logs only to stderr (stdout carries the protocol). Needs Node 20 or newer.

## Develop

```sh
npm install
npm test        # the bridge against an in-memory fake server; no network
npm run build
```

Related: [indrava-cli](https://github.com/IndravaPosting/indrava-cli),
[indrava-skills](https://github.com/IndravaPosting/indrava-skills). Docs:
<https://indrava.forumulate.com>. MIT licensed.
