const fs = require('fs');
const path = require('path');

const SECRET_PATTERNS = [
  { name: 'AWS Access Key', regex: /AKIA[0-9A-Z]{16}/g },
  { name: 'Stripe Secret Key', regex: /sk_(live|test)_[0-9a-zA-Z]{24,}/g },
  { name: 'GitHub Token', regex: /gh[pousr]_[A-Za-z0-9_]{36,}/g },
  { name: 'Generic High-Entropy Secret', regex: /(api_key|secret|token|password)\s*[:=]\s*['"][A-Za-z0-9_\-]{20,}['"]/gi }
];

function parseEnv(content) {
  const entries = {};
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx === -1) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    entries[key] = val;
  }
  return entries;
}

function generateTemplate(envContent) {
  return envContent
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) return line;
      const key = line.slice(0, line.indexOf('=')).trim();
      return `${key}=`;
    })
    .join('\n');
}

function diffEnv(envPath, examplePath) {
  const actual = parseEnv(fs.readFileSync(envPath, 'utf8'));
  const expected = parseEnv(fs.readFileSync(examplePath, 'utf8'));
  const missing = Object.keys(expected).filter((k) => !(k in actual) || actual[k] === '');
  const extra = Object.keys(actual).filter((k) => !(k in expected));
  return { missing, extra };
}

function scanDirectory(rootDir, ignoreDirs = new Set(['node_modules', '.git', 'dist', 'build'])) {
  const findings = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ignoreDirs.has(entry.name)) continue;
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile() && !entry.name.startsWith('.env')) {
        const ext = path.extname(entry.name);
        if (!['.js', '.ts', '.jsx', '.tsx', '.json', '.py', '.sh', '.yml', '.yaml'].includes(ext)) continue;
        const lines = fs.readFileSync(fullPath, 'utf8').split(/\r?\n/);
        lines.forEach((line, idx) => {
          for (const pattern of SECRET_PATTERNS) {
            if (pattern.regex.test(line)) {
              findings.push({ file: path.relative(rootDir, fullPath), line: idx + 1, type: pattern.name });
            }
            pattern.regex.lastIndex = 0;
          }
        });
      }
    }
  }
  walk(rootDir);
  return findings;
}

module.exports = { parseEnv, generateTemplate, diffEnv, scanDirectory };
