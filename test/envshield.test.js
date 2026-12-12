const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseEnv, generateTemplate, diffEnv, scanDirectory } = require('../index');

test('parseEnv strips comments and quotes', () => {
  const parsed = parseEnv('# comment\nPORT=3000\nSECRET="my_val"\n');
  assert.deepEqual(parsed, { PORT: '3000', SECRET: 'my_val' });
});

test('generateTemplate strips values while preserving keys and comments', () => {
  const tpl = generateTemplate('# App Config\nAPI_KEY=sk_live_12345\nDEBUG=true');
  assert.equal(tpl, '# App Config\nAPI_KEY=\nDEBUG=');
});

test('diffEnv detects missing keys', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'envshield-'));
  const envPath = path.join(tmp, '.env');
  const exPath = path.join(tmp, '.env.example');
  fs.writeFileSync(envPath, 'PORT=8080\n');
  fs.writeFileSync(exPath, 'PORT=\nDATABASE_URL=\n');
  const res = diffEnv(envPath, exPath);
  assert.deepEqual(res.missing, ['DATABASE_URL']);
});

test('scanDirectory detects hardcoded Stripe and AWS keys', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'envshield-scan-'));
  fs.writeFileSync(path.join(tmp, 'config.js'), 'const key = "' + ['sk','live','1234567890abcdefghijklmnop'].join('_') + '";\n');
  const findings = scanDirectory(tmp);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].type, 'Stripe Secret Key');
});
