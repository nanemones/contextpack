const { describe, it, expect } = require("bun:test")
const path = require("path")
const { collectFiles } = require("../src/fs-walker")
const { parseArgs } = require("../src/cli")
const { handleRequest } = require("../src/mcp")

const REPO_ROOT = path.resolve(__dirname, "..")

describe("ContextPack CLI & MCP", () => {
  it("collects source files while respecting DEFAULT_IGNORES", () => {
    const files = collectFiles(path.join(REPO_ROOT, "src"))
    const names = files.map((f) => f.path)
    expect(names).toContain("core.js")
    expect(names).toContain("cli.js")
    expect(names).toContain("mcp.js")
  })

  it("parses CLI flags accurately", () => {
    const parsed = parseArgs(["./src", "--xml", "--redact", "--skeleton", "-o", "out.xml"])
    expect(parsed.target).toBe("./src")
    expect(parsed.format).toBe("xml")
    expect(parsed.redact).toBe(true)
    expect(parsed.skeleton).toBe(true)
    expect(parsed.out).toBe("out.xml")
  })

  it("handles MCP initialize, tools/list, and estimate_tokens", async () => {
    const init = await handleRequest({ jsonrpc: "2.0", id: 1, method: "initialize" })
    expect(init.result.serverInfo.name).toBe("contextpack")

    const list = await handleRequest({ jsonrpc: "2.0", id: 2, method: "tools/list" })
    expect(list.result.tools.map((t) => t.name)).toEqual(["pack_codebase", "estimate_tokens"])

    const est = await handleRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "estimate_tokens", arguments: { path: path.join(REPO_ROOT, "src") } },
    })
    const payload = JSON.parse(est.result.content[0].text)
    expect(payload.fileCount).toBeGreaterThanOrEqual(4)
    expect(payload.estimatedTokens).toBeGreaterThan(100)
  })
})
