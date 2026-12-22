import http from "node:http";
import https from "node:https";
import type { LookupFunction } from "node:net";
import { resolveSafeLlmTarget } from "@/lib/rag/safe-url";

const MAX_RESPONSE_BYTES = 200_000;

export async function safeLlmFetch(
  rawUrl: string,
  init: {
    method: "POST";
    headers: Record<string, string>;
    body: string;
    timeoutMs?: number;
  },
): Promise<{ status: number; text: string }> {
  const target = await resolveSafeLlmTarget(rawUrl);
  const url = new URL(rawUrl);
  const address = target.addresses[0];
  const family = address.includes(":") ? 6 : 4;
  const transport = url.protocol === "http:" ? http : https;

  const lookup: LookupFunction = (_hostname, options, callback) => {
    if (options.all) {
      callback(null, [{ address, family }]);
      return;
    }
    callback(null, address, family);
  };

  return new Promise((resolve, reject) => {
    const request = transport.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        servername: url.hostname,
        port: url.port || (url.protocol === "http:" ? 80 : 443),
        path: `${url.pathname}${url.search}`,
        method: init.method,
        headers: {
          ...init.headers,
          host: url.host,
          "content-length": Buffer.byteLength(init.body).toString(),
        },
        lookup,
      },
      (response) => {
        const status = response.statusCode ?? 0;
        if (status >= 300 && status < 400) {
          response.resume();
          reject(new Error("The LLM endpoint redirected, which is not allowed."));
          return;
        }

        const chunks: Buffer[] = [];
        let size = 0;
        response.on("data", (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_RESPONSE_BYTES) {
            request.destroy();
            reject(new Error("The LLM response was too large."));
            return;
          }
          chunks.push(chunk);
        });
        response.on("end", () => {
          resolve({ status, text: Buffer.concat(chunks).toString("utf8") });
        });
        response.on("error", () => {
          reject(new Error("The LLM request failed."));
        });
      },
    );

    request.setTimeout(init.timeoutMs ?? 20000, () => {
      request.destroy();
      reject(new Error("The LLM request timed out."));
    });
    request.on("error", () => {
      reject(new Error("The LLM request failed."));
    });
    request.write(init.body);
    request.end();
  });
}
