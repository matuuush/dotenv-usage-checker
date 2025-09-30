import * as vscode from "vscode";
import { unique, extractEnvKeysFromText, parseEnvKeys } from "./parsing";

export type Usage = { uri: vscode.Uri; range: vscode.Range; key: string };
export type ScanResult = {
	envKeys: Set<string>;
	usagesByFile: Map<string, Usage[]>;
	missingCount: number;
	unusedCount: number;
};

function computeMissingUnusedCounts(usagesByFile: Map<string, Usage[]>, envKeys: Set<string>) : { missing: number; unused: number } {
	const usedKeys = unique(
		[...usagesByFile.values()].flatMap((arr) => arr.map((u) => u.key))
	);
	const missing = usedKeys.filter((k) => !envKeys.has(k)).length;
	const unused = [...envKeys.keys()].filter((k) => !usedKeys.includes(k)).length;
	return { missing, unused };
}

export async function scanWorkspace(): Promise<ScanResult> {
	const envUri = (await vscode.workspace.findFiles("**/.env*", "**/node_modules/**", 1))[0];
	const envText = envUri ? (await vscode.workspace.openTextDocument(envUri)).getText() : "";
	const envKeys = parseEnvKeys(envText);

	const files = await vscode.workspace.findFiles("**/*.py", "**/node_modules/**");
	const usagesByFile = new Map<string, Usage[]>();

	for (const uri of files) {
		const document = await vscode.workspace.openTextDocument(uri);
		const text = document.getText();
		const matches = extractEnvKeysFromText(text);
		const usages: Usage[] = matches.map((m) => ({ uri,
			range: new vscode.Range(document.positionAt(m.start), document.positionAt(m.end)),
			key: m.key
		}));
		if (usages.length) usagesByFile.set(uri.toString(), usages);
	}

	const { missing, unused } = computeMissingUnusedCounts(usagesByFile, envKeys);
	return { envKeys, usagesByFile, missingCount: missing, unusedCount: unused };
}