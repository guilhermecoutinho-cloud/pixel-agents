#!/usr/bin/env node
/**
 * Pixel Agents — Task Orchestrator
 *
 * Routes a task to the correct squad based on keyword matching,
 * then opens a PowerShell terminal pre-loaded with the chief agent.
 *
 * Usage:
 *   node office/orchestrate.js "create a Facebook ads campaign for a fitness product"
 */

'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');

// ── Squad routing map ────────────────────────────────────────────────────────
const ROUTING = [
  {
    squad: 'traffic-masters',
    keywords: [
      'traffic',
      'ads',
      'paid media',
      'facebook ads',
      'google ads',
      'media buy',
      'funnel',
      'conversion',
      'cpc',
      'cpm',
      'roas',
      'ad campaign',
      'media buyer',
      'pixel',
      'retargeting',
    ],
  },
  {
    squad: 'brand-squad',
    keywords: [
      'branding',
      'identity',
      'logo',
      'brand voice',
      'brand strategy',
      'positioning',
      'brand',
      'visual identity',
      'guidelines',
    ],
  },
  {
    squad: 'copy-squad',
    keywords: [
      'copy',
      'copywriting',
      'text',
      'email',
      'headline',
      'script',
      'sales letter',
      'vsl',
      'hook',
      'caption',
      'blog',
      'article',
      'write',
      'writing',
    ],
  },
  {
    squad: 'cybersecurity',
    keywords: [
      'security',
      'cybersecurity',
      'hacking',
      'vulnerability',
      'opsec',
      'firewall',
      'audit',
      'penetration',
      'pentest',
      'threat',
      'breach',
    ],
  },
  {
    squad: 'data-squad',
    keywords: [
      'data',
      'analytics',
      'dashboard',
      'metrics',
      'kpi',
      'report',
      'sql',
      'spreadsheet',
      'tracking',
      'analysis',
      'stats',
      'numbers',
    ],
  },
  {
    squad: 'design-squad',
    keywords: [
      'design',
      'visual',
      'ui',
      'ux',
      'graphic',
      'illustration',
      'figma',
      'layout',
      'mockup',
      'creative',
      'image',
      'banner',
    ],
  },
  {
    squad: 'movement',
    keywords: [
      'viral',
      'movement',
      'community',
      'grassroots',
      'social proof',
      'ambassador',
      'culture',
      'trending',
      'organic',
      'influencer',
    ],
  },
  {
    squad: 'storytelling',
    keywords: [
      'narrative',
      'story',
      'storytelling',
      'content',
      'documentary',
      'plot',
      'structure',
      'case study',
      'testimonial',
      'origin story',
    ],
  },
  {
    squad: 'hormozi-squad',
    keywords: [
      'growth',
      'offer',
      'hormozi',
      '100m',
      'acquisition',
      'value equation',
      'lead magnet',
      'upsell',
      'ltv',
      'churn',
      'revenue',
      'scale',
    ],
  },
  {
    squad: 'advisory-board',
    keywords: [
      'advisory',
      'board',
      'mentor',
      'feedback',
      'strategy review',
      'consultation',
      'advice',
      'review',
      'perspective',
    ],
  },
  {
    squad: 'claude-code-mastery',
    keywords: [
      'mastery',
      'learning',
      'claude',
      'ai',
      'prompt engineering',
      'automation',
      'workflow',
      'code',
      'script',
      'tool',
      'api',
    ],
  },
  {
    squad: 'c-level-squad',
    keywords: [
      'ceo',
      'cmo',
      'cto',
      'coo',
      'vision',
      'roadmap',
      'okr',
      'company',
      'executive',
      'leadership',
      'decision',
      'strategy',
    ],
  },
];

// ── Project paths ────────────────────────────────────────────────────────────
const PROJECT_ROOT = path.resolve(__dirname, '..');
const SQUADS_DIR = path.join(PROJECT_ROOT, 'squads');
const IN_PROGRESS = path.join(__dirname, 'tasks', 'in-progress.md');

// ── Helpers ──────────────────────────────────────────────────────────────────
function score(task, keywords) {
  const lower = task.toLowerCase();
  return keywords.reduce((sum, kw) => {
    // weight multi-word phrases higher
    const weight = kw.includes(' ') ? 3 : 1;
    return sum + (lower.includes(kw.toLowerCase()) ? weight : 0);
  }, 0);
}

function routeTask(task) {
  let best = null;
  let bestScore = 0;
  let bestKeywords = [];

  for (const entry of ROUTING) {
    const s = score(task, entry.keywords);
    if (s > bestScore) {
      bestScore = s;
      best = entry.squad;
      bestKeywords = entry.keywords.filter((k) => task.toLowerCase().includes(k.toLowerCase()));
    }
  }

  return best
    ? { squad: best, score: bestScore, matched: bestKeywords }
    : { squad: 'advisory-board', score: 0, matched: [] };
}

function findChiefAgent(squadDir) {
  const agentsDir = path.join(squadDir, 'agents');
  if (!fs.existsSync(agentsDir)) return null;

  const files = fs.readdirSync(agentsDir).filter((f) => f.endsWith('.md'));
  if (files.length === 0) return null;

  // Prefer files with "chief", "orchestrator", or "chair" in the name
  const priority = ['chief', 'orchestrator', 'chair', 'director', 'lead'];
  for (const keyword of priority) {
    const match = files.find((f) => f.toLowerCase().includes(keyword));
    if (match) return path.join(agentsDir, match);
  }

  // Fallback: alphabetically first
  return path.join(agentsDir, files.sort()[0]);
}

function appendToInProgress(task, squad) {
  const timestamp = new Date().toISOString();
  const entry = `\n## [${timestamp}] → ${squad}\n\n${task}\n`;
  try {
    fs.appendFileSync(IN_PROGRESS, entry, 'utf-8');
  } catch (e) {
    console.warn(`  Warning: could not write to in-progress.md: ${e.message}`);
  }
}

// ── Main ─────────────────────────────────────────────────────────────────────
const task = process.argv.slice(2).join(' ').trim();

if (!task) {
  console.error('Usage: node office/orchestrate.js "<task description>"');
  process.exit(1);
}

console.log('');
console.log('Pixel Agents — Task Orchestrator');
console.log('='.repeat(50));
console.log(`Task: ${task}`);
console.log('');

// Route
const { squad, score: routeScore, matched } = routeTask(task);

console.log(`Squad selected  : ${squad}`);
console.log(`Routing score   : ${routeScore}`);
console.log(`Matched keywords: ${matched.length > 0 ? matched.join(', ') : '(none — default)'}`);
console.log('');

// Find chief agent
const squadDir = path.join(SQUADS_DIR, squad);
const agentFile = findChiefAgent(squadDir);

if (!agentFile) {
  console.error(`No agent files found for squad "${squad}" at ${squadDir}`);
  process.exit(1);
}

console.log(`Chief agent: ${path.basename(agentFile)}`);

// Copy system prompt to temp dir
const tmpName = `pa-${squad}-chief.md`;
const tmpFile = path.join(os.tmpdir(), tmpName);
fs.copyFileSync(agentFile, tmpFile);
console.log(`Temp prompt : ${tmpFile}`);

// Append to in-progress
appendToInProgress(task, squad);
console.log(`Logged to   : ${IN_PROGRESS}`);
console.log('');

// Spawn PowerShell terminal
const psCommand = [
  `Write-Host '' -ForegroundColor White`,
  `Write-Host 'Pixel Agents — ${squad}' -ForegroundColor Cyan`,
  `Write-Host 'Task: ${task.replace(/'/g, "''")}' -ForegroundColor Yellow`,
  `Write-Host '' -ForegroundColor White`,
  `claude --system-prompt-file '${tmpFile.replace(/\\/g, '\\\\')}'`,
].join('; ');

const child = spawn('powershell.exe', ['-NoExit', '-Command', psCommand], {
  detached: true,
  stdio: 'ignore',
  cwd: os.homedir(),
});
child.unref();

console.log(`Launched PowerShell terminal for squad: ${squad}`);
console.log('');
