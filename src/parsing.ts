export function unique<T>(arr: T[]): T[] {
	return Array.from(new Set(arr));
}

export function parseEnvKeys(envText: string): Set<string> {
	const keys = new Set<string>();
	const lines = envText.split(/\r?\n/);
	for (const line of lines) {
		const trimmed_line = line.trim();
		if (!trimmed_line || trimmed_line.startsWith("#")) continue;
		const equal_sign = trimmed_line.indexOf("=");
		const key = (equal_sign === -1 ? trimmed_line : trimmed_line.slice(0, equal_sign)).trim();
		if (key) keys.add(key);
	}
	return keys;
}

function getStartIndex(match: RegExpExecArray) : number {
	return match.index + match[0].indexOf(match[1]);
}

function getEndIndex(match: RegExpExecArray) : number {
	return getStartIndex(match)+ match[1].length;
}

function getMatches(text: string, env: RegExp): { key: string; start: number; end: number }[] {
	const matches: { key: string; start: number; end: number }[] = [];
	for (const match of text.matchAll(env)) {
		if (match.index === undefined) continue;
		matches.push({ key: match[1],
			start: getStartIndex(match),
			end: getEndIndex(match)
		});
	}
	return matches;
}

export function extractEnvKeysFromText(text: string): { key: string; start: number; end: number }[] {
	const getenv = /os\.getenv\(\s*["']([A-Z0-9_]+)["']\s*\)/g; // os.getenv("KEY")
	const environ = /os\.environ\[\s*["']([A-Z0-9_]+)["']\s*\]/g; // os.environ["KEY"]
	return [...getMatches(text, getenv), ...getMatches(text, environ)];
}