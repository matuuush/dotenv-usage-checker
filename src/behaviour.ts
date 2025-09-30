import * as vscode from "vscode";
import { scanWorkspace, ScanResult } from "./scan";
import { buildDiagnostics, EnvCodeActionProvider } from "./diagnostics";

let diagnostics: vscode.DiagnosticCollection;
let statusItem: vscode.StatusBarItem;

export async function activate(context: vscode.ExtensionContext) {
	diagnostics = vscode.languages.createDiagnosticCollection("env-usage");
	context.subscriptions.push(diagnostics);

	statusItem = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 100);
	statusItem.name = ".env Usage";
	statusItem.text = "$(settings-gear) .env: …";
	statusItem.tooltip = ".env Usage Checker";
	statusItem.command = "env-usage.rescan";
	statusItem.show();
	context.subscriptions.push(statusItem);

	const rescan = async () => {
		const result = await scanWorkspace();
		applyResult(result);
	};

	context.subscriptions.push(
		vscode.languages.registerCodeActionsProvider(
			[{ language: "python" }],
			new EnvCodeActionProvider(),
			{ providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
		)
	);

	context.subscriptions.push(
		vscode.commands.registerCommand("env-usage.rescan", rescan),
		vscode.commands.registerCommand("env-usage.addKeyInteractive", async (key?: string) => {
			if (!key) {
				key = await vscode.window.showInputBox({ prompt: "ENV key to add to .env", validateInput: (v) => (v.trim() ? undefined : "Required") });
				if (!key) return;
			}
			const envUri = await ensureEnvFile();
			if (!envUri) return;
			const edit = new vscode.WorkspaceEdit();
			const document = await vscode.workspace.openTextDocument(envUri);
			const lastLine = document.lineCount > 0 ? document.lineAt(document.lineCount - 1).range.end : new vscode.Position(0, 0);
			const prefix = document.getText().endsWith("\n") || document.getText().length === 0 ? "" : "\n";
			edit.insert(envUri, lastLine, `${prefix}${key}=`);
			await vscode.workspace.applyEdit(edit);
			await document.save();
			vscode.window.showInformationMessage(`Added ${key} to .env`);
		})
	);

	context.subscriptions.push(
		vscode.workspace.onDidChangeTextDocument(() => throttle(rescan, 400)()),
		vscode.workspace.onDidCreateFiles(() => rescan()),
		vscode.workspace.onDidDeleteFiles(() => rescan()),
		vscode.workspace.onDidRenameFiles(() => rescan()),
		vscode.workspace.onDidChangeWorkspaceFolders(() => rescan())
	);

	await rescan();
}

export function deactivate() {
	diagnostics?.clear();
	statusItem?.hide();
}

function applyResult(result: ScanResult) {
	buildDiagnostics(result, diagnostics);
	const missing = result.missingCount;
	const unused = result.unusedCount;
	statusItem.text = `$(warning) .env: missing ${missing} · unused ${unused}`;
}

async function ensureEnvFile(): Promise<vscode.Uri | undefined> {
	const envFiles = await vscode.workspace.findFiles("**/.env*", "**/node_modules/**", 1);
	if (envFiles.length) return envFiles[0];

	const workspace = vscode.workspace.workspaceFolders?.[0];
	if (!workspace) {
		vscode.window.showErrorMessage("No workspace folder found to create .env in.");
		return undefined;
	}
	const target = vscode.Uri.joinPath(workspace.uri, ".env");
	await vscode.workspace.fs.writeFile(target, new TextEncoder().encode(""));
	return target;
}

function throttle<T extends (...args: any[]) => any>(callback: T, wait: number) {
	let timeout: NodeJS.Timeout | undefined;
	return (...args: Parameters<T>) => {
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(() => callback(...args), wait);
	};
}