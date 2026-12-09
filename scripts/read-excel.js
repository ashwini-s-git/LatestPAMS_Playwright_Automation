// scripts/read-excel.js
// Demonstrates utils/excelReader.ts by:
//   1. Creating test-data/PAMS_Sample_TestCases.xlsx with 5 sample PAMS test cases.
//   2. Reading it back and printing the extracted test cases.
//
// Usage:
//   node scripts/read-excel.js
//   node scripts/read-excel.js path/to/your/file.xlsx
'use strict';

const XLSX = require('xlsx');
const path = require('path');
const fs   = require('fs');

// ---------------------------------------------------------------------------
// Column normalisation (mirrors utils/excelReader.ts)
// ---------------------------------------------------------------------------

function normaliseKey(key) {
  return key.trim().replace(/[\s\-/]+/g, '_');
}

function cellToString(value) {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().split('T')[0];
  return String(value).trim();
}

function buildRow(raw) {
  const row = {
    TC_ID: '', Module: '', Scenario: '', Preconditions: '',
    Test_Steps: '', Test_Data: '', Expected_Results: '', Priority: '',
  };
  for (const [key, value] of Object.entries(raw)) {
    row[normaliseKey(key)] = cellToString(value);
  }
  return row;
}

// ---------------------------------------------------------------------------
// Core read function (plain JS equivalent of readWorkbook in excelReader.ts)
// ---------------------------------------------------------------------------

function readWorkbook(filePath) {
  const resolved = path.resolve(filePath);

  if (!fs.existsSync(resolved)) {
    throw new Error(`Excel file not found: ${resolved}`);
  }

  const ext = path.extname(resolved).toLowerCase();
  const supported = new Set(['.xlsx', '.xls', '.xlsm', '.ods', '.csv']);
  if (!supported.has(ext)) {
    throw new Error(`Unsupported format "${ext}". Supported: ${[...supported].join(', ')}`);
  }

  let workbook;
  try {
    workbook = XLSX.readFile(resolved, { cellDates: true, defval: '' });
  } catch (err) {
    throw new Error(`Failed to parse "${path.basename(resolved)}": ${err.message}`);
  }

  const worksheets = workbook.SheetNames.map((name) => {
    const sheet   = workbook.Sheets[name];
    const rawRows = XLSX.utils.sheet_to_json(sheet, { defval: '', raw: false });
    if (rawRows.length === 0) return { name, headers: [], rows: [], rowCount: 0 };
    const headers = Object.keys(rawRows[0]);
    const rows    = rawRows.map(buildRow).filter((r) => r.TC_ID !== '');
    return { name, headers, rows, rowCount: rows.length };
  });

  return {
    filePath: resolved,
    worksheets,
    totalTestCases: worksheets.reduce((sum, ws) => sum + ws.rowCount, 0),
  };
}

// ---------------------------------------------------------------------------
// Sample workbook creation
// ---------------------------------------------------------------------------

const SAMPLE_PATH = path.resolve(__dirname, '..', 'test-data', 'PAMS_Sample_TestCases.xlsx');

function createSampleWorkbook(outPath) {
  const headers = [
    'TC_ID', 'Module', 'Scenario', 'Preconditions',
    'Test Steps', 'Test Data', 'Expected Results', 'Priority',
  ];

  const rows = [
    [
      'TC_LOGIN_001', 'Login', 'Successful login with valid credentials',
      'Application is accessible at BASE_URL',
      '1. Navigate to /login\n2. Enter valid username\n3. Enter valid password\n4. Click Login button',
      'username=test_user, password=<from env>',
      'User is redirected to the Dashboard. Welcome message is displayed.',
      'P1',
    ],
    [
      'TC_LOGIN_002', 'Login', 'Login fails with invalid password',
      'Application is accessible at BASE_URL',
      '1. Navigate to /login\n2. Enter valid username\n3. Enter incorrect password\n4. Click Login button',
      'username=test_user, password=wrong_pass',
      'Error message "Invalid credentials" is displayed. User remains on login page.',
      'P1',
    ],
    [
      'TC_LOGIN_003', 'Login', 'Login fails with empty username',
      'Application is accessible at BASE_URL',
      '1. Navigate to /login\n2. Leave username empty\n3. Enter a password\n4. Click Login button',
      'username=(empty), password=any_pass',
      'Validation message "Username is required" is shown below the username field.',
      'P2',
    ],
    [
      'TC_ASSET_001', 'Asset Management', 'Create a new asset record',
      'User is logged in. Asset Management module is visible in the navigation.',
      '1. Navigate to Asset Management\n2. Click "New Asset"\n3. Fill in Asset Name, Type, and Location\n4. Click Save',
      'assetName=Test Asset 001, assetType=Equipment, location=Warehouse A',
      'Asset is created. Confirmation message "Asset saved successfully" is displayed. New asset appears in the asset list.',
      'P1',
    ],
    [
      'TC_ASSET_002', 'Asset Management', 'Search for an existing asset by name',
      'User is logged in. At least one asset record exists.',
      '1. Navigate to Asset Management\n2. Enter asset name in the search bar\n3. Click Search',
      'searchTerm=Test Asset 001',
      'Search results show the matching asset. No unrelated assets are displayed.',
      'P2',
    ],
  ];

  const data  = [headers, ...rows];
  const sheet = XLSX.utils.aoa_to_sheet(data);

  // Set column widths for readability
  sheet['!cols'] = [
    { wch: 15 }, { wch: 20 }, { wch: 45 }, { wch: 40 },
    { wch: 60 }, { wch: 45 }, { wch: 55 }, { wch: 10 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, 'PAMS Test Cases');

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  XLSX.writeFile(workbook, outPath);
}

// ---------------------------------------------------------------------------
// Print helpers
// ---------------------------------------------------------------------------

function printWorkbookSummary(result) {
  console.log('\n╔══════════════════════════════════════════════════════════════════╗');
  console.log('║               PAMS Excel Test Case Reader — Output              ║');
  console.log('╚══════════════════════════════════════════════════════════════════╝');
  console.log(`\nFile            : ${result.filePath}`);
  console.log(`Total worksheets: ${result.worksheets.length}`);
  console.log(`Total test cases: ${result.totalTestCases}`);

  for (const ws of result.worksheets) {
    console.log(`\n${'─'.repeat(70)}`);
    console.log(`Sheet: "${ws.name}"  (${ws.rowCount} test case${ws.rowCount !== 1 ? 's' : ''})`);
    console.log(`Headers: ${ws.headers.join(' | ')}`);
    console.log('─'.repeat(70));

    for (const row of ws.rows) {
      console.log(`\n  TC_ID           : ${row.TC_ID}`);
      console.log(`  Module          : ${row.Module}`);
      console.log(`  Scenario        : ${row.Scenario}`);
      console.log(`  Priority        : ${row.Priority}`);
      console.log(`  Preconditions   : ${row.Preconditions || '(none)'}`);
      console.log(`  Test Steps      :`);
      (row.Test_Steps || '(none)').split('\n').forEach((line) =>
        console.log(`                    ${line.trim()}`),
      );
      console.log(`  Test Data       : ${row.Test_Data || '(none)'}`);
      console.log(`  Expected Results: ${row.Expected_Results || '(none)'}`);

      // Show any extra columns beyond the standard eight
      const standard = new Set([
        'TC_ID','Module','Scenario','Preconditions',
        'Test_Steps','Test_Data','Expected_Results','Priority',
      ]);
      const extra = Object.entries(row).filter(([k]) => !standard.has(k) && row[k] !== '');
      if (extra.length > 0) {
        console.log(`  Extra columns   :`);
        extra.forEach(([k, v]) => console.log(`    ${k}: ${v}`));
      }
    }
  }

  console.log(`\n${'═'.repeat(70)}`);
  console.log('Extraction complete. Use utils/excelReader.ts in your Playwright tests.');
  console.log('═'.repeat(70) + '\n');
}

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------

const targetFile = process.argv[2] || SAMPLE_PATH;
const isSample   = !process.argv[2];

if (isSample) {
  if (!fs.existsSync(SAMPLE_PATH)) {
    console.log(`Creating sample workbook: ${SAMPLE_PATH}`);
    createSampleWorkbook(SAMPLE_PATH);
    console.log('Sample workbook created.\n');
  } else {
    console.log(`Using existing workbook: ${SAMPLE_PATH}\n`);
  }
}

try {
  const result = readWorkbook(targetFile);
  printWorkbookSummary(result);
} catch (err) {
  console.error(`\nError: ${err.message}`);
  process.exit(1);
}
