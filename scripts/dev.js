import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)));
const children = [];
let stopping = false;

function start(command, args, name, env = process.env) {
  const child = spawn(command, args, { cwd: rootDir, env, stdio: 'inherit' });
  children.push(child);
  child.on('error', (error) => {
    console.error(`${name} could not start: ${error.message}`);
    stop(1);
  });
  child.on('exit', (code) => {
    if (!stopping) stop(code || 0);
  });
  return child;
}

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null) child.kill('SIGTERM');
  }
  process.exitCode = code;
}

start(process.execPath, ['server/index.js'], 'Review API', { ...process.env, API_PORT: process.env.API_PORT || '3001' });
start(process.execPath, ['node_modules/vite/bin/vite.js'], 'Vite');
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
