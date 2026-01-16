export function formatValue(v: unknown): string {
  if (v === null) return "null";
  if (v === undefined) return "";
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return String(v);
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export function pickDefaultPort(protocol: string): string {
  if (protocol === "https") return "443";
  return "80";
}

export function getClientEndpoint(): string {
  if (typeof window === "undefined") return "";
  const protocol = window.location.protocol.replace(":", "");
  const host = window.location.hostname;
  const port = window.location.port || pickDefaultPort(protocol);
  return `${protocol}://${host}:${port}/api/thrift`;
}
