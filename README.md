# EnvShield v1.0.0

Zero-dependency Node.js CLI to audit `.env` files, generate clean `.env.example` templates, and scan codebases for hardcoded API keys before you commit.

## Features
- **Zero Dependencies:** Uses only native Node.js (`fs`, `path`)—fast startup, zero supply-chain bloat.
- **Template Generator (`envshield template`):** Strips secret values while keeping keys and comments intact.
- **Environment Validator (`envshield check`):** Catches missing or empty required environment variables before deployment.
- **Secret Leak Scanner (`envshield scan`):** Detects AWS keys, Stripe secret keys, GitHub tokens, and hardcoded credentials across `.js`, `.ts`, `.py`, `.json`, `.sh`, and `.yml` files.

## Quick Start
```bash
# Generate .env.example from .env
node bin/envshield.js template .env

# Verify .env has every required key from .env.example
node bin/envshield.js check .env .env.example

# Scan project directory for hardcoded secrets
node bin/envshield.js scan .



## Commercial Release & Pre-Built Bundle
Get the packaged release bundle on Whop: https://whop.com