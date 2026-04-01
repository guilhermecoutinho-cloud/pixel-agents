#!/usr/bin/env node
/**
 * Pixel Agents — Squad Launcher
 *
 * Launch one or all agents in a squad, each in their own PowerShell terminal.
 *
 * Usage:
 *   node launch-squad.js                             → interactive menu
 *   node launch-squad.js --list                      → list all squads + agent counts
 *   node launch-squad.js traffic-masters             → launch all agents in squad
 *   node launch-squad.js traffic-masters traffic-chief → launch one specific agent
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const readline = require('readline');
const { spawn } = require('child_process');

// ── Config ───────────────────────────────────────────────────────────────────
const PROJECT_ROOT = path.resolve(__dirname);
const SQUADS_DIR = path.join(PROJECT_ROOT, 'squads');
const LAUNCH_DELAY = 1200; // ms between each agent launch

// ── Helpers ──────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getSquads() {
  if (!fs.existsSync(SQUADS_DIR)) {
    console.error(`Squads directory not found: ${SQUADS_DIR}`);
    process.exit(1);
  }
  return fs
    .readdirSync(SQUADS_DIR)
    .filter((d) => {
      const full = path.join(SQUADS_DIR, d);
      return fs.statSync(full).isDirectory() && d !== '_example';
    })
    .sort();
}

function getAgents(squadName) {
  const agentsDir = path.join(SQUADS_DIR, squadName, 'agents');
  if (!fs.existsSync(agentsDir)) return [];
  return fs
    .readdirSync(agentsDir)
    .filter((f) => f.endsWith('.md'))
    .sort();
}

function slugify(filename) {
  return filename
    .replace(/\.md$/, '')
    .replace(/[^a-z0-9-]/gi, '-')
    .toLowerCase();
}

function copyAgentToTemp(squadName, agentFile) {
  const agentPath = path.join(SQUADS_DIR, squadName, 'agents', agentFile);
  const slug = `pa-${slugify(agentFile)}`;
  const tmpFile = path.join(os.tmpdir(), `${slug}.md`);
  fs.copyFileSync(agentPath, tmpFile);
  return tmpFile;
}

function launchAgent(squadName, agentFile, index, total) {
  const tmpFile = copyAgentToTemp(squadName, agentFile);
  const agentLabel = agentFile.replace('.md', '');
  const title = `PA | ${squadName} | ${agentLabel}`;

  // Escape single quotes for PowerShell
  const safeTmpFile = tmpFile.replace(/\\/g, '\\\\');
  const safeTitle = title.replace(/'/g, "''");

  const psCommand = [
    `$host.UI.RawUI.WindowTitle = '${safeTitle}'`,
    `Write-Host '' -ForegroundColor White`,
    `Write-Host 'Squad : ${squadName}' -ForegroundColor Cyan`,
    `Write-Host 'Agent : ${agentLabel}' -ForegroundColor Green`,
    `Write-Host 'Prompt: ${safeTmpFile}' -ForegroundColor DarkGray`,
    `Write-Host '' -ForegroundColor White`,
    `claude --system-prompt-file '${safeTmpFile}'`,
  ].join('; ');

  const child = spawn('powershell.exe', ['-NoExit', '-Command', psCommand], {
    detached: true,
    stdio: 'ignore',
    cwd: os.homedir(),
  });
  child.unref();

  console.log(`  [${index + 1}/${total}] Launched: ${agentLabel}`);
  console.log(`          Temp: ${tmpFile}`);
}

async function launchSquad(squadName, agentFilter) {
  const agents = getAgents(squadName);

  if (agents.length === 0) {
    console.log(`No agents found for squad: ${squadName}`);
    return;
  }

  // If a specific agent was requested, filter to just that one
  const tolaunch = agentFilter
    ? agents.filter((a) => a.toLowerCase().includes(agentFilter.toLowerCase()))
    : agents;

  if (tolaunch.length === 0) {
    console.log(`No agent matching "${agentFilter}" found in ${squadName}`);
    console.log('Available agents:');
    agents.forEach((a) => console.log(`  - ${a.replace('.md', '')}`));
    return;
  }

  console.log('');
  console.log(`Launching squad: ${squadName}`);
  console.log(`Agents        : ${tolaunch.length}`);
  console.log(`Delay between : ${LAUNCH_DELAY}ms`);
  console.log('');

  for (let i = 0; i < tolaunch.length; i++) {
    launchAgent(squadName, tolaunch[i], i, tolaunch.length);
    if (i < tolaunch.length - 1) {
      await sleep(LAUNCH_DELAY);
    }
  }

  console.log('');
  console.log(`Done. ${tolaunch.length} terminal(s) opened for ${squadName}.`);
}

function printList() {
  const squads = getSquads();
  console.log('');
  console.log('Pixel Agents — Available Squads');
  console.log('='.repeat(45));
  let totalAgents = 0;
  squads.forEach((squad) => {
    const agents = getAgents(squad);
    console.log(`  ${squad.padEnd(25)} ${agents.length} agents`);
    totalAgents += agents.length;
  });
  console.log('-'.repeat(45));
  console.log(`  ${'TOTAL'.padEnd(25)} ${totalAgents} agents across ${squads.length} squads`);
  console.log('');
}

async function interactiveMenu() {
  const squads = getSquads();

  console.log('');
  console.log('Pixel Agents — Squad Launcher');
  console.log('='.repeat(40));
  squads.forEach((squad, i) => {
    const count = getAgents(squad).length;
    console.log(`  [${String(i + 1).padStart(2)}] ${squad.padEnd(25)} (${count} agents)`);
  });
  console.log('  [ 0] Exit');
  console.log('');

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  rl.question('Select squad number (or 0 to exit): ', async (answer) => {
    rl.close();
    const choice = parseInt(answer, 10);

    if (choice === 0 || isNaN(choice)) {
      console.log('Exiting.');
      return;
    }

    if (choice < 1 || choice > squads.length) {
      console.log('Invalid selection.');
      return;
    }

    const selectedSquad = squads[choice - 1];
    const agents = getAgents(selectedSquad);

    console.log('');
    console.log(`Squad: ${selectedSquad}`);
    agents.forEach((a, i) =>
      console.log(`  [${String(i + 1).padStart(2)}] ${a.replace('.md', '')}`),
    );
    console.log('  [ A] Launch ALL agents');
    console.log('  [ 0] Back');
    console.log('');

    const rl2 = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl2.question('Select agent (number, A for all, 0 to exit): ', async (answer2) => {
      rl2.close();

      if (answer2.toLowerCase() === 'a') {
        await launchSquad(selectedSquad, null);
      } else {
        const agentChoice = parseInt(answer2, 10);
        if (agentChoice === 0 || isNaN(agentChoice)) {
          console.log('Exiting.');
          return;
        }
        if (agentChoice < 1 || agentChoice > agents.length) {
          console.log('Invalid selection.');
          return;
        }
        const selectedAgent = agents[agentChoice - 1].replace('.md', '');
        await launchSquad(selectedSquad, selectedAgent);
      }
    });
  });
}

// ── Entry point ───────────────────────────────────────────────────────────────
const args = process.argv.slice(2);

(async () => {
  if (args.length === 0) {
    // Interactive menu
    await interactiveMenu();
    return;
  }

  if (args[0] === '--list') {
    printList();
    return;
  }

  // First arg is squad name
  const squadName = args[0];
  const agentFilter = args[1] || null;
  const squads = getSquads();

  if (!squads.includes(squadName)) {
    console.error(`Unknown squad: "${squadName}"`);
    console.error('Available squads:');
    squads.forEach((s) => console.error(`  - ${s}`));
    process.exit(1);
  }

  await launchSquad(squadName, agentFilter);
})();
