import * as vscode from "vscode";
import type { ScanResult } from "./scan";

export function buildDiagnostics(result: ScanResult, diags: vscode.DiagnosticCollection) {
	diags.clear();
	for (const [, entries] of result.usagesByFile) {
		const diagnostics: vscode.Diagnostic[] = [];
		for (const usage of entries) {
			if (!result.envKeys.has(usage.key)) {
				const new_diag = new vscode.Diagnostic(
					usage.range,
					`Key "${usage.key}" is missing in .env`,
					vscode.DiagnosticSeverity.Warning
				);
				new_diag.code = {
					value: "env-missing",
					target: vscode.Uri.parse(
						`command:env-usage.addKeyInteractive?${encodeURIComponent(JSON.stringify([usage.key]))}`
					)
				};
				diagnostics.push(new_diag);
			}
		}
		if (entries.length) diags.set(entries[0].uri, diagnostics);
	}
}

export class EnvCodeActionProvider implements vscode.CodeActionProvider {
	static readonly providedCodeActionKinds = [vscode.CodeActionKind.QuickFix];
	provideCodeActions(
		document: vscode.TextDocument,
		range: vscode.Range,
		context: vscode.CodeActionContext
	): vscode.ProviderResult<vscode.CodeAction[]> {
		const actions: vscode.CodeAction[] = [];
		for (const diag of context.diagnostics) {
			if (typeof diag.code === "object" && (diag.code as any).value === "env-missing") {
				const key = document.getText(diag.range);
				const fix = new vscode.CodeAction(`Add ${key} to .env`, vscode.CodeActionKind.QuickFix);
				fix.command = { command: "env-usage.addKeyInteractive", title: "Add key to .env", arguments: [key] };
				fix.diagnostics = [diag];
				fix.isPreferred = true;
				actions.push(fix);
			}
		}
		return actions;
	}
}