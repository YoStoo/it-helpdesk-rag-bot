import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set([
  "metadata.google.internal",
  "metadata.google.com",
  "instance-data",
]);

export async function assertSafeLlmUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("The LLM base URL is not a valid URL.");
  }

  const allowLocal = canUseLocalLlm();
  const host = parsed.hostname.toLowerCase();

  if (parsed.username || parsed.password) {
    throw new Error("The LLM base URL cannot include credentials.");
  }
  if (BLOCKED_HOSTS.has(host)) {
    throw new Error("That LLM host is not allowed.");
  }

  const localHost = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (localHost) {
    if (!allowLocal) {
      throw new Error("Local LLM URLs are available only when the app is running on your own machine.");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Local LLM URLs must use http or https.");
    }
    return parsed;
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Cloud LLM URLs must use https.");
  }

  const addresses = await resolveHost(host);
  for (const address of addresses) {
    if (isPrivateAddress(address)) {
      throw new Error("The LLM base URL resolves to a private network address.");
    }
  }

  return parsed;
}

export function canUseLocalLlm(): boolean {
  return !process.env.CURSOR_APP_ID && process.env.NODE_ENV !== "production";
}

async function resolveHost(host: string): Promise<string[]> {
  if (isIP(host)) return [host];
  const results = await lookup(host, { all: true });
  return results.map((result) => result.address);
}

function isPrivateAddress(address: string): boolean {
  const normalized = address.toLowerCase();
  if (normalized === "::1" || normalized === "127.0.0.1") return true;
  if (normalized.startsWith("10.")) return true;
  if (normalized.startsWith("192.168.")) return true;
  if (normalized.startsWith("169.254.")) return true;
  if (normalized.startsWith("127.")) return true;
  const match = normalized.match(/^172\.(\d+)\./);
  if (match) {
    const second = Number(match[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (normalized.startsWith("fc") || normalized.startsWith("fd") || normalized.startsWith("fe80")) {
    return true;
  }
  return false;
}
