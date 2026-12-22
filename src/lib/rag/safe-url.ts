import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const BLOCKED_HOSTS = new Set([
  "metadata.google.internal",
  "metadata.google.com",
  "instance-data",
  "metadata",
]);

export type SafeTarget = {
  url: URL;
  addresses: string[];
};

export async function assertSafeLlmUrl(rawUrl: string): Promise<URL> {
  return (await resolveSafeLlmTarget(rawUrl)).url;
}

export async function resolveSafeLlmTarget(rawUrl: string): Promise<SafeTarget> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error("The LLM base URL is not a valid URL.");
  }

  const allowLocal = canUseLocalLlm();
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");

  if (parsed.username || parsed.password) {
    throw new Error("The LLM base URL cannot include credentials.");
  }
  if (BLOCKED_HOSTS.has(host) || host.endsWith(".internal") || host.endsWith(".local")) {
    throw new Error("That LLM host is not allowed.");
  }
  if (isNonCanonicalIpLiteral(host)) {
    throw new Error("The LLM base URL must use a normal hostname or IP address.");
  }

  const localHost = host === "localhost" || host === "127.0.0.1" || host === "::1";
  if (localHost) {
    if (!allowLocal) {
      throw new Error("Local LLM URLs are available only when the app is running on your own machine.");
    }
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error("Local LLM URLs must use http or https.");
    }
    return { url: parsed, addresses: host === "::1" ? ["::1"] : ["127.0.0.1"] };
  }

  if (parsed.protocol !== "https:") {
    throw new Error("Cloud LLM URLs must use https.");
  }

  const addresses = await resolveHost(host);
  if (addresses.length === 0) {
    throw new Error("The LLM base URL could not be resolved.");
  }
  for (const address of addresses) {
    if (isPrivateAddress(address)) {
      throw new Error("The LLM base URL resolves to a private network address.");
    }
  }

  return { url: parsed, addresses };
}

export function canUseLocalLlm(): boolean {
  return !process.env.CURSOR_APP_ID && process.env.NODE_ENV !== "production";
}

async function resolveHost(host: string): Promise<string[]> {
  if (isIP(host)) return [host];
  const results = await lookup(host, { all: true, verbatim: true });
  return [...new Set(results.map((result) => result.address))];
}

function isNonCanonicalIpLiteral(host: string): boolean {
  if (isIP(host)) return false;
  return /^[0-9.]+$/.test(host) || /^0x[0-9a-f]+$/i.test(host) || /^\d+$/.test(host);
}

export function isPrivateAddress(address: string): boolean {
  const normalized = address.toLowerCase();
  const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isPrivateAddress(mapped[1]);

  if (normalized === "::1" || normalized === "::" || normalized === "127.0.0.1") return true;
  if (normalized.startsWith("10.")) return true;
  if (normalized.startsWith("192.168.")) return true;
  if (normalized.startsWith("169.254.")) return true;
  if (normalized.startsWith("127.")) return true;
  if (normalized.startsWith("0.")) return true;
  if (normalized.startsWith("100.")) {
    const second = Number(normalized.split(".")[1]);
    if (second >= 64 && second <= 127) return true;
  }
  const match = normalized.match(/^172\.(\d+)\./);
  if (match) {
    const second = Number(match[1]);
    if (second >= 16 && second <= 31) return true;
  }
  if (
    normalized.startsWith("fc") ||
    normalized.startsWith("fd") ||
    normalized.startsWith("fe80") ||
    normalized.startsWith("ff")
  ) {
    return true;
  }
  return false;
}
