#!/usr/bin/env node
// Zero-dependency MCP (Model Context Protocol) stdio server for ContextPack.
const readline = require("readline")
const { packFiles, estimateTokens } = require("./core")
const { collectFiles } = require("./fs-walker")
const { hasProLicense } = require("./cli")
const { GUMROAD_CHECKOUT_URL } = require("./license")

const SERVER_INFO = { name: "contextpack", version: "1.1.0" }
const TOOLS = [
  {
    name: "pack_codebase",
    description: "Pack a local directory or file into a token-counted, .gitignore-aware Markdown or Claude XML prompt. Supports secret redaction and skeleton compression (Pro).",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Absolute or relative path to pack (default: '.')" },
        format: { type: "string", enum: ["markdown", "xml"], description: "Output format (xml requires Pro)" },
        redact: { type: "boolean", description: "Redact API keys & .env secrets (Pro)" },
        skeleton: { type: "boolean", description: "Compress code to signatures only (Pro)" },
        maxFiles: { type: "number", description: "Max files to include (Free capped at 30)" },
      },
    },
  },
  {
    name: "estimate_tokens",
    description: "Estimate total LLM tokens and list included files for a directory without returning full file contents.",
    inputSchema: {
      type: "object",
      properties: {
        path: { type: "string", description: "Directory or file path to inspect" },
      },
      required: ["path"],
    },
  },
]

async function handleRequest(msg) {
  if (!msg || typeof msg !== "object") return null
  const { id, method, params } = msg

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      },
    }
  }
  if (method === "notifications/initialized") return null
  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: TOOLS } }
  }
  if (method === "tools/call") {
    const name = params?.name
    const args = params?.arguments || {}
    try {
      if (name === "estimate_tokens") {
        const files = collectFiles(args.path || ".")
        const totalChars = files.reduce((sum, f) => sum + f.content.length, 0)
        const summary = {
          fileCount: files.length,
          estimatedTokens: estimateTokens("x".repeat(totalChars)),
          files: files.map((f) => ({ path: f.path, tokens: estimateTokens(f.content) })),
        }
        return {
          jsonrpc: "2.0",
          id,
          result: { content: [{ type: "text", text: JSON.stringify(summary, null, 2) }] },
        }
      }
      if (name === "pack_codebase") {
        const wantsPro = args.format === "xml" || Boolean(args.redact) || Boolean(args.skeleton)
        const isPro = wantsPro ? await hasProLicense() : false
        const format = isPro && args.format === "xml" ? "xml" : "markdown"
        const redact = isPro && Boolean(args.redact)
        const skeleton = isPro && Boolean(args.skeleton)
        const maxFiles = isPro ? (args.maxFiles || Infinity) : Math.min(args.maxFiles || 30, 30)

        const files = collectFiles(args.path || ".", { maxFiles })
        const packed = packFiles(files, { format, redact, skeleton, maxFiles })
        const note = wantsPro && !isPro
          ? `\n\n[Note: Pro features (xml/redact/skeleton) require CONTEXTPACK_LICENSE_KEY — ${GUMROAD_CHECKOUT_URL}]`
          : ""
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{
              type: "text",
              text: `${packed.output}${note}\n\n<!-- files=${packed.fileCount} tokens=${packed.estimatedTokens} redacted=${packed.redactedCount} -->`,
            }],
          },
        }
      }
      return { jsonrpc: "2.0", id, error: { code: -32601, message: `Unknown tool: ${name}` } }
    } catch (err) {
      return { jsonrpc: "2.0", id, error: { code: -32000, message: err.message } }
    }
  }
  if (id !== undefined) {
    return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } }
  }
  return null
}

if (require.main === module) {
  const rl = readline.createInterface({ input: process.stdin, terminal: false })
  rl.on("line", async (line) => {
    const trimmed = line.trim()
    if (!trimmed) return
    try {
      const msg = JSON.parse(trimmed)
      const res = await handleRequest(msg)
      if (res) process.stdout.write(JSON.stringify(res) + "\n")
    } catch (err) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } }) + "\n")
    }
  })
}

module.exports = { handleRequest, TOOLS, SERVER_INFO }
