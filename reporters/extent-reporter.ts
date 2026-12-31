// reporters/extent-reporter.ts
// Self-contained HTML reporter modelled after Java ExtentReports v5.
// Uses the Playwright Reporter API — no external runtime dependencies.
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
  TestResult,
  TestStep,
} from '@playwright/test/reporter';
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';

// ─── Data shapes ──────────────────────────────────────────────────────────────

interface StepRecord {
  title: string;
  category: string;
  status: 'passed' | 'failed';
  duration: number;
  errorMessage: string;
  children: StepRecord[];
}

interface TestRecord {
  id: string;
  title: string;
  suitePath: string[];
  status: string;
  duration: number;
  startTime: string;
  retry: number;
  tags: string[];
  errorMessage: string;
  skipReason: string;
  steps: StepRecord[];
  screenshots: string[];
  location: string;
}

interface Summary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  flaky: number;
  startTime: string;
  duration: number;
  env: string;
  baseUrl: string;
  project: string;
  suiteStatus: string;
}

// ─── Options ──────────────────────────────────────────────────────────────────

interface ExtentReporterOptions {
  outputFile?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] ?? c),
  );
}

function fmtDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(2)}s`;
  const m = Math.floor(ms / 60_000);
  const s = String(Math.floor((ms % 60_000) / 1000)).padStart(2, '0');
  return `${m}m ${s}s`;
}

function cleanErrorMessage(error: {
  message?: string;
  stack?: string;
  value?: string;
} | undefined): string {
  if (!error) return '';

  const source = error.message ?? error.stack ?? error.value ?? '';
  const cleaned = source
    .replace(/\x1B\[[0-?]*[ -/]*[@-~]/g, '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line, index, lines) => {
      if (/^\s*at\s/.test(line)) return false;
      if (/^\s*at [^(]+ \([^)]*\)$/.test(line)) return false;
      if (/^\s*>{1,}\s/.test(line)) return false;
      if (/^\s*\d+\s+\|/.test(line)) return false;
      if (/^\s*\|\s*\^/.test(line)) return false;
      if (index > 0 && line === lines[index - 1]) return false;
      return true;
    })
    .join('\n')
    .trim();

  return cleaned.length > 4000 ? `${cleaned.slice(0, 3997)}...` : cleaned;
}

function getSkipReason(test: TestCase, result: TestResult): string {
  const annotations = [...test.annotations, ...result.annotations];
  const skipAnnotation = annotations.find(
    (annotation) =>
      (annotation.type === 'skip' || annotation.type === 'fixme') &&
      Boolean(annotation.description?.trim()),
  );

  if (skipAnnotation?.description?.trim()) {
    return skipAnnotation.description.trim();
  }

  const errorReason = cleanErrorMessage(result.error);
  return errorReason || 'No skip reason was provided.';
}

function findFailedStepError(steps: StepRecord[]): string {
  for (const step of steps) {
    if (step.status === 'failed' && step.errorMessage) return step.errorMessage;
    const childError = findFailedStepError(step.children);
    if (childError) return childError;
  }
  return '';
}

function collectSteps(steps: TestStep[]): StepRecord[] {
  return steps.map((step) => ({
    title: step.title,
    category: step.category,
    status: step.error ? ('failed' as const) : ('passed' as const),
    duration: step.duration,
    errorMessage: cleanErrorMessage(step.error),
    children: collectSteps(step.steps),
  }));
}

function readAttachmentAsBase64(att: {
  name: string;
  contentType: string;
  path?: string;
  body?: Buffer;
}): string | null {
  if (!att.contentType.startsWith('image/')) return null;
  try {
    const buf = att.body ?? (att.path ? fs.readFileSync(att.path) : null);
    if (!buf) return null;
    return `data:${att.contentType};base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

// ─── Reporter ─────────────────────────────────────────────────────────────────

export default class ExtentReporter implements Reporter {
  private readonly outputFile: string;
  private records: TestRecord[] = [];
  private suiteStart = Date.now();
  private config!: FullConfig;

  constructor(options: ExtentReporterOptions = {}) {
    this.outputFile = options.outputFile ?? 'playwright-report/extent-report.html';
  }

  onBegin(config: FullConfig, _suite: Suite): void {
    this.config = config;
    this.suiteStart = Date.now();
  }

  onTestEnd(test: TestCase, result: TestResult): void {
    const screenshots: string[] = [];
    for (const att of result.attachments) {
      const uri = readAttachmentAsBase64(att);
      if (uri) screenshots.push(uri);
    }

    const steps = collectSteps(result.steps);
    const resultError = result.errors
      .map((error) => cleanErrorMessage(error))
      .find((message) => Boolean(message))
      ?? cleanErrorMessage(result.error);
    const failureReason = resultError || findFailedStepError(steps);

    const record: TestRecord = {
      id: test.id,
      title: test.title,
      suitePath: test.titlePath().slice(2, -1).map((p, i) => (i === 0 ? path.basename(p) : p)),
      status: result.status,
      duration: result.duration,
      startTime: result.startTime.toISOString(),
      retry: result.retry,
      tags: test.tags,
      errorMessage: result.status === 'skipped' ? '' : failureReason,
      skipReason: result.status === 'skipped' ? getSkipReason(test, result) : '',
      steps,
      screenshots,
      location: test.location ? `${path.basename(test.location.file)}:${test.location.line}` : '',
    };

    const idx = this.records.findIndex((r) => r.id === test.id);
    if (idx >= 0) {
      this.records[idx] = record; // last retry wins
    } else {
      this.records.push(record);
    }
  }

  async onEnd(result: FullResult): Promise<void> {
    const totalDuration = Date.now() - this.suiteStart;
    const env = (this.config.metadata?.['env'] as string | undefined) ?? process.env['ENV'] ?? 'unknown';
    const baseUrl = (this.config.metadata?.['baseURL'] as string | undefined) ?? process.env['BASE_URL'] ?? '';
    const project = this.config.projects[0]?.name ?? 'chromium';

    const passed = this.records.filter((r) => r.status === 'passed' && r.retry === 0).length;
    const failed = this.records.filter(
      (r) => r.status === 'failed' || r.status === 'timedout' || r.status === 'interrupted',
    ).length;
    const skipped = this.records.filter((r) => r.status === 'skipped').length;
    const flaky = this.records.filter((r) => r.retry > 0 && r.status === 'passed').length;

    const summary: Summary = {
      total: this.records.length,
      passed,
      failed,
      skipped,
      flaky,
      startTime: new Date(this.suiteStart).toLocaleString(),
      duration: totalDuration,
      env,
      baseUrl,
      project,
      suiteStatus: result.status,
    };

    fs.mkdirSync(path.dirname(this.outputFile), { recursive: true });
    fs.writeFileSync(this.outputFile, this.generateHtml(summary), 'utf-8');
    console.log(`\n  Extent Report → ${path.resolve(this.outputFile)}\n`);

    if (!process.env.CI) {
      execFileSync(process.execPath, [path.resolve('scripts/open-extent-report.js')], { stdio: 'inherit' });
    }
  }

  printsToStdio(): boolean {
    return false;
  }

  // ─── HTML ─────────────────────────────────────────────────────────────────

  private generateHtml(summary: Summary): string {
    const testsJson = JSON.stringify(this.records);
    const summaryJson = JSON.stringify(summary);
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>PAMS Test Report — ${esc(summary.env.toUpperCase())}</title>
${this.renderCss()}
</head>
<body>
<div class="wrapper">
${this.renderSidebar(summary)}
<main class="content">
${this.renderDashboard(summary)}
${this.renderTestsSection()}
</main>
</div>
${this.renderLightbox()}
${this.renderScript(testsJson, summaryJson)}
</body>
</html>`;
  }

  // ─── CSS ──────────────────────────────────────────────────────────────────

  private renderCss(): string {
    return `<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --sb:#1a2535;--sb-text:#8fa3b8;--sb-active:#fff;
  --accent:#13c3a3;
  --pass:#27ae60;--pass-bg:#eafaf1;
  --fail:#e74c3c;--fail-bg:#fdf0ef;
  --skip:#f39c12;--skip-bg:#fef9ec;
  --flaky:#e67e22;--flaky-bg:#fef4ea;
  --info:#2980b9;--info-bg:#eaf4fb;
  --bg:#f0f2f5;--surface:#fff;
  --text:#2c3e50;--muted:#7f8c8d;
  --border:#e0e6ed;--radius:8px;
  --shadow:0 2px 10px rgba(0,0,0,.07);
}
body{font:14px/1.5 'Segoe UI',system-ui,sans-serif;background:var(--bg);color:var(--text);display:flex;min-height:100vh}
.wrapper{display:flex;width:100%;min-height:100vh}

/* ── Sidebar ──────────────────────────────────────────────────────── */
.sidebar{width:230px;min-height:100vh;background:var(--sb);display:flex;flex-direction:column;position:sticky;top:0;height:100vh;overflow-y:auto;flex-shrink:0}
.sb-logo{padding:22px 18px 16px;border-bottom:1px solid rgba(255,255,255,.07)}
.sb-logo h1{font-size:17px;font-weight:700;color:#fff;letter-spacing:.4px;display:flex;align-items:center;gap:8px}
.sb-logo h1 span{font-size:20px}
.sb-logo p{font-size:11px;color:var(--sb-text);margin-top:3px}
.sb-nav{padding:14px 0;flex:1}
.sb-nav a{display:flex;align-items:center;gap:10px;padding:9px 18px;color:var(--sb-text);text-decoration:none;font-size:12.5px;font-weight:500;transition:all .15s;border-left:3px solid transparent;cursor:pointer}
.sb-nav a:hover,.sb-nav a.active{color:var(--accent);background:rgba(19,195,163,.07);border-left-color:var(--accent)}
.sb-nav .ic{font-size:15px;width:18px;text-align:center}
.sb-stats{padding:14px 18px;border-top:1px solid rgba(255,255,255,.07)}
.sb-stats h4{font-size:10px;color:var(--sb-text);text-transform:uppercase;letter-spacing:.8px;margin-bottom:10px}
.mini{display:flex;justify-content:space-between;align-items:center;padding:3px 0}
.mini span:first-child{font-size:11.5px;color:var(--sb-text)}
.chip{font-size:10.5px;font-weight:700;padding:2px 8px;border-radius:10px}
.chip-t{background:#263347;color:#8fa3b8}
.chip-p{background:#1e4d35;color:#2ecc71}
.chip-f{background:#4d2020;color:#e74c3c}
.chip-s{background:#4d3a10;color:#f39c12}
.chip-k{background:#4d3010;color:#e67e22}
.pass-rate{margin-top:10px;padding-top:10px;border-top:1px solid rgba(255,255,255,.07);display:flex;justify-content:space-between;align-items:center;font-size:12px;color:var(--sb-text)}
.pass-rate strong{color:var(--accent);font-size:14px}

/* ── Content ──────────────────────────────────────────────────────── */
.content{flex:1;padding:26px 28px;overflow-x:hidden;min-width:0}
.section{display:none}.section.active{display:block}
.sec-hdr{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:18px}
.sec-title{font-size:18px;font-weight:700}
.sec-sub{font-size:12px;color:var(--muted);margin-top:3px}

/* ── Banner ───────────────────────────────────────────────────────── */
.banner{padding:11px 16px;border-radius:var(--radius);margin-bottom:18px;font-size:13px;font-weight:600;display:flex;align-items:center;gap:8px}
.banner.passed{background:var(--pass-bg);color:var(--pass);border:1px solid #c3f0d6}
.banner.failed{background:var(--fail-bg);color:var(--fail);border:1px solid #f5c6c3}
.banner.interrupted{background:var(--skip-bg);color:var(--skip);border:1px solid #fce5b0}

/* ── Stat cards ───────────────────────────────────────────────────── */
.stat-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:14px;margin-bottom:20px}
@media(max-width:1100px){.stat-grid{grid-template-columns:repeat(3,1fr)}}
@media(max-width:700px){.stat-grid{grid-template-columns:repeat(2,1fr)}}
.card{background:var(--surface);border-radius:var(--radius);padding:18px 20px 14px;box-shadow:var(--shadow);border-top:4px solid var(--border);position:relative;overflow:hidden}
.card::after{content:'';position:absolute;right:-8px;bottom:-8px;width:52px;height:52px;border-radius:50%;opacity:.08}
.card.c-t{border-top-color:var(--info)}.card.c-t::after{background:var(--info)}
.card.c-p{border-top-color:var(--pass)}.card.c-p::after{background:var(--pass)}
.card.c-f{border-top-color:var(--fail)}.card.c-f::after{background:var(--fail)}
.card.c-s{border-top-color:var(--skip)}.card.c-s::after{background:var(--skip)}
.card.c-k{border-top-color:var(--flaky)}.card.c-k::after{background:var(--flaky)}
.card-lbl{font-size:11px;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;margin-bottom:7px}
.card-val{font-size:34px;font-weight:800;line-height:1}
.card.c-t .card-val{color:var(--info)}
.card.c-p .card-val{color:var(--pass)}
.card.c-f .card-val{color:var(--fail)}
.card.c-s .card-val{color:var(--skip)}
.card.c-k .card-val{color:var(--flaky)}
.card-pct{font-size:11px;color:var(--muted);margin-top:4px}

/* ── Dash row ─────────────────────────────────────────────────────── */
.dash-row{display:grid;grid-template-columns:270px 1fr;gap:16px}
@media(max-width:900px){.dash-row{grid-template-columns:1fr}}
.chart-box,.env-box{background:var(--surface);border-radius:var(--radius);padding:22px;box-shadow:var(--shadow)}
.chart-box{display:flex;flex-direction:column;align-items:center;gap:14px}
.box-title{font-size:13px;font-weight:600;margin-bottom:4px;color:var(--text)}
.donut-wrap{position:relative;width:170px;height:170px}
.donut-wrap svg{transform:rotate(-90deg)}
.donut-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none}
.donut-pct{font-size:26px;font-weight:800;color:var(--pass)}
.donut-lbl{font-size:10px;color:var(--muted)}
.legend{display:flex;flex-direction:column;gap:7px;width:100%}
.leg-row{display:flex;align-items:center;gap:7px;font-size:12px}
.leg-dot{width:9px;height:9px;border-radius:50%;flex-shrink:0}
.leg-name{color:var(--muted);flex:1}
.leg-val{font-weight:700;font-size:12px}
.env-box table{width:100%;border-collapse:collapse}
.env-box tr{border-bottom:1px solid var(--border)}
.env-box tr:last-child{border-bottom:none}
.env-box td{padding:9px 4px;font-size:12.5px}
.env-box td:first-child{color:var(--muted);width:130px;font-weight:500}
.env-box td:last-child{color:var(--text);font-weight:600;word-break:break-all}

/* ── Filter bar ───────────────────────────────────────────────────── */
.filter-bar{display:flex;gap:7px;flex-wrap:wrap;align-items:center;margin-bottom:14px}
.fb{padding:5px 13px;border-radius:20px;border:1px solid var(--border);background:var(--surface);cursor:pointer;font-size:11.5px;font-weight:600;color:var(--muted);transition:all .15s}
.fb:hover{border-color:var(--accent);color:var(--accent)}
.fb.active{background:var(--accent);color:#fff;border-color:var(--accent)}
.fb.fp.active{background:var(--pass);border-color:var(--pass)}
.fb.ff.active{background:var(--fail);border-color:var(--fail)}
.fb.fs.active{background:var(--skip);border-color:var(--skip)}
.fb.fk.active{background:var(--flaky);border-color:var(--flaky)}
.search{margin-left:auto;padding:5px 13px;border-radius:20px;border:1px solid var(--border);font-size:12px;min-width:200px;outline:none;transition:border .15s}
.search:focus{border-color:var(--accent)}

/* ── Test table ───────────────────────────────────────────────────── */
.tbl{background:var(--surface);border-radius:var(--radius);box-shadow:var(--shadow);overflow:hidden}
.tbl-head{display:grid;grid-template-columns:28px 1fr 160px 90px 36px;padding:9px 14px;background:#f7f9fc;border-bottom:2px solid var(--border);font-size:10.5px;font-weight:700;color:var(--muted);text-transform:uppercase;letter-spacing:.5px;gap:8px}
.t-row{border-bottom:1px solid var(--border)}
.t-row:last-child{border-bottom:none}
.t-hdr{display:grid;grid-template-columns:28px 1fr 160px 90px 36px;padding:11px 14px;cursor:pointer;align-items:center;gap:8px;transition:background .1s}
.t-hdr:hover{background:#f8fafc}
.si{width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0}
.si.pass{background:var(--pass-bg);color:var(--pass)}
.si.fail{background:var(--fail-bg);color:var(--fail)}
.si.skip{background:var(--skip-bg);color:var(--skip)}
.si.flaky{background:var(--flaky-bg);color:var(--flaky)}
.t-name{font-size:12.5px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.t-name small{display:block;font-size:10.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.t-suite{font-size:11px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.tag{font-size:9.5px;padding:1px 6px;border-radius:9px;background:#eef2f7;color:var(--muted);font-weight:600;display:inline-block;margin-right:3px}
.tag.smoke{background:#eaf4fb;color:#2980b9}
.tag.regression{background:#f4eafb;color:#8e44ad}
.t-dur{font-size:11.5px;color:var(--muted);text-align:right}
.t-arr{font-size:11px;color:var(--muted);text-align:center;transition:transform .2s;user-select:none}
.t-arr.open{transform:rotate(180deg)}

/* ── Detail panel ─────────────────────────────────────────────────── */
.t-detail{display:none;border-top:1px solid var(--border);background:#fafbfc;padding:14px 18px}
.t-detail.open{display:block}
.r-info{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:12px;font-size:11.5px;color:var(--muted)}
.r-info strong{color:var(--text)}
.d-tabs{display:flex;border-bottom:1px solid var(--border);margin-bottom:12px}
.d-tab{padding:5px 14px;font-size:11.5px;font-weight:600;color:var(--muted);cursor:pointer;border-bottom:2px solid transparent;transition:all .15s}
.d-tab.active{color:var(--accent);border-bottom-color:var(--accent)}
.d-panel{display:none}.d-panel.active{display:block}

/* ── Steps ────────────────────────────────────────────────────────── */
.steps{list-style:none;font-size:12px}
.s-row{display:flex;align-items:flex-start;gap:7px;padding:3px 5px;border-radius:4px}
.s-row:hover{background:rgba(0,0,0,.025)}
.s-ic{flex-shrink:0;width:14px;text-align:center;font-size:10px;margin-top:1px}
.s-title{flex:1;color:var(--text)}
.s-cat{font-size:8.5px;padding:1px 4px;border-radius:3px;background:#eef2f7;color:var(--muted);font-weight:600;margin-left:4px}
.s-dur{font-size:10px;color:var(--muted);white-space:nowrap;margin-left:4px}
.s-err{margin:3px 0 3px 21px;padding:4px 8px;background:var(--fail-bg);color:var(--fail);border-radius:4px;font-size:11px;white-space:pre-wrap;word-break:break-all}
.s-children{margin-left:14px;border-left:1px dashed var(--border);padding-left:7px}

/* ── Error / Screenshots ──────────────────────────────────────────── */
.err-box{background:var(--fail-bg);border:1px solid #f5c6c3;border-radius:6px;padding:12px 14px;font-size:11.5px;color:var(--fail);white-space:pre-wrap;word-break:break-all;font-family:monospace}
.shots{display:flex;flex-wrap:wrap;gap:10px}
.shots img{max-width:260px;max-height:180px;border-radius:6px;border:1px solid var(--border);cursor:pointer;transition:transform .15s;object-fit:contain;background:#000}
.shots img:hover{transform:scale(1.03)}

/* ── Lightbox ─────────────────────────────────────────────────────── */
#lb{display:none;position:fixed;inset:0;background:rgba(0,0,0,.87);z-index:9999;align-items:center;justify-content:center}
#lb.open{display:flex}
#lb img{max-width:92vw;max-height:92vh;border-radius:8px}
#lb-x{position:absolute;top:18px;right:24px;color:#fff;font-size:28px;cursor:pointer;line-height:1;user-select:none}

/* ── Skip reason box ──────────────────────────────────────────────── */
.skip-reason-box{background:var(--skip-bg);border:1px solid #fce5b0;border-radius:5px;padding:9px 13px;font-size:12px;color:#7a5100;display:flex;align-items:flex-start;gap:7px;margin-bottom:10px}
.skip-reason-box .sr-ic{font-size:14px;flex-shrink:0;margin-top:1px}
.skip-reason-box .sr-text{flex:1;word-break:break-word}
.skip-reason-box .sr-label{font-weight:700;color:var(--skip);margin-right:5px}
.failure-reason-box{background:var(--fail-bg);border:1px solid #f5c6c3;border-radius:5px;padding:9px 13px;font-size:12px;color:var(--fail);display:flex;align-items:flex-start;gap:7px;margin-bottom:10px;white-space:pre-wrap;word-break:break-word}
.failure-reason-box .fr-ic{font-size:14px;flex-shrink:0;margin-top:1px}
.failure-reason-box .fr-text{flex:1}
.failure-reason-box .fr-label{font-weight:700;margin-right:5px}

/* ── Empty / misc ─────────────────────────────────────────────────── */
.empty{text-align:center;padding:50px 20px;color:var(--muted);font-size:13px}
.retry-badge{font-size:9.5px;padding:1px 5px;background:var(--flaky-bg);color:var(--flaky);border-radius:3px;margin-left:5px;vertical-align:middle}
</style>`;
  }

  // ─── Sidebar ──────────────────────────────────────────────────────────────

  private renderSidebar(s: Summary): string {
    const pr = s.total > 0 ? Math.round((s.passed / s.total) * 100) : 0;
    return `<nav class="sidebar">
  <div class="sb-logo">
    <h1><span>&#9654;</span>PAMS</h1>
    <p>Test Execution Report</p>
  </div>
  <div class="sb-nav">
    <a id="nav-db" class="active" onclick="show('dashboard',this)">
      <span class="ic">&#9676;</span>Dashboard
    </a>
    <a id="nav-ts" onclick="show('tests',this)">
      <span class="ic">&#9998;</span>Tests (${s.total})
    </a>
  </div>
  <div class="sb-stats">
    <h4>Summary</h4>
    <div class="mini"><span>Total</span><span class="chip chip-t">${s.total}</span></div>
    <div class="mini"><span>Passed</span><span class="chip chip-p">${s.passed}</span></div>
    <div class="mini"><span>Failed</span><span class="chip chip-f">${s.failed}</span></div>
    <div class="mini"><span>Skipped</span><span class="chip chip-s">${s.skipped}</span></div>
    <div class="mini"><span>Flaky</span><span class="chip chip-k">${s.flaky}</span></div>
    <div class="pass-rate"><span>Pass Rate</span><strong>${pr}%</strong></div>
  </div>
</nav>`;
  }

  // ─── Donut chart ──────────────────────────────────────────────────────────

  private renderDonut(s: Summary): string {
    const r = 76;
    const cx = 85;
    const cy = 85;
    const C = 2 * Math.PI * r;
    const total = s.total || 1;
    const segs = [
      { n: s.passed, c: '#27ae60' },
      { n: s.failed, c: '#e74c3c' },
      { n: s.skipped, c: '#f39c12' },
      { n: s.flaky, c: '#e67e22' },
    ].filter((seg) => seg.n > 0);

    let offset = 0;
    let circles = '';
    for (const seg of segs) {
      const dash = (seg.n / total) * C;
      const gap = C - dash;
      circles += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.c}" stroke-width="18" stroke-dasharray="${dash.toFixed(2)} ${gap.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}"/>`;
      offset += dash;
    }
    if (!circles) {
      circles = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--border)" stroke-width="18"/>`;
    }

    const pr = s.total > 0 ? Math.round((s.passed / s.total) * 100) : 0;
    return `<div class="donut-wrap">
  <svg viewBox="0 0 170 170" width="170" height="170">${circles}</svg>
  <div class="donut-center">
    <span class="donut-pct">${pr}%</span>
    <span class="donut-lbl">Pass Rate</span>
  </div>
</div>`;
  }

  // ─── Dashboard section ────────────────────────────────────────────────────

  private renderDashboard(s: Summary): string {
    const pr = s.total > 0 ? Math.round((s.passed / s.total) * 100) : 0;
    const fr = s.total > 0 ? Math.round((s.failed / s.total) * 100) : 0;
    const sr = s.total > 0 ? Math.round((s.skipped / s.total) * 100) : 0;
    const bannerCls = s.suiteStatus === 'passed' ? 'passed' : s.suiteStatus === 'failed' ? 'failed' : 'interrupted';
    const bannerIcon = s.suiteStatus === 'passed' ? '&#10003;' : '&#10007;';
    const bannerMsg = s.suiteStatus === 'passed'
      ? `All tests completed — ${s.passed} passed`
      : `${s.failed} test(s) failed — ${s.passed} passed, ${s.skipped} skipped`;

    const legendRows = [
      { label: 'Passed', n: s.passed, c: '#27ae60', pct: pr },
      { label: 'Failed', n: s.failed, c: '#e74c3c', pct: fr },
      { label: 'Skipped', n: s.skipped, c: '#f39c12', pct: sr },
      s.flaky > 0 ? { label: 'Flaky', n: s.flaky, c: '#e67e22', pct: Math.round((s.flaky / s.total) * 100) } : null,
    ].filter((x): x is { label: string; n: number; c: string; pct: number } => x !== null);

    return `<section id="dashboard" class="section active">
  <div class="sec-hdr">
    <div>
      <div class="sec-title">Dashboard</div>
      <div class="sec-sub">${esc(s.startTime)} &bull; ${esc(fmtDuration(s.duration))}</div>
    </div>
  </div>
  <div class="banner ${bannerCls}">${bannerIcon}&nbsp;${esc(bannerMsg)}</div>
  <div class="stat-grid">
    <div class="card c-t">
      <div class="card-lbl">Total Tests</div>
      <div class="card-val">${s.total}</div>
      <div class="card-pct">${esc(s.env.toUpperCase())} environment</div>
    </div>
    <div class="card c-p">
      <div class="card-lbl">Passed</div>
      <div class="card-val">${s.passed}</div>
      <div class="card-pct">${pr}% pass rate</div>
    </div>
    <div class="card c-f">
      <div class="card-lbl">Failed</div>
      <div class="card-val">${s.failed}</div>
      <div class="card-pct">${fr}% failure rate</div>
    </div>
    <div class="card c-s">
      <div class="card-lbl">Skipped</div>
      <div class="card-val">${s.skipped}</div>
      <div class="card-pct">${sr}% skipped</div>
    </div>
    <div class="card c-k">
      <div class="card-lbl">Flaky</div>
      <div class="card-val">${s.flaky}</div>
      <div class="card-pct">passed on retry</div>
    </div>
  </div>
  <div class="dash-row">
    <div class="chart-box">
      <div class="box-title">Pass / Fail Ratio</div>
      ${this.renderDonut(s)}
      <div class="legend">
        ${legendRows.map((l) => `<div class="leg-row"><span class="leg-dot" style="background:${l.c}"></span><span class="leg-name">${esc(l.label)}</span><span class="leg-val" style="color:${l.c}">${l.n} (${l.pct}%)</span></div>`).join('')}
      </div>
    </div>
    <div class="env-box">
      <div class="box-title">Execution Details</div>
      <table>
        <tr><td>Environment</td><td>${esc(s.env.toUpperCase())}</td></tr>
        <tr><td>Base URL</td><td>${esc(s.baseUrl || '—')}</td></tr>
        <tr><td>Browser</td><td>${esc(s.project)}</td></tr>
        <tr><td>Start Time</td><td>${esc(s.startTime)}</td></tr>
        <tr><td>Duration</td><td>${esc(fmtDuration(s.duration))}</td></tr>
        <tr><td>Suite Status</td><td style="color:${s.suiteStatus === 'passed' ? 'var(--pass)' : 'var(--fail)'};font-weight:700">${esc(s.suiteStatus.toUpperCase())}</td></tr>
        <tr><td>Pass Rate</td><td style="color:var(--accent);font-weight:700">${pr}%</td></tr>
      </table>
    </div>
  </div>
</section>`;
  }

  // ─── Tests section (shell) — rows built by JS ──────────────────────────────

  private renderTestsSection(): string {
    return `<section id="tests" class="section">
  <div class="sec-hdr">
    <div>
      <div class="sec-title">Tests</div>
      <div class="sec-sub" id="tc">Loading…</div>
    </div>
  </div>
  <div class="filter-bar">
    <button class="fb active" onclick="filter('all',this)">All</button>
    <button class="fb fp" onclick="filter('pass',this)">&#10003; Passed</button>
    <button class="fb ff" onclick="filter('fail',this)">&#10007; Failed</button>
    <button class="fb fs" onclick="filter('skip',this)">&#8231; Skipped</button>
    <button class="fb fk" onclick="filter('flaky',this)">&#9888; Flaky</button>
    <input class="search" type="search" placeholder="Search tests or suite…" oninput="search(this.value)">
  </div>
  <div class="tbl">
    <div class="tbl-head">
      <div></div><div>Test</div><div>Suite / Tags</div><div>Duration</div><div></div>
    </div>
    <div id="rows"></div>
  </div>
</section>`;
  }

  // ─── Lightbox ─────────────────────────────────────────────────────────────

  private renderLightbox(): string {
    return `<div id="lb" onclick="closeLb()">
  <span id="lb-x" onclick="closeLb()">&times;</span>
  <img id="lb-img" src="" alt="screenshot">
</div>`;
  }

  // ─── Script ───────────────────────────────────────────────────────────────

  private renderScript(testsJson: string, summaryJson: string): string {
    return `<script>
const T=${testsJson};
const S=${summaryJson};
let AF='all',Q='';

function show(id,el){
  document.querySelectorAll('.section').forEach(s=>s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  document.querySelectorAll('.sb-nav a').forEach(a=>a.classList.remove('active'));
  el.classList.add('active');
}

function sc(t){
  if(t.retry>0&&t.status==='passed')return'flaky';
  if(t.status==='passed')return'pass';
  if(t.status==='skipped')return'skip';
  return'fail';
}
function si(c){return{pass:'&#10003;',fail:'&#10007;',skip:'&#8231;',flaky:'&#9888;'}[c]||'?'}

function e(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]||c))}
function d(ms){if(ms<1000)return ms+'ms';if(ms<60000)return(ms/1000).toFixed(2)+'s';return Math.floor(ms/60000)+'m '+String(Math.floor((ms%60000)/1000)).padStart(2,'0')+'s'}

function steps(list,depth){
  if(!list||!list.length)return'';
  return'<ul class="steps">'+list.map(s=>{
    const ic=s.status==='failed'?'<span style="color:var(--fail)">&#10007;</span>':'<span style="color:var(--pass)">&#10003;</span>';
    const cat=s.category!=='test.step'?'<span class="s-cat">'+e(s.category)+'</span>':'';
    return'<li><div class="s-row">'+
      '<span class="s-ic">'+ic+'</span>'+
      '<span class="s-title">'+e(s.title)+cat+'</span>'+
      '<span class="s-dur">'+d(s.duration)+'</span>'+
      '</div>'+
      (s.errorMessage?'<div class="s-err">'+e(s.errorMessage)+'</div>':'')+
      (s.children&&s.children.length?'<div class="s-children">'+steps(s.children,depth+1)+'</div>':'')+
      '</li>';
  }).join('')+'</ul>';
}

function row(t,i){
  const c=sc(t);
  const suite=t.suitePath.join(' › ');
  const tags=t.tags.map(tg=>'<span class="tag '+(tg.includes('smoke')?'smoke':tg.includes('regression')?'regression':'')+'">'+(tg.startsWith('@')?tg.slice(1):tg)+'</span>').join('');
  const shots=t.screenshots.length
    ?'<div class="shots">'+t.screenshots.map((s,j)=>'<img src="'+s+'" alt="screenshot '+(j+1)+'" loading="lazy" onclick="openLb(this.src);event.stopPropagation()">').join('')+'</div>'
    :'<p style="color:var(--muted);font-size:12px">No screenshots</p>';
  const stepsHtml=t.steps.length?steps(t.steps,0):'<p style="color:var(--muted);font-size:12px">No steps recorded</p>';
  const retry=t.retry>0?'<span class="retry-badge">Retry '+t.retry+'</span>':'';

  return'<div class="t-row" data-sc="'+c+'" data-title="'+e(t.title.toLowerCase())+'" data-suite="'+e(suite.toLowerCase())+'">'+
    '<div class="t-hdr" onclick="tog('+i+')">'+
      '<div class="si '+c+'">'+si(c)+'</div>'+
      '<div class="t-name">'+e(t.title)+retry+(t.location?'<small>'+e(t.location)+'</small>':'')+'</div>'+
      '<div class="t-suite" title="'+e(suite)+'">'+(tags||'<span style="font-size:11px">'+e(suite)+'</span>')+'</div>'+
      '<div class="t-dur">'+d(t.duration)+'</div>'+
      '<div class="t-arr" id="arr-'+i+'">&#9660;</div>'+
    '</div>'+
    '<div class="t-detail" id="det-'+i+'">'+
      '<div class="r-info">'+
        '<span>Start: <strong>'+new Date(t.startTime).toLocaleTimeString()+'</strong></span>'+
        '<span>Duration: <strong>'+d(t.duration)+'</strong></span>'+
        '<span>Status: <strong style="color:var(--'+c+')">'+(t.status).toUpperCase()+'</strong></span>'+
        (t.retry?'<span>Retry: <strong>'+t.retry+'</strong></span>':'')+
      '</div>'+
      (t.status==='skipped'&&t.skipReason?'<div class="skip-reason-box"><span class="sr-ic">&#8231;</span><span class="sr-text"><span class="sr-label">Skip Reason:</span>'+e(t.skipReason)+'</span></div>':'')+
      (t.status!=='passed'&&t.status!=='skipped'?'<div class="failure-reason-box"><span class="fr-ic">&#10007;</span><span class="fr-text"><span class="fr-label">Failure Reason:</span>'+e(t.errorMessage||'No exact failure reason was captured.')+'</span></div>':'')+
      '<div class="d-tabs">'+
        '<span class="d-tab active" data-panel="steps" onclick="tab(this,'+i+')">Steps</span>'+
        '<span class="d-tab" data-panel="err" onclick="tab(this,'+i+')">'+(t.status==='skipped'&&t.skipReason?'Skip Reason':(t.status==='passed'?'Error':'Failure Reason'))+'</span>'+
        '<span class="d-tab" data-panel="shots" onclick="tab(this,'+i+')">Screenshots ('+t.screenshots.length+')</span>'+
      '</div>'+
      '<div class="d-panel active" id="p-steps-'+i+'">'+stepsHtml+'</div>'+
      '<div class="d-panel" id="p-err-'+i+'">'+(t.status==='skipped'&&t.skipReason?'<div class="skip-reason-box"><span class="sr-ic">&#8231;</span><span class="sr-text"><span class="sr-label">Skip Reason:</span>'+e(t.skipReason)+'</span></div>':(t.errorMessage?'<div class="err-box">'+e(t.errorMessage)+'</div>':'<p style="color:var(--muted);font-size:12px">No errors</p>'))+'</div>'+
      '<div class="d-panel" id="p-shots-'+i+'">'+shots+'</div>'+
    '</div>'+
  '</div>';
}

function tog(i){
  const d=document.getElementById('det-'+i);
  const a=document.getElementById('arr-'+i);
  d.classList.toggle('open');
  a.classList.toggle('open');
}

function tab(el,i){
  const panel=el.dataset.panel;
  const det=el.closest('.t-detail');
  det.querySelectorAll('.d-tab').forEach(t=>t.classList.remove('active'));
  det.querySelectorAll('.d-panel').forEach(p=>p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('p-'+panel+'-'+i).classList.add('active');
}

function filter(f,btn){
  AF=f;
  document.querySelectorAll('.fb').forEach(b=>b.classList.remove('active'));
  btn.classList.add('active');
  apply();
}

function search(v){Q=v.toLowerCase();apply()}

function apply(){
  let vis=0;
  document.querySelectorAll('.t-row').forEach(r=>{
    const f=AF==='all'||r.dataset.sc===AF;
    const q=!Q||r.dataset.title.includes(Q)||r.dataset.suite.includes(Q);
    r.style.display=f&&q?'':'none';
    if(f&&q)vis++;
  });
  document.getElementById('tc').textContent=vis+' of '+T.length+' tests';
}

function openLb(src){document.getElementById('lb-img').src=src;document.getElementById('lb').classList.add('open')}
function closeLb(){document.getElementById('lb').classList.remove('open');document.getElementById('lb-img').src=''}

(function init(){
  const c=document.getElementById('rows');
  if(!T.length){c.innerHTML='<div class="empty">No tests recorded</div>';document.getElementById('tc').textContent='0 tests';return}
  const sorted=[...T].sort((a,b)=>{
    const sf=(a.suitePath[0]||'').localeCompare(b.suitePath[0]||'');
    if(sf!==0)return sf;
    const al=parseInt((a.location||'').split(':')[1]||'0');
    const bl=parseInt((b.location||'').split(':')[1]||'0');
    return al-bl;
  });
  c.innerHTML=sorted.map((t,i)=>row(t,i)).join('');
  document.getElementById('tc').textContent=T.length+' tests';
})();
</script>`;
  }
}
