import assert from 'node:assert';
import http from 'node:http';
import { googleAppsScriptService } from '../src/services/googleAppsScript.service.js';
import { config } from '../src/config.js';

// Create a mock Google Apps Script Web App server to verify end-to-end integration
const mockRecords = [
  {
    date: '24/11/2026',
    time: '08:00:15',
    name: 'Meri',
    uid: '93A7BD02',
    status: 'Hadir'
  },
  {
    date: '24/11/2026',
    time: '08:15:30',
    name: 'Yanto',
    uid: 'D5AE2862',
    status: 'Hadir'
  },
  {
    date: '24/11/2026',
    time: '08:20:10',
    name: 'Tidak Dikenal',
    uid: 'ABC12345',
    status: 'Ditolak'
  },
  {
    date: '23/11/2026',
    time: '09:00:00',
    name: 'Siti Rahma',
    uid: 'A1C2E3F4',
    status: 'Hadir'
  }
];

let server;
const PORT = 5566;

before();

async function before() {
  server = http.createServer((req, res) => {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      let parsed = {};
      try { parsed = JSON.parse(body); } catch {}

      if (parsed.action === 'listAttendance') {
        if (parsed.apiKey !== 'test_api_key') {
          res.writeHead(403, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ success: false, error: 'Unauthorized: Invalid API key' }));
          return;
        }

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          success: true,
          total: mockRecords.length,
          limit: 100,
          offset: 0,
          data: mockRecords
        }));
        return;
      }

      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ success: false, error: 'Invalid action' }));
    });
  });

  server.listen(PORT, async () => {
    console.log(`[Mock Google Apps Script Server] listening on port ${PORT}`);
    await runServiceTests();
  });
}

async function runServiceTests() {
  console.log('\n--- Running Google Apps Script Service Tests ---');

  // Configure service to point to test server
  config.googleScriptUrl = `http://localhost:${PORT}`;
  config.googleScriptApiKey = 'test_api_key';

  // 1. Test Fetch & Normalization
  console.log('1. Testing fetchFromAppsScript...');
  const records = await googleAppsScriptService.fetchFromAppsScript(true);
  assert.strictEqual(records.length, 4, 'Should fetch 4 mock records');
  assert.strictEqual(records[0].date, '24/11/2026');
  assert.strictEqual(records[0].uid, 'ABC12345', 'Should sort newest time first (08:20:10)');
  assert.strictEqual(records[0].status, 'Ditolak');
  console.log('   ✓ Records normalized and sorted chronologically descending');

  // 2. Test Search Filter
  console.log('2. Testing search filter (q="yanto")...');
  const searchResult = await googleAppsScriptService.getAttendanceRecords({ q: 'yanto' });
  assert.strictEqual(searchResult.records.length, 1);
  assert.strictEqual(searchResult.records[0].name, 'Yanto');
  console.log('   ✓ Search by name works correctly');

  // 3. Test Status Filter
  console.log('3. Testing status filter (status="Ditolak")...');
  const rejectedResult = await googleAppsScriptService.getAttendanceRecords({ status: 'Ditolak' });
  assert.strictEqual(rejectedResult.records.length, 1);
  assert.strictEqual(rejectedResult.records[0].uid, 'ABC12345');
  console.log('   ✓ Status filter works correctly ("Ditolak" distinguished from "Hadir")');

  // 4. Test Date Filter
  console.log('4. Testing date filter (date="23/11/2026")...');
  const dateResult = await googleAppsScriptService.getAttendanceRecords({ date: '23/11/2026' });
  assert.strictEqual(dateResult.records.length, 1);
  assert.strictEqual(dateResult.records[0].name, 'Siti Rahma');
  console.log('   ✓ Date filter works correctly');

  // 5. Test Overview Metrics Calculation
  console.log('5. Testing getOverviewStats...');
  const overview = await googleAppsScriptService.getOverviewStats({ date: '24/11/2026' });
  assert.strictEqual(overview.totalRecords, 3, 'Total records on 24/11/2026 should be 3');
  assert.strictEqual(overview.presentCount, 2, 'Present count should be 2 (Meri, Yanto)');
  assert.strictEqual(overview.rejectedCount, 1, 'Rejected count should be 1');
  assert.strictEqual(overview.attendanceRate, 67, 'Attendance rate should be (2/3)*100 = 67%');
  console.log(`   ✓ Overview statistics: Total=${overview.totalRecords}, Present=${overview.presentCount}, Rejected=${overview.rejectedCount}, Rate=${overview.attendanceRate}%`);

  // 6. Test CSV Export
  console.log('6. Testing exportCsv...');
  const csv = await googleAppsScriptService.exportCsv({ date: '24/11/2026' });
  assert.ok(csv.startsWith('\uFEFFNo,Tanggal,Waktu (WIB),Nama Karyawan,UID Kartu,Status'));
  assert.ok(csv.includes('Yanto'));
  assert.ok(csv.includes('ABC12345'));
  console.log('   ✓ CSV export contains UTF-8 BOM and correct headers');

  // 7. Test API Key Protection / Error Handling
  console.log('7. Testing API Key authentication failure...');
  config.googleScriptApiKey = 'WRONG_KEY';
  let caughtError = null;
  try {
    await googleAppsScriptService.fetchFromAppsScript(true);
  } catch (err) {
    caughtError = err;
  }
  assert.ok(caughtError !== null, 'Should fail with unauthorized error');
  console.log(`   ✓ Error handled safely: "${caughtError.message}"`);

  server.close(() => {
    console.log('\n>>> ALL GOOGLE APPS SCRIPT SERVICE TESTS PASSED! <<<');
    process.exit(0);
  });
}
