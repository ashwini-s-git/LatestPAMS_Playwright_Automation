// scripts/show-report.js: opens the HTML report for ENV (defaults to qa).
// Usage: $env:ENV="uat"; npm run report
const path = require('path');
const fs = require('fs');
const { spawnSync } = require('child_process');

const env = (process.env.ENV || 'qa').toLowerCase();
const dir = path.join('playwright-report', env);

if (!fs.existsSync(path.join(dir, 'index.html'))) {
  console.error(`No HTML report at ${dir}. Run the tests first: ENV=${env} npm test`);
  process.exit(1);
}
const r = spawnSync('npx', ['playwright', 'show-report', dir], { stdio: 'inherit', shell: true });
process.exit(r.status ?? 0);
