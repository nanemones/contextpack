const fs = require("fs")
const path = require("path")
const { DEFAULT_IGNORES, BINARY_EXTENSIONS } = require("./core")

const MAX_FILE_BYTES = 256 * 1024

function parseGitignore(rootDir) {
  const giPath = path.join(rootDir, ".gitignore")
  if (!fs.existsSync(giPath)) return []
  return fs
    .readFileSync(giPath, "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("!"))
    .map((line) => line.replace(/^\//, "").replace(/\/$/, ""))
}

function isIgnoredByGitignore(relPath, patterns) {
  const normalized = relPath.split(path.sep).join("/")
  const parts = normalized.split("/")
  for (const pat of patterns) {
    if (!pat) continue
    if (pat.startsWith("*.")) {
      if (normalized.endsWith(pat.slice(1))) return true
    } else if (parts.includes(pat) || normalized === pat || normalized.startsWith(pat + "/")) {
      return true
    }
  }
  return false
}

function collectFiles(targetPath, options = {}) {
  const { maxFiles = Infinity, maxFileBytes = MAX_FILE_BYTES } = options
  const resolved = path.resolve(targetPath || ".")
  if (!fs.existsSync(resolved)) {
    throw new Error(`Path does not exist: ${resolved}`)
  }

  const stat = fs.statSync(resolved)
  if (stat.isFile()) {
    const ext = path.extname(resolved).toLowerCase()
    if (BINARY_EXTENSIONS.has(ext) || stat.size > maxFileBytes) return []
    return [{ path: path.basename(resolved), content: fs.readFileSync(resolved, "utf8") }]
  }

  const gitignorePatterns = parseGitignore(resolved)
  const files = []

  function walk(dir) {
    if (files.length >= maxFiles) return
    const entries = fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
    for (const entry of entries) {
      if (files.length >= maxFiles) break
      if (DEFAULT_IGNORES.has(entry.name)) continue

      const fullPath = path.join(dir, entry.name)
      const relPath = path.relative(resolved, fullPath).split(path.sep).join("/")
      if (isIgnoredByGitignore(relPath, gitignorePatterns)) continue

      if (entry.isDirectory()) {
        walk(fullPath)
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase()
        if (BINARY_EXTENSIONS.has(ext)) continue
        const fstat = fs.statSync(fullPath)
        if (fstat.size > maxFileBytes) continue
        try {
          const content = fs.readFileSync(fullPath, "utf8")
          if (content.includes("\u0000")) continue
          files.push({ path: relPath, content })
        } catch {
          // Skip unreadable files
        }
      }
    }
  }

  walk(resolved)
  return files
}

module.exports = { collectFiles, parseGitignore, isIgnoredByGitignore }
