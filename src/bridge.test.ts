import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import { expect, test, vi } from "vitest";
import { bridge, remote } from "./bridge.ts";

// a fake remote Indrava server: no network, both ends of each hop in memory
async function setup() {
  const seen: unknown[] = [];
  const remote = new Server({ name: "indrava", version: "9.9.9" }, { capabilities: { tools: {} } });
  remote.setRequestHandler(ListToolsRequestSchema, async () => ({
    tools: [{ name: "channels_list", description: "List channels", inputSchema: { type: "object" } }],
  }));
  remote.setRequestHandler(CallToolRequestSchema, async (request) => {
    seen.push(request.params);
    if (request.params.name === "boom") return { isError: true, content: [{ type: "text", text: "no scope" }] };
    return { content: [{ type: "text", text: JSON.stringify([{ id: "c1" }]) }] };
  });
  const [upstreamClient, upstreamServer] = InMemoryTransport.createLinkedPair();
  await remote.connect(upstreamServer);
  const [downstreamClient, downstreamServer] = InMemoryTransport.createLinkedPair();
  const bridged = await bridge(upstreamClient, downstreamServer);
  const client = new Client({ name: "test", version: "0" });
  await client.connect(downstreamClient);
  return { client, seen, bridged };
}

test("tools list and calls pass through to the remote server", async () => {
  const { client, seen, bridged } = await setup();
  expect(client.getServerVersion()?.name).toBe("indrava");
  expect((await client.listTools()).tools.map((t) => t.name)).toEqual(["channels_list"]);
  const result = await client.callTool({ name: "channels_list", arguments: { limit: 1 } });
  expect(result.content).toEqual([{ type: "text", text: '[{"id":"c1"}]' }]);
  expect(seen).toMatchObject([{ name: "channels_list", arguments: { limit: 1 } }]);
  await bridged.close();
});

test("a tool error from the remote server is passed on as one", async () => {
  const { client, bridged } = await setup();
  const result = await client.callTool({ name: "boom", arguments: {} });
  expect(result).toMatchObject({ isError: true, content: [{ text: "no scope" }] });
  await bridged.close();
});

test("the remote transport sends the API key as a bearer token", async () => {
  const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValue(new Response("nope", { status: 401 }));
  const [, downstream] = InMemoryTransport.createLinkedPair();
  await expect(bridge(remote("ik_test", "https://mcp.test/mcp", fetch), downstream)).rejects.toThrow();
  const headers = new Headers(fetch.mock.calls[0]?.[1]?.headers);
  expect(fetch.mock.calls[0]?.[0].toString()).toBe("https://mcp.test/mcp");
  expect(headers.get("authorization")).toBe("Bearer ik_test");
});
