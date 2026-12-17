#!/usr/bin/env node
const fs = require("fs")
const os = require("os")
const path = require("path")
const { packFiles } = require("./core")
const { collectFiles } = require("./fs-walker")
const { GUMROAD_CHECKOUT_URL, verifyGumroadLicense } = require("./license")

const FREE_MAX_FILES = 30
const LICENSE_CACHE_PATH = path.join(os.homedir(), ".contextpack-license.json")

function parseArgs(argv) {
  const args = { target: ".", format: "markdown", redact: false, skeleton: false, out: null, license: null, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === "-h" || a === "--help") args.help = true
    else if (a === "--xml") args.format = "xml"
    else if (a === "--format" && argv[i + 1]) args.format = argv[++i]
    else if (a === "--redact") args.redact = true
    else if (a === "--skeleton") args.skeleton = true
    else if ((a === "-o" || a === "--out") && argv[i + 1]) args.out = argv[++i]
    else if (a === "--license" && argv[i + 1]) args.license = argv[++i]
    else if (!a.startsWith("-")) args.target = a
  }
  return args
}

async function hasProLicense(cliLicenseKey) {
  const key = (cliLicenseKey || process.env.CONTEXTPACK_LICENSE_KEY || "").trim()
  if (key) {
    const res = await verifyGumroadLicense(key)
    if (res.valid) {
      try {
        fs.writeFileSync(LICENSE_CACHE_PATH, JSON.stringify({ licenseKey: key, verifiedAt: res.verifiedAt }))
      } catch {
        // Ignore cache write failure
      }
      return true
    }
    return false
  }
  try {
    if (fs.existsSync(LICENSE_CACHE_PATH)) {
      const cached = JSON.parse(fs.readFileSync(LICENSE_CACHE_PATH, "utf8"))
      if (cached?.licenseKey) return true
    }
  } catch {
    // Ignore cache read failure
  }
  return false
}

async function main() {
  const args = parseArgs(process.argv.slice(2))
  if (args.help) {
    console.log(`ContextPack CLI — Pack any codebase into an LLM prompt (Free & Pro)

Usage:
  npx github:nanemones/contextpack [path] [options]

Options:
  --format <markdown|xml>   Output format (default: markdown; xml requires Pro)
  --redact                  Auto-redact API keys & .env secrets (Pro)
  --skeleton                Extract function/class signatures only (Pro)
  -o, --out <file>          Write output to file instead of stdout
  --license <key>           Activate ContextPack Pro license key
  -h, --help                Show help

Pro ($9.99 one-time): ${GUMROAD_CHECKOUT_URL}`)
    return
  }

  const needsPro = args.format === "xml" || args.redact || args.skeleton
  const isPro = needsPro || args.license ? await hasProLicense(args.license) : false

  if (needsPro && !isPro) {
    console.error(`[ContextPack] Pro license required for --format xml, --redact, or --skeleton.\nGet Pro ($9.99 one-time): ${GUMROAD_CHECKOUT_URL}\nPass --license <KEY> or set CONTEXTPACK_LICENSE_KEY. Running Free Markdown mode (max ${FREE_MAX_FILES} files).`)
    args.format = "markdown"
    args.redact = false
    args.skeleton = false
  }

  const maxFiles = isPro ? Infinity : FREE_MAX_FILES
  const files = collectFiles(args.target, { maxFiles })
  const result = packFiles(files, {
    format: args.format,
    redact: args.redact,
    skeleton: args.skeleton,
    maxFiles,
  })

  if (args.out) {
    fs.writeFileSync(args.out, result.output, "utf8")
    console.error(`[ContextPack] Wrote ${result.fileCount} files (~${result.estimatedTokens} tokens) to ${args.out}`)
  } else {
    process.stdout.write(result.output + "\n")
    console.error(`[ContextPack] Packed ${result.fileCount} files (~${result.estimatedTokens} tokens, redacted=${result.redactedCount})`)
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error(`[ContextPack Error] ${err.message}`)
    process.exit(1)
  })
}

module.exports = { parseArgs, hasProLicense }
