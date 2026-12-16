// Runs every quality check, even after one fails, then prints a summary.
// Exits with 1 if any check failed, so `npm run check` fails too.
// `--quick` runs the unit tests in place of the full `npm test`, leaving out the end-to-end tests.
import { spawnSync } from 'node:child_process';

const quick = process.argv.includes('--quick');

const tests = quick
  ? [
      ['Backend unit tests, 80% coverage', 'npm run test:backend'],
      ['Frontend unit tests, 80% coverage', 'npm run test:frontend'],
    ]
  : [['All tests (npm test), 80% unit coverage', 'npm test']];

const checks = [
  ['Prettier (frontend)', 'npm run format:check:frontend'],
  ['ESLint (frontend)', 'npm run lint'],
  ['ruff format (backend)', 'uv run ruff format --check'],
  ['ruff check (backend)', 'uv run ruff check'],
  ['tsc (frontend)', 'npm --workspace frontend run typecheck'],
  ['ty (backend)', 'uv run ty check backend'],
  ['gitleaks (repo)', 'npm run secrets'],
  ...tests,
];

const results = checks.map(([name, command]) => {
  console.log(`\n=== ${name}: ${command}\n`);
  const { status } = spawnSync(command, { stdio: 'inherit', shell: true });
  return { name, passed: status === 0 };
});

console.log(`\n=== Summary${quick ? ' (quick: no end-to-end tests)' : ''}`);
for (const { name, passed } of results) console.log(`  ${passed ? 'PASS' : 'FAIL'}  ${name}`);

const failed = results.filter((r) => !r.passed).length;
console.log(failed ? `\n${failed} of ${results.length} checks failed.` : '\nAll checks passed.');
process.exit(failed ? 1 : 0);
