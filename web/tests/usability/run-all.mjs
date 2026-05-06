/**
 * Usability test orchestrator.
 *
 * Run all 15 workflows in sequence:
 *   node tests/usability/run-all.mjs
 *
 * Run a subset using --only flag:
 *   node tests/usability/run-all.mjs --only 2,4,14
 */

import { launchBrowser } from './helpers/navigation.mjs';
import { resetCounters } from './helpers/screenshots.mjs';

// ── Workflow registry ──────────────────────────────────────────────────────────
const WORKFLOWS = [
  { id: 1,  label: 'Dashboard First Impressions',              file: './workflows/01-dashboard.mjs' },
  { id: 2,  label: 'Pipeline Table — Browse, Search, Filter',  file: './workflows/02-pipeline-browse.mjs' },
  { id: 3,  label: 'Create a New Opportunity',                 file: './workflows/03-create-opportunity.mjs' },
  { id: 4,  label: 'Edit Opportunity and Advance Stage',       file: './workflows/04-edit-opportunity.mjs' },
  { id: 5,  label: 'Win Transition',                           file: './workflows/05-won-transition.mjs' },
  { id: 6,  label: 'Project Delivery Tracking',                file: './workflows/06-project-delivery.mjs' },
  { id: 7,  label: 'Client Account Deep Dive',                 file: './workflows/07-client-account.mjs' },
  { id: 8,  label: 'Team Roster and Workload Review',          file: './workflows/08-team-roster.mjs' },
  { id: 9,  label: 'Capabilities Matrix Review',               file: './workflows/09-capabilities.mjs' },
  { id: 10, label: 'Revenue Projections and Scenario Modelling', file: './workflows/10-projections.mjs' },
  { id: 11, label: 'Cross-Entity Navigation',                  file: './workflows/11-cross-navigation.mjs' },
  { id: 12, label: 'Settings and Data Sync',                   file: './workflows/12-settings.mjs' },
  { id: 13, label: 'Empty States and Error Handling',          file: './workflows/13-empty-states.mjs' },
  { id: 14, label: 'Archive and Lifecycle Management',         file: './workflows/14-archive.mjs' },
  { id: 15, label: 'Full Practice Workflow — Monday Review',   file: './workflows/15-monday-review.mjs' },
];

// ── CLI argument parsing ───────────────────────────────────────────────────────
function parseArgs() {
  const args = process.argv.slice(2);
  const onlyIdx = args.indexOf('--only');
  if (onlyIdx !== -1 && args[onlyIdx + 1]) {
    const ids = args[onlyIdx + 1]
      .split(',')
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => !isNaN(n));
    return { only: ids };
  }
  return { only: null };
}

// ── Main runner ────────────────────────────────────────────────────────────────
async function main() {
  const { only } = parseArgs();

  const toRun = only
    ? WORKFLOWS.filter((w) => only.includes(w.id))
    : WORKFLOWS;

  if (toRun.length === 0) {
    console.error('No matching workflows found. Check --only values.');
    process.exit(1);
  }

  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  Pipeline Manager — Usability Test Suite`);
  console.log(`  Running ${toRun.length} workflow(s)${only ? ` (--only ${only.join(',')})` : ''}`);
  console.log(`${'═'.repeat(60)}\n`);

  resetCounters();

  const browser = await launchBrowser();
  const results = [];
  const suiteStart = Date.now();

  for (const workflow of toRun) {
    const wfStart = Date.now();
    console.log(`\n${'─'.repeat(60)}`);
    console.log(`  WF${String(workflow.id).padStart(2, '0')}  ${workflow.label}`);
    console.log(`${'─'.repeat(60)}`);

    try {
      const mod = await import(workflow.file);
      await mod.default(browser);
      const elapsed = ((Date.now() - wfStart) / 1000).toFixed(1);
      console.log(`  ✅  PASS  (${elapsed}s)`);
      results.push({ ...workflow, status: 'PASS', elapsed });
    } catch (err) {
      const elapsed = ((Date.now() - wfStart) / 1000).toFixed(1);
      console.error(`  ❌  FAIL  (${elapsed}s)`);
      console.error(`       ${err.message}`);
      if (err.stack) {
        const lines = err.stack.split('\n').slice(1, 4);
        lines.forEach((l) => console.error(`       ${l.trim()}`));
      }
      results.push({ ...workflow, status: 'FAIL', elapsed, error: err.message });
    }
  }

  await browser.close();

  const suiteElapsed = ((Date.now() - suiteStart) / 1000).toFixed(1);

  // ── Summary ────────────────────────────────────────────────────────────────
  console.log(`\n${'═'.repeat(60)}`);
  console.log(`  Results  (total: ${suiteElapsed}s)`);
  console.log(`${'═'.repeat(60)}`);

  let failCount = 0;
  for (const r of results) {
    const icon = r.status === 'PASS' ? '✅' : '❌';
    const label = `WF${String(r.id).padStart(2, '0')}`;
    console.log(`  ${icon}  ${label}  ${r.label.padEnd(45, ' ')}  ${r.elapsed}s`);
    if (r.status === 'FAIL') failCount++;
  }

  console.log(`\n  ${results.length - failCount} passed, ${failCount} failed`);
  console.log(`${'═'.repeat(60)}\n`);

  if (failCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Unexpected error in run-all.mjs:', err);
  process.exit(1);
});
