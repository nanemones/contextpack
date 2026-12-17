# ContextPack — Codebase to LLM Prompt Packer

**Right-click any files or folders in VS Code, Cursor, Windsurf, or VSCodium to pack them into a clean, token-counted, secret-redacted prompt for ChatGPT, Claude, or Gemini.**

- **100% local & zero dependencies** — your code never leaves your machine.
- **Smart defaults** — automatically skips `node_modules`, `.git`, build folders, and binary assets.
- **Live token estimate** — instantly know how many tokens you just copied.

## Free vs Pro ($9.99 One-Time)

| Feature | Free | Pro ($9.99 once) |
| :--- | :---: | :---: |
| Right-click files/folders → Markdown prompt + file tree | Up to 15 files | Unlimited files |
| Live token count estimate | Yes | Yes |
| **Claude-optimized XML** (`<file path="...">`) | — | Yes |
| **Auto Secret & API Key Redaction** (OpenAI, Anthropic, AWS, GitHub, JWT, `.env`) | — | Yes |
| **Skeleton / Signature-Only Compression** (saves 60–75% tokens on large repos) | — | Yes |

## Quick Start (Zero Install — CLI & MCP Server)

### 1. Instant CLI (No Extension Store Needed)
```bash
# Pack current repo into a token-counted Markdown prompt
npx github:nanemones/contextpack .

# Pro: Claude XML + Auto Secret Redaction + Skeleton Mode
CONTEXTPACK_LICENSE_KEY=YOUR_KEY npx github:nanemones/contextpack . --xml --redact --skeleton -o prompt.xml
```

### 2. MCP Server (Claude Desktop / Cursor / Windsurf / Cline)
Add to your MCP config:
```json
{
  "mcpServers": {
    "contextpack": {
      "command": "npx",
      "args": ["-y", "--package=github:nanemones/contextpack", "contextpack-mcp"],
      "env": {
        "CONTEXTPACK_LICENSE_KEY": ""
      }
    }
  }
}
```

### 3. VS Code / Cursor / Windsurf Extension (`.vsix`)
Download `contextpack-1.0.0.vsix` from [GitHub Releases](https://github.com/nanemones/contextpack/releases), then run **Extensions: Install from VSIX...** (or `code --install-extension contextpack-1.0.0.vsix`).

## Upgrade to Pro

👉 **[Get ContextPack Pro ($9.99 one-time) on Gumroad](https://nicolastic1642.gumroad.com/l/contextpack-pro)**

## MCP Directory & Inspector

Listed in the [Glama MCP Servers](https://glama.ai/mcp/servers) directory. You can browse its tools (`pack_codebase`, `estimate_tokens`), check its quality score, and test it online using the [Glama MCP Inspector](https://glama.ai/mcp/inspector).
