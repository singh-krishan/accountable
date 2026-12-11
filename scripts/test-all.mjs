// Runs every test suite, even after one fails, then prints a summary.
// Exits with 1 if any suite failed, so `npm test` fails too.
import { spawnSync } from 'node:child_process';

const suites = [
  ['Backend (pytest)', 'npm run test:backend'],
  ['Frontend unit (tsc + Vitest)', 'npm run test:frontend'],
  ['End-to-end (Playwright)', 'npm run test:e2e'],
];

const results = suites.map(([name, command]) => {
  console.log(`\n=== ${name}: ${command}\n`);
  const { status } = spawnSync(command, { stdio: 'inherit', shell: true });
  return { name, passed: status === 0 };
});

console.log('\n=== Summary');
for (const { name, passed } of results) console.log(`  ${passed ? 'PASS' : 'FAIL'}  ${name}`);

const failed = results.filter((r) => !r.passed).length;
console.log(failed ? `\n${failed} of ${results.length} suites failed.` : '\nAll suites passed.');
process.exit(failed ? 1 : 0);
