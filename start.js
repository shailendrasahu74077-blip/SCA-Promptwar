/**
 * Main Direct Launcher for Recruitment Offer Verification & Fraud Prevention Platform
 *
 * Run with:
 *   node start.js
 */

const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

console.log('================================================================');
console.log('  Recruitment Offer Verification & Fraud Prevention Platform');
console.log('  Initializing platform and loading enterprise database...');
console.log('================================================================');

// Ensure uploads and data directories exist
const uploadsDir = path.join(__dirname, 'backend', 'uploads');
const dataDir = path.join(__dirname, 'backend', 'data');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

// Require and launch backend server directly
const { app, server } = require('./backend/server');

const PORT = process.env.PORT || 5000;
const APP_URL = `http://localhost:${PORT}`;

// Function to automatically open user's default web browser
function openBrowser(url) {
  const platform = process.platform;
  let command = '';

  if (platform === 'win32') {
    command = `start "" "${url}"`;
  } else if (platform === 'darwin') {
    command = `open "${url}"`;
  } else {
    command = `xdg-open "${url}"`;
  }

  exec(command, (err) => {
    if (err) {
      console.log(`[Info] Browser auto-open skipped. Please open ${url} in your browser.`);
    }
  });
}

// Automatically open browser after short delay in local development
if (process.env.NODE_ENV !== 'production') {
  setTimeout(() => {
    console.log('\n----------------------------------------------------------------');
    console.log(`[READY] Opening platform in your web browser: ${APP_URL}`);
    console.log('----------------------------------------------------------------');
    console.log('\nPRE-CONFIGURED DEMO ACCOUNTS (Use 1-Click Buttons on Login Page):');
    console.log('  1. Candidate:       rahul.sharma@example.com      / Candidate@123');
    console.log('  2. HR Pro:          hr@infosys-demo.com           / HRpass@123');
    console.log('  3. Company:         admin@techcorp.com            / Company@123');
    console.log('  4. Super Admin:     admin@recruitment-trust.org   / Admin@123\n');
    console.log('Press Ctrl + C to stop the platform server.\n');

    openBrowser(APP_URL);
  }, 1200);
} else {
  console.log(`[Production] Server running at ${APP_URL}`);
}
