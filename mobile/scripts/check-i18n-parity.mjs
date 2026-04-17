import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function getKeys(obj, prefix = '') {
  const keys = [];
  for (const key of Object.keys(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (typeof obj[key] === 'object' && obj[key] !== null) {
      keys.push(...getKeys(obj[key], fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys;
}

async function main() {
  const enModule = await import(resolve(__dirname, '../i18n/locales/en.ts'));
  const viModule = await import(resolve(__dirname, '../i18n/locales/vi.ts'));

  const enKeys = new Set(getKeys(enModule.default));
  const viKeys = new Set(getKeys(viModule.default));

  const missingInVi = [...enKeys].filter((k) => !viKeys.has(k));
  const missingInEn = [...viKeys].filter((k) => !enKeys.has(k));

  let hasError = false;

  if (missingInVi.length > 0) {
    console.error('\n❌ Keys in EN but missing in VI:');
    missingInVi.forEach((k) => console.error(`  - ${k}`));
    hasError = true;
  }

  if (missingInEn.length > 0) {
    console.error('\n❌ Keys in VI but missing in EN:');
    missingInEn.forEach((k) => console.error(`  - ${k}`));
    hasError = true;
  }

  if (hasError) {
    console.error('\n💥 i18n parity check FAILED');
    process.exit(1);
  } else {
    console.log(`\n✅ i18n parity OK — ${enKeys.size} keys in both EN and VI`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
