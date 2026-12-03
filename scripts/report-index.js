// scripts/report-index.js: builds playwright-report/index.html linking every <app>/<env> HTML report
// with pass/fail/flaky/skipped counts read from test-results/<app>/<env>/results.json.
// Open it via a local server (npx playwright show-report <dir> serves a single report; this index uses relative links).
const fs = require('fs');
const path = require('path');

const reportRoot = 'playwright-report';
const resultsRoot = 'test-results';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function count(suites, acc) {
  for (const s of suites || []) {
    for (const spec of s.specs || []) {
      for (const t of spec.tests || []) {
        const st = t.status; // expected | unexpected | flaky | skipped
        if (st === 'expected') acc.passed++;
        else if (st === 'unexpected') acc.failed++;
        else if (st === 'flaky') acc.flaky++;
        else acc.skipped++;
      }
    }
    count(s.suites, acc);
  }
  return acc;
}

const rows = [];
if (fs.existsSync(reportRoot)) {
  for (const app of fs.readdirSync(reportRoot, { withFileTypes: true }).filter((d) => d.isDirectory())) {
    for (const env of fs.readdirSync(path.join(reportRoot, app.name), { withFileTypes: true }).filter((d) => d.isDirectory())) {
      const html = path.join(reportRoot, app.name, env.name, 'index.html');
      if (!fs.existsSync(html)) continue;
      const jsonPath = path.join(resultsRoot, app.name, env.name, 'results.json');
      let c = null;
      let when = fs.statSync(html).mtime;
      if (fs.existsSync(jsonPath)) {
        try { c = count(JSON.parse(fs.readFileSync(jsonPath, 'utf-8')).suites, { passed: 0, failed: 0, flaky: 0, skipped: 0 }); } catch { /* unreadable results */ }
      }
      rows.push({ app: app.name, env: env.name, href: `${app.name}/${env.name}/index.html`, c, when });
    }
  }
}

const body = rows.length
  ? rows.map((r) => `<tr><td>${esc(r.app)}</td><td>${esc(r.env.toUpperCase())}</td>` +
      (r.c ? `<td class="ok">${r.c.passed}</td><td class="${r.c.failed ? 'bad' : ''}">${r.c.failed}</td><td>${r.c.flaky}</td><td>${r.c.skipped}</td>` : '<td colspan="4">n/a</td>') +
      `<td>${esc(r.when.toLocaleString())}</td><td><a href="${esc(r.href)}">Open report</a></td></tr>`).join('\n')
  : '<tr><td colspan="8">No reports yet. Run tests with APP and ENV set.</td></tr>';

fs.mkdirSync(reportRoot, { recursive: true });
fs.writeFileSync(path.join(reportRoot, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Test Reports</title>
<style>body{font:14px system-ui,sans-serif;margin:24px;color:#1f2328}table{border-collapse:collapse;width:100%;max-width:960px}
th,td{padding:8px 12px;border-bottom:1px solid #d0d7de;text-align:left}th{background:#f6f8fa}.ok{color:#1a7f37}.bad{color:#cf222e;font-weight:600}
@media(prefers-color-scheme:dark){body{background:#0d1117;color:#e6edf3}th{background:#161b22}td,th{border-color:#30363d}a{color:#58a6ff}}</style></head>
<body><h1>Test Reports</h1><table><thead><tr><th>App</th><th>Env</th><th>Passed</th><th>Failed</th><th>Flaky</th><th>Skipped</th><th>Generated</th><th></th></tr></thead>
<tbody>${body}</tbody></table></body></html>`);
console.log(`Report index written: ${path.join(reportRoot, 'index.html')} (${rows.length} report(s))`);
