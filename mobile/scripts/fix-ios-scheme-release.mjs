#!/usr/bin/env node
/**
 * Flips the iOS Xcode Scheme's LaunchAction (Run button) from Debug → Release.
 *
 * Why: Expo prebuild generates a scheme with Run = Debug, which forces the app
 * to fetch the JS bundle from Metro over LAN. On a physical iPhone this
 * frequently fails with `-1004 Could not connect` or "Local network
 * prohibited". For our workflow (Xcode-direct build → TestFlight) we always
 * want Run = Release so the JS bundle is embedded in the .app and behaviour
 * matches a TestFlight install.
 *
 * Idempotent. Safe to re-run. No-op if Run is already Release.
 *
 * Run manually:   node scripts/fix-ios-scheme-release.mjs
 * Run after prebuild: included via `prebuild:ios` npm script (see package.json).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import process from 'node:process';

const schemePath = resolve(
  process.cwd(),
  'ios/HealingTarot.xcodeproj/xcshareddata/xcschemes/HealingTarot.xcscheme',
);

if (!existsSync(schemePath)) {
  console.warn(`[fix-ios-scheme-release] Scheme not found at ${schemePath} — skipping (run \`npx expo prebuild -p ios\` first).`);
  process.exit(0);
}

const raw = readFileSync(schemePath, 'utf8');

// Only target the LaunchAction block (Test/Profile/Archive blocks have their own
// buildConfiguration and we leave them alone).
const updated = raw.replace(
  /(<LaunchAction\s+buildConfiguration\s*=\s*")Debug(")/,
  '$1Release$2',
);

if (updated === raw) {
  console.log('[fix-ios-scheme-release] Already Release (no change).');
  process.exit(0);
}

writeFileSync(schemePath, updated, 'utf8');
console.log('[fix-ios-scheme-release] LaunchAction flipped Debug → Release in HealingTarot.xcscheme');
