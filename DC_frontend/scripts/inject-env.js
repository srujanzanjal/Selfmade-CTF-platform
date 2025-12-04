#!/usr/bin/env node
/*
  Generates frontend/.env.production with Admin server IP.
  Usage:
    ADMIN_IP=192.168.1.10 node scripts/inject-env.js
  On Windows PowerShell:
    $env:ADMIN_IP="192.168.1.10"; node scripts/inject-env.js
*/
const fs = require('fs');
const path = require('path');

const adminIp = process.env.ADMIN_IP;
if (!adminIp) {
  console.error("ADMIN_IP env var is required. Example: $env:ADMIN_IP='192.168.1.10' ");
  process.exit(1);
}

const envPath = path.join(__dirname, '..', '.env.production');
const apiUrl = `http://${adminIp}:8000`;
const wsUrl = `ws://${adminIp}:8000/ws/leaderboard`;

const content = `VITE_ADMIN_IP=${adminIp}
VITE_API_BASE_URL=${apiUrl}
VITE_WS_URL=${wsUrl}
`;

fs.writeFileSync(envPath, content, { encoding: 'utf8' });
console.log(`Wrote ${envPath} with API ${apiUrl}`);


