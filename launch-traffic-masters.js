/**
 * Traffic Masters — Squad Launcher
 * Abre um terminal Claude Code por agente, com o system prompt correto.
 *
 * Como usar:
 *   node launch-traffic-masters.js              → lança todos os agentes
 *   node launch-traffic-masters.js traffic-chief → lança só o traffic-chief
 *   node launch-traffic-masters.js --list        → lista os agentes disponíveis
 */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SQUADS_DIR = path.join(__dirname, 'squads', 'traffic-masters', 'agents');
const WORK_DIR = 'C:\\Users\\pamel';

const AGENT_ORDER = [
  'traffic-chief',
  'molly-pittman',
  'ralph-burns',
  'depesh-mandalia',
  'nicholas-kusmich',
  'pedro-sobral',
  'kasim-aslam',
  'tom-breeze',
  'ad-midas',
  'media-buyer',
  'creative-analyst',
  'ads-analyst',
  'performance-analyst',
  'pixel-specialist',
  'scale-optimizer',
  'fiscal',
];

function extractName(agentFile) {
  const content = fs.readFileSync(agentFile, 'utf-8');
  const match = content.match(/^#\s+(.+)/m);
  return match ? match[1].trim() : path.basename(agentFile, '.md');
}

function launchAgent(agentSlug) {
  const agentFile = path.join(SQUADS_DIR, `${agentSlug}.md`);
  if (!fs.existsSync(agentFile)) {
    console.error(`✗ Arquivo não encontrado: ${agentFile}`);
    return;
  }

  const name = extractName(agentFile);
  // Copia o .md para uma pasta temporária com nome seguro
  const tmpFile = path.join(os.tmpdir(), `pa-${agentSlug}.md`);
  fs.copyFileSync(agentFile, tmpFile);

  // Abre nova janela PowerShell com claude --system-prompt-file
  const psCmd = [
    `Write-Host ''; `,
    `Write-Host '  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' -ForegroundColor Cyan; `,
    `Write-Host '  Traffic Masters Squad' -ForegroundColor DarkYellow; `,
    `Write-Host "  Agente: ${name}" -ForegroundColor Yellow; `,
    `Write-Host '  ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━' -ForegroundColor Cyan; `,
    `Write-Host ''; `,
    `claude --system-prompt-file '${tmpFile}'`,
  ].join('');

  spawn('powershell.exe', ['-NoExit', '-Command', psCmd], {
    cwd: WORK_DIR,
    detached: true,
    stdio: 'ignore',
  }).unref();

  console.log(`✓ Lançado: ${name}`);
}

// ── CLI ──────────────────────────────────────────────────────────
const args = process.argv.slice(2);

if (args.includes('--list')) {
  console.log('\nTraffic Masters — Agentes disponíveis:\n');
  AGENT_ORDER.forEach((slug, i) => {
    const f = path.join(SQUADS_DIR, `${slug}.md`);
    if (fs.existsSync(f)) {
      const name = extractName(f);
      console.log(`  ${slug.padEnd(22)} — ${name}${i === 0 ? '  👑 Orquestrador' : ''}`);
    }
  });
  console.log('');
  process.exit(0);
}

if (args.length > 0) {
  launchAgent(args[0]);
} else {
  console.log(`\nLançando Traffic Masters Squad (${AGENT_ORDER.length} agentes)...\n`);
  AGENT_ORDER.forEach((slug, i) => {
    setTimeout(() => launchAgent(slug), i * 1500);
  });
  setTimeout(
    () => {
      console.log('\n✓ Todos os agentes lançados! Veja o painel Pixel Agents.\n');
    },
    AGENT_ORDER.length * 1500 + 500,
  );
}
