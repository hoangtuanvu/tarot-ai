#!/usr/bin/env node
/**
 * Restore the development .env from .env.dev.bak after a production iOS build.
 * Pairs with scripts/prepare-ios-prod.mjs.
 */
import { existsSync, renameSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const cwd = process.cwd();
const ENV = resolve(cwd, '.env');
const ENV_BAK = resolve(cwd, '.env.dev.bak');

if (!existsSync(ENV_BAK)) {
  console.log('ℹ️  No .env.dev.bak found — nothing to restore. Your .env is unchanged.');
  process.exit(0);
}

renameSync(ENV_BAK, ENV);
console.log('✅ Restored .env from .env.dev.bak');
console.log('   Current API:', readFileSync(ENV, 'utf8').match(/EXPO_PUBLIC_API_BASE_URL=(.*)/)?.[1] ?? '(unset)');
