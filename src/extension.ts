import * as fs from 'fs';
import * as path from 'path';
import * as vscode from 'vscode';

import {
  COMMAND_EXPORT_DEFAULT_LAYOUT,
  COMMAND_LAUNCH_SQUAD,
  COMMAND_SHOW_PANEL,
  VIEW_ID,
} from './constants.js';
import { PixelAgentsViewProvider } from './PixelAgentsViewProvider.js';

let providerInstance: PixelAgentsViewProvider | undefined;

export function activate(context: vscode.ExtensionContext) {
  const provider = new PixelAgentsViewProvider(context);
  providerInstance = provider;

  context.subscriptions.push(vscode.window.registerWebviewViewProvider(VIEW_ID, provider));

  context.subscriptions.push(
    vscode.commands.registerCommand(COMMAND_SHOW_PANEL, () => {
      vscode.commands.executeCommand(`${VIEW_ID}.focus`);
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(COMMAND_EXPORT_DEFAULT_LAYOUT, () => {
      provider.exportDefaultLayout();
    }),
  );

  // ── Squad Launcher ─────────────────────────────────────────────
  context.subscriptions.push(
    vscode.commands.registerCommand(COMMAND_LAUNCH_SQUAD, async () => {
      const squadsDir = path.join(__dirname, '..', 'squads');
      if (!fs.existsSync(squadsDir)) {
        vscode.window.showErrorMessage('Pasta squads não encontrada: ' + squadsDir);
        return;
      }

      // Lista squads disponíveis
      const squads = fs
        .readdirSync(squadsDir)
        .filter((d) => fs.existsSync(path.join(squadsDir, d, 'agents')));

      if (squads.length === 0) {
        vscode.window.showErrorMessage('Nenhum squad encontrado em: ' + squadsDir);
        return;
      }

      const squadPick = await vscode.window.showQuickPick(
        squads.map((s) => ({ label: s, description: 'squad' })),
        { placeHolder: 'Selecione um squad para lançar' },
      );
      if (!squadPick) return;

      const agentsDir = path.join(squadsDir, squadPick.label, 'agents');
      const agentFiles = fs.readdirSync(agentsDir).filter((f) => f.endsWith('.md'));

      const agentItems = agentFiles.map((f) => {
        const content = fs.readFileSync(path.join(agentsDir, f), 'utf-8');
        const nameMatch = content.match(/^#\s+(.+)/m);
        return {
          label: nameMatch ? nameMatch[1].trim() : f.replace('.md', ''),
          description: f,
          filePath: path.join(agentsDir, f),
        };
      });

      const ALL_LABEL = `$(rocket) Lançar todos os ${agentFiles.length} agentes`;
      const picks = await vscode.window.showQuickPick(
        [{ label: ALL_LABEL, description: '', filePath: '' }, ...agentItems],
        {
          placeHolder: 'Selecione agente(s) para lançar',
          canPickMany: false,
        },
      );
      if (!picks) return;

      const toLaunch = picks.label === ALL_LABEL ? agentItems : [picks];

      for (let i = 0; i < toLaunch.length; i++) {
        const agent = toLaunch[i];
        await new Promise<void>((resolve) => setTimeout(resolve, i * 800));
        provider.launchSquadAgent(agent.filePath);
      }

      vscode.window.showInformationMessage(
        `✓ ${toLaunch.length} agente(s) do ${squadPick.label} lançados!`,
      );
    }),
  );
}

export function deactivate() {
  providerInstance?.dispose();
}
