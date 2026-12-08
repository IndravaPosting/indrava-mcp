import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";

export const VERSION = "0.1.0";
export const DEFAULT_URL = "https://api.indrava.net/mcp";

/** The remote transport: streamable HTTP with the API key as a bearer token. */
export const remote = (apiKey: string, url = DEFAULT_URL, fetch?: typeof globalThis.fetch) =>
  new StreamableHTTPClientTransport(new URL(url), {
    requestInit: { headers: { authorization: `Bearer ${apiKey}` } },
    fetch,
  });

/**
 * Connects to the remote server over `upstream`, and serves the same tools on `downstream`
 * (stdio in production). The remote server is stateless and offers tools only, so listing and
 * calling tools is all that is forwarded; its answers and errors pass through unchanged.
 */
export async function bridge(upstream: Transport, downstream: Transport) {
  const client = new Client({ name: "indrava-mcp", version: VERSION });
  await client.connect(upstream);
  const info = client.getServerVersion();
  const server = new Server(
    { name: info?.name ?? "indrava", version: info?.version ?? VERSION },
    { capabilities: { tools: {} }, instructions: client.getInstructions() },
  );
  server.setRequestHandler(ListToolsRequestSchema, (request) => client.listTools(request.params));
  server.setRequestHandler(CallToolRequestSchema, (request) => client.callTool(request.params));
  await server.connect(downstream);
  return { client, server, close: () => Promise.all([server.close(), client.close()]) };
}
