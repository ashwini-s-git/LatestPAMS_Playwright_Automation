// scripts/open-extent-report.js: opens playwright-report/<ENV>/extent-report.html in the default browser.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const env = process.env.ENV ?? 'dev';
const file = path.resolve('playwright-report', env, 'extent-report.html');

if (!fs.existsSync(file)) {
  console.error(`No extent report found at: ${file}\nRun tests first: npm test`);
  process.exit(1);
}

console.log(`Opening: ${file}`);
const cmd = process.platform === 'win32' ? `start "" "${file}"` : process.platform === 'darwin' ? `open "${file}"` : `xdg-open "${file}"`;
execSync(cmd);
