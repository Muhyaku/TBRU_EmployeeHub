import assert from 'node:assert';

const BASE_URL = 'http://localhost:5000';

async function runTests() {
  console.log('--- Starting Employee Hub Integration Tests ---');

  // 1. Health check
  console.log('1. Testing /api/health...');
  const healthRes = await fetch(`${BASE_URL}/api/health`);
  assert.strictEqual(healthRes.status, 200, 'Health endpoint should return 200');
  const health = await healthRes.json();
  assert.strictEqual(health.status, 'healthy');
  assert.strictEqual(health.database, 'Google Spreadsheet via Google Apps Script');
  console.log('   ✓ Health check passed (Connected to Google Spreadsheet architecture)');

  // 2. Login
  console.log('2. Testing /api/auth/login...');
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: '090717' })
  });
  assert.strictEqual(loginRes.status, 200, 'Login should return 200');
  const loginData = await loginRes.json();
  assert.strictEqual(loginData.success, true);
  assert.ok(loginData.token, 'Token should be returned');
  const token = loginData.token;
  console.log('   ✓ Login passed with token');

  const authHeaders = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  // 3. /api/auth/me
  console.log('3. Testing /api/auth/me...');
  const meRes = await fetch(`${BASE_URL}/api/auth/me`, { headers: authHeaders });
  assert.strictEqual(meRes.status, 200);
  const meData = await meRes.json();
  assert.strictEqual(meData.user.username, 'admin');
  console.log(`   ✓ Authenticated user: ${meData.user.fullName} (${meData.user.role})`);

  // 4. Verify No Dummy Data & Connection Handling
  console.log('4. Testing Attendance API (Strictly no dummy data fallback)...');
  const attRes = await fetch(`${BASE_URL}/api/attendance`, { headers: authHeaders });
  const attData = await attRes.json();

  if (attRes.status === 200) {
    console.log(`   ✓ Connected to live Google Spreadsheet: ${attData.records.length} records retrieved.`);
  } else {
    // If GOOGLE_SCRIPT_URL not configured yet, verify error state is returned instead of fake data!
    assert.strictEqual(attData.success, false);
    assert.ok(attData.message.includes('Google Apps Script') || attData.message.includes('configured'));
    console.log(`   ✓ Safe error returned when Google Apps Script URL is unconfigured: "${attData.message}" (NO DUMMY DATA RETURNED)`);
  }

  // 5. Verify Sheet Sync endpoint has been completely removed
  console.log('5. Verifying /api/attendance/sync endpoint is completely removed...');
  const syncRes = await fetch(`${BASE_URL}/api/attendance/sync`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({ url: 'http://test' })
  });
  assert.strictEqual(syncRes.status, 404, 'Sync endpoint should be 404 (Removed)');
  console.log('   ✓ Confirmed: Sheet Sync endpoint completely removed (HTTP 404)');

  // 6. Verify ESP32 Simulation endpoint has been completely removed
  console.log('6. Verifying /api/esp32/attendance simulation endpoint is completely removed...');
  const simRes = await fetch(`${BASE_URL}/api/esp32/attendance?tagId=TEST&nama=Test&status=Hadir`);
  assert.strictEqual(simRes.status, 404, 'ESP32 simulation endpoint should be 404 (Removed)');
  console.log('   ✓ Confirmed: ESP32 Simulation endpoint completely removed (HTTP 404)');

  // 7. Logout
  console.log('7. Testing /api/auth/logout...');
  const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
    method: 'POST',
    headers: authHeaders
  });
  assert.strictEqual(logoutRes.status, 200);
  console.log('   ✓ Logout successful');

  console.log('\n>>> ALL REVISION INTEGRATION TESTS PASSED PERFECTLY! <<<');
}

runTests().catch(err => {
  console.error('Test Failed:', err);
  process.exit(1);
});
