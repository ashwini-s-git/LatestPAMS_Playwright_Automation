// utils/excelReader.ts
// Reads .xlsx workbooks and converts each worksheet into structured test-case objects.
// Uses the `xlsx` package (already a project dependency).
import * as XLSX from 'xlsx';
import fs from 'fs';
import path from 'path';

/** One row from an Excel test-case sheet.
 *  Named fields cover the standard PAMS test-case columns.
 *  Any extra columns from the sheet are stored under their normalised key. */
export interface TestCaseRow {
  TC_ID: string;
  Module: string;
  Scenario: string;
  Preconditions: string;
  Test_Steps: string;
  Test_Data: string;
  Expected_Results: string;
  Priority: string;
  [key: string]: string;
}

export interface WorksheetResult {
  /** Sheet tab name as it appears in the workbook. */
  name: string;
  /** Original column headers (before normalisation). */
  headers: string[];
  /** Extracted test-case rows with empty TC_ID rows removed. */
  rows: TestCaseRow[];
  /** Number of rows after filtering. */
  rowCount: number;
}

export interface WorkbookResult {
  /** Resolved absolute path of the file that was read. */
  filePath: string;
  worksheets: WorksheetResult[];
  totalTestCases: number;
}

const SUPPORTED_EXTENSIONS = new Set(['.xlsx', '.xls', '.xlsm', '.ods', '.csv']);

/**
 * Read an Excel workbook and return all worksheets as structured test-case arrays.
 *
 * @param filePath - Absolute or relative path to the workbook.
 * @throws {Error} When the file is missing, the format is unsupported, or parsing fails.
 */
export function readWorkbook(filePath: string): WorkbookResult {
  const resolved = path.resolve(filePath);

  if (!fs.existsSync(resolved)) {
    throw new Error(`Excel file not found: ${resolved}`);
  }

  const ext = path.extname(resolved).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    throw new Error(
      `Unsupported file format "${ext}". Supported: ${[...SUPPORTED_EXTENSIONS].join(', ')}`,
    );
  }

  let workbook: XLSX.WorkBook;
  try {
    // cellDates: true parses date cells as JS Date objects
    workbook = XLSX.readFile(resolved, { cellDates: true });
  } catch (err) {
    throw new Error(
      `Failed to parse "${path.basename(resolved)}": ${(err as Error).message}`,
    );
  }

  const worksheets: WorksheetResult[] = workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];

    const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',   // empty cells become '' instead of undefined
      raw: false,   // format all cells as strings (dates, numbers → strings)
    });

    if (rawRows.length === 0) {
      return { name, headers: [], rows: [], rowCount: 0 };
    }

    // Capture original headers before normalisation
    const headers = Object.keys(rawRows[0]);

    const rows: TestCaseRow[] = rawRows
      .map((raw) => buildRow(raw))
      .filter((row) => row.TC_ID !== ''); // skip blank / separator rows

    return { name, headers, rows, rowCount: rows.length };
  });

  return {
    filePath: resolved,
    worksheets,
    totalTestCases: worksheets.reduce((sum, ws) => sum + ws.rowCount, 0),
  };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function buildRow(raw: Record<string, unknown>): TestCaseRow {
  const row: TestCaseRow = {
    TC_ID: '',
    Module: '',
    Scenario: '',
    Preconditions: '',
    Test_Steps: '',
    Test_Data: '',
    Expected_Results: '',
    Priority: '',
  };

  for (const [key, value] of Object.entries(raw)) {
    row[normaliseKey(key)] = cellToString(value);
  }

  return row;
}

/** Trim and replace whitespace / hyphens / slashes with underscores so that
 *  "Test Steps", "Test-Steps", and "Test_Steps" all map to "Test_Steps". */
function normaliseKey(key: string): string {
  return key.trim().replace(/[\s\-/]+/g, '_');
}

/** Safely convert any xlsx cell value to a trimmed string. */
function cellToString(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString().split('T')[0];
  return String(value).trim();
}
