// support/data-loader.ts
// Typed JSON test data. Looks for test-data/<ENV>/<file> first, then test-data/<file>.
// Keep secrets out of JSON: reference env var names instead (e.g. "passwordEnv": "TEST_QA_PASSWORD").
import fs from 'fs';
import path from 'path';
import { ENV_NAME } from './env';

const dataRoot = path.resolve(__dirname, '..', 'test-data');

export function loadData<T>(file: string): T {
  const candidates = [path.join(dataRoot, ENV_NAME, file), path.join(dataRoot, file)];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error(`Test data not found: ${file} (looked in ${candidates.join(', ')})`);
  return JSON.parse(fs.readFileSync(found, 'utf-8')) as T;
}
