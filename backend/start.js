/**
 * Persistent Server Supervisor
 * Keeps backend running continuously with auto-restart on unexpected exit
 */
const { spawn } = require('child_process');
const path = require('path');

const serverScript = path.join(__dirname, 'server.js');

function startServer() {
  console.log('[Supervisor] Launching platform server process...');
  const child = spawn(process.execPath, [serverScript], {
    stdio: 'inherit',
    cwd: __dirname,
    env: process.env
  });

  child.on('exit', (code, signal) => {
    console.warn(`[Supervisor] Server process exited with code ${code} / signal ${signal}. Restarting in 1s...`);
    setTimeout(startServer, 1000);
  });

  child.on('error', (err) => {
    console.error('[Supervisor] Failed to spawn server process:', err);
    setTimeout(startServer, 1500);
  });
}

startServer();
