#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { bridge, DEFAULT_URL, remote, VERSION } from "./bridge.ts";

// stdout belongs to the protocol: everything a person should read goes to stderr
const apiKey = process.env.INDRAVA_API_KEY?.trim();
const url = process.env.INDRAVA_MCP_URL || DEFAULT_URL;

if (process.argv.includes("--help") || process.argv.includes("-h") || process.argv.includes("--version")) {
  console.error(
    `@indrava/mcp ${VERSION}: stdio bridge to the Indrava MCP server (${DEFAULT_URL})\n\n` +
      "  INDRAVA_API_KEY   required: a key from Developers in the Indrava app\n" +
      "  INDRAVA_MCP_URL   optional: another MCP endpoint\n",
  );
} else if (!apiKey) {
  console.error("@indrava/mcp: set INDRAVA_API_KEY (make a key under Developers in the Indrava app)");
  process.exitCode = 1;
} else {
  try {
    const { close } = await bridge(remote(apiKey, url), new StdioServerTransport());
    const stop = () => void close().finally(() => process.exit(0));
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    process.stdin.once("end", stop);
  } catch (e) {
    console.error(`@indrava/mcp: could not reach ${url}: ${e instanceof Error ? e.message : e}`);
    process.exitCode = 1;
  }
}
