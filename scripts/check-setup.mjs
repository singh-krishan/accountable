// Checks the one-time setup before `npm run dev`, with plain instructions if something is missing.
import { spawnSync } from 'node:child_process';
import net from 'node:net';

const [major] = process.versions.node.split('.').map(Number);
if (major < 24) {
  console.error(
    `Accountable needs Node.js 24 or later. This computer has ${process.versions.node}. Install it from https://nodejs.org and try again.`,
  );
  process.exit(1);
}

const uv = spawnSync('uv', ['--version'], { shell: process.platform === 'win32', encoding: 'utf8' });
if (uv.error || uv.status !== 0) {
  console.error(
    [
      'Accountable needs uv to run its backend, and it is not installed.',
      'Install it once, then run `npm run dev` again:',
      '  Mac or Linux:  curl -LsSf https://astral.sh/uv/install.sh | sh',
      '  Windows:       powershell -c "irm https://astral.sh/uv/install.ps1 | iex"',
      'uv downloads Python 3.12 by itself the first time.',
    ].join('\n'),
  );
  process.exit(1);
}
// The app always runs on these two ports. Say so plainly if something else has one.
function canListen(port, host) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', (error) => resolve(error.code === 'EADDRNOTAVAIL')); // no IPv6 here: not a clash
    server.once('listening', () => server.close(() => resolve(true)));
    server.listen(port, host);
  });
}
async function isFree(port) {
  return (await canListen(port, '127.0.0.1')) && (await canListen(port, '::1'));
}
const busy = [];
for (const [port, what] of [
  [8000, 'backend'],
  [5173, 'web page'],
]) {
  if (!(await isFree(port))) busy.push(`  port ${port} (the ${what})`);
}
if (busy.length) {
  console.error(
    [
      'Accountable cannot start because another program is using:',
      ...busy,
      'Stop that program (or close the other project that is running), then run `npm run dev` again.',
    ].join('\n'),
  );
  process.exit(1);
}

console.log('Starting Accountable. Open http://localhost:5173 once both servers are up.');
