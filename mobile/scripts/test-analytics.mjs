/**
 * test-analytics.mjs — End-to-end GA4 Measurement Protocol diagnostic
 *
 * Run: node scripts/test-analytics.mjs
 *
 * This sends two test events with the EXACT payload format used by analytics.ts
 * (including session_id, engagement_time_msec, debug_mode: 1) and validates them.
 *
 * After running, open GA4 DebugView to confirm the events arrive:
 *   https://analytics.google.com/analytics/web/#/p.../ (Admin → DebugView)
 */

const MEASUREMENT_ID = 'G-78TFGZ4PDB';
const API_SECRET = 'kBsXecX9SDaUWwwC-r592A';
const CLIENT_ID = `${Date.now()}.${Math.floor(Math.random() * 1e9)}`;
const SESSION_ID = String(Date.now());

const payload = {
  client_id: CLIENT_ID,
  events: [
    {
      name: 'screen_view',
      params: {
        platform: 'ios',
        session_id: SESSION_ID,
        engagement_time_msec: 100,
        debug_mode: 1,
        screen_name: '/(tabs)/home',
        screen_class: '/(tabs)/home',
      },
    },
    {
      name: 'diag_test_fixed_payload',
      params: {
        platform: 'ios',
        session_id: SESSION_ID,
        engagement_time_msec: 100,
        debug_mode: 1,
        test_note: 'session_id_and_engagement_added',
      },
    },
  ],
};

console.log('=== GA4 Measurement Protocol Diagnostic ===');
console.log(`client_id : ${CLIENT_ID}`);
console.log(`session_id: ${SESSION_ID}`);
console.log('');
console.log('Payload:');
console.log(JSON.stringify(payload, null, 2));
console.log('');

// Step 1 — validate via debug endpoint
const validateRes = await fetch(
  `https://www.google-analytics.com/debug/mp/collect?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`,
  { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
);
const validateData = await validateRes.json();
const msgs = validateData.validationMessages ?? [];
if (msgs.length === 0) {
  console.log('Validation : PASSED ✓ — no errors');
} else {
  console.log('Validation ERRORS:');
  console.log(JSON.stringify(msgs, null, 2));
}

// Step 2 — send to live endpoint
const liveRes = await fetch(
  `https://www.google-analytics.com/mp/collect?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`,
  { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }
);
console.log(`Live send  : HTTP ${liveRes.status} ${liveRes.status === 204 ? '✓ accepted' : '✗ unexpected status'}`);
console.log('');
console.log('>>> Open GA4 DebugView within 30 s to see these events:');
console.log('    https://analytics.google.com/analytics/web/');
console.log('    Admin → DebugView → look for "diag_test_fixed_payload"');
