#!/usr/bin/env node
/**
 * Prepare the iOS project for a PRODUCTION TestFlight / App Store build.
 *
 * Why: `mobile/.env` holds DEV values (LAN IP, BYPASS_AUTH=true) and is
 * automatically loaded by both Expo CLI (at prebuild) and Metro (at JS bundle
 * time during xcodebuild). If we only override at prebuild we still ship dev
 * values into the JS bundle. So this script PHYSICALLY swaps .env →
 * .env.production for the duration of the prebuild + archive workflow, with
 * an atomic backup/restore.
 *
 * Flow:
 *   1. Back up `.env` → `.env.dev.bak` (idempotent — fails if backup already
 *      exists, which means a previous run never restored; user must inspect).
 *   2. Copy `.env.production` → `.env`.
 *   3. Run `expo prebuild --clean -p ios` with APP_ENV=production.
 *   4. Run `fix-ios-scheme-release.mjs` (Run config → Release).
 *   5. Print next-steps banner. We DO NOT auto-restore here because the user
 *      now needs to open Xcode and Archive — Metro will run during that and
 *      must see the prod .env. Restore is a separate command:
 *         npm run env:restore
 *
 * This separation is intentional: the prod `.env` must stay in place across
 * the Xcode Archive step. Once the archive is uploaded to TestFlight, run
 * `npm run env:restore` to get your dev `.env` back.
 */
import { existsSync, copyFileSync, readFileSync, renameSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import process from 'node:process';

const cwd = process.cwd();
const ENV = resolve(cwd, '.env');
const ENV_PROD = resolve(cwd, '.env.production');
const ENV_BAK = resolve(cwd, '.env.dev.bak');

function die(msg) {
  console.error(`\n❌ ${msg}\n`);
  process.exit(1);
}

if (!existsSync(ENV_PROD)) die(`Missing ${ENV_PROD}`);
if (!existsSync(ENV)) die(`Missing ${ENV}`);

if (existsSync(ENV_BAK)) {
  die(
    `Backup ${ENV_BAK} already exists — a previous prod build did not restore.\n` +
      `   Inspect it. If safe to discard, run:  rm ${ENV_BAK}\n` +
      `   Or restore it now:                    npm run env:restore`,
  );
}

// 1) Backup
copyFileSync(ENV, ENV_BAK);
console.log(`✅ Backed up .env → .env.dev.bak`);

// 2) Swap in production
copyFileSync(ENV_PROD, ENV);
console.log(`✅ Activated .env.production as .env`);
console.log('   Current API:', readFileSync(ENV, 'utf8').match(/EXPO_PUBLIC_API_BASE_URL=(.*)/)?.[1] ?? '(unset)');

// 3) Prebuild with APP_ENV=production
console.log('\n▶ Running expo prebuild --clean -p ios (APP_ENV=production)...');
const prebuild = spawnSync('npx', ['expo', 'prebuild', '--clean', '-p', 'ios'], {
  stdio: 'inherit',
  env: { ...process.env, APP_ENV: 'production' },
});
if (prebuild.status !== 0) {
  console.error('\n❌ expo prebuild failed. Restoring .env...');
  renameSync(ENV_BAK, ENV);
  process.exit(prebuild.status ?? 1);
}

// 4) Flip scheme Debug → Release
console.log('\n▶ Flipping Xcode scheme Run → Release...');
const flip = spawnSync('node', ['./scripts/fix-ios-scheme-release.mjs'], { stdio: 'inherit' });
if (flip.status !== 0) {
  console.error('\n❌ scheme flip failed. Restoring .env...');
  renameSync(ENV_BAK, ENV);
  process.exit(flip.status ?? 1);
}

// 5) Banner
console.log(`
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
✅ iOS project prepared for PRODUCTION build.
   • .env now points to https://healinglinh.life:8443
   • .env.dev.bak holds your dev config
   • Xcode scheme Run config = Release

NEXT STEPS in Xcode:
   1. cd ios && pod install   (if not already done by prebuild)
   2. open HealingTarot.xcworkspace
   3. Select target device:  Any iOS Device (arm64)
   4. Product → Archive
   5. Organizer → Distribute App → App Store Connect → Upload

AFTER upload completes, restore your dev .env:
   npm run env:restore
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`);
