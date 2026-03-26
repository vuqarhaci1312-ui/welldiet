/**
 * Expo Metro + ngrok tunnel (telefonun fərqli şəbəkədən qoşulması üçün).
 *
 * İşə salma:
 *   node scripts/start-tunnel.js
 *   node scripts/start-tunnel.js --clear
 *
 * və ya package.json: npm run tunnel
 */
const { spawn } = require('child_process');
const path = require('path');

const root = path.join(__dirname, '..');
const useClear = process.argv.includes('--clear');

const args = ['expo', 'start', '--tunnel'];
if (useClear) args.push('--clear');

const child = spawn('npx', args, {
  cwd: root,
  stdio: 'inherit',
  shell: true,
});

child.on('exit', (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 0);
});
