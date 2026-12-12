#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { generateTemplate, diffEnv, scanDirectory } = require('../index');

const [, , cmd, target = '.'] = process.argv;

function printHelp() {
  console.log(`
EnvShield v1.1.0 - Zero-Dependency .env & Secret Auditor

Usage:
  envshield template [envFile]       Generate a safe .env.example from .env
  envshield check [envFile] [exFile] Verify all required keys exist and are non-empty
  envshield scan [directory]         Scan source files for hardcoded API keys/secrets
  envshield hook [repoDir]           Install a Git pre-commit hook to block secret leaks
`);
}

try {
  if (cmd === 'template') {
    const src = path.resolve(target === '.' ? '.env' : target);
    const out = path.resolve(path.dirname(src), '.env.example');
    fs.writeFileSync(out, generateTemplate(fs.readFileSync(src, 'utf8')));
    console.log(`Generated ${out}`);
  } else if (cmd === 'check') {
    const envFile = path.resolve(target === '.' ? '.env' : target);
    const exFile = path.resolve(process.argv[4] || '.env.example');
    const { missing, extra } = diffEnv(envFile, exFile);
    if (missing.length) {
      console.error(`Missing or empty keys: ${missing.join(', ')}`);
      process.exit(1);
    }
    console.log(`All required keys present.${extra.length ? ` Extra keys: ${extra.join(', ')}` : ''}`);
  } else if (cmd === 'scan') {
    const findings = scanDirectory(path.resolve(target));
    if (findings.length) {
      console.error(`Found ${findings.length} potential hardcoded secret(s):`);
      findings.forEach((f) => console.error(`  - ${f.file}:${f.line} [${f.type}]`));
      process.exit(1);
    }
    console.log('No hardcoded secrets detected.');
  } else if (cmd === 'hook') {
    const repoDir = path.resolve(target);
    const hooksDir = path.join(repoDir, '.git', 'hooks');
    if (!fs.existsSync(hooksDir)) {
      throw new Error(`No .git/hooks directory found at ${repoDir}`);
    }
    const hookPath = path.join(hooksDir, 'pre-commit');
    const script = `#!/bin/sh\nnode "${path.resolve(__filename)}" scan .\n`;
    fs.writeFileSync(hookPath, script, { mode: 0o755 });
    console.log(`Installed pre-commit secret scanner at ${hookPath}`);
  } else {
    printHelp();
  }
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(1);
}
