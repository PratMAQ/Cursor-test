const TEXT_KEYS = new Set([
  "text",
  "fallback",
  "title",
  "value",
  "pretext",
  "original_url",
]);

export function collectSlackMessageText(message: unknown): string {
  const values: string[] = [];
  visit(message, values, undefined);
  return values.join("\n");
}

function visit(value: unknown, output: string[], key: string | undefined): void {
  if (typeof value === "string") {
    if (key && TEXT_KEYS.has(key)) output.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) visit(item, output, key);
    return;
  }
  if (!value || typeof value !== "object") return;

  for (const [childKey, childValue] of Object.entries(value)) {
    visit(childValue, output, childKey);
  }
}
