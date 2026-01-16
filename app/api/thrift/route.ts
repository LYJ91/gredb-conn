export const runtime = "nodejs";
export const dynamic = "force-dynamic";

import { getGredbServerUrl, getGredbServerInfo } from "@/lib/gredb/config";

async function proxy(request: Request): Promise<Response> {
  const targetBase = getGredbServerUrl();
  const incomingUrl = new URL(request.url);
  const targetUrl = new URL(targetBase);
  // preserve query string if any
  targetUrl.search = incomingUrl.search;

  const headers = new Headers();
  // Thrift over HTTP usually uses POST with "application/vnd.apache.thrift.json".
  const contentType = request.headers.get("content-type") || "application/vnd.apache.thrift.json";
  headers.set("content-type", contentType);
  const accept = request.headers.get("accept") || "application/vnd.apache.thrift.json";
  headers.set("accept", accept);

  // forward some optional headers
  const auth = request.headers.get("authorization");
  if (auth) headers.set("authorization", auth);

  let body: ArrayBuffer | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.arrayBuffer();
  }

  try {
    const upstream = await fetch(targetUrl.toString(), {
      method: request.method,
      headers,
      body: body ? Buffer.from(body) : undefined,
    });

    const respHeaders = new Headers();
    const upstreamContentType = upstream.headers.get("content-type");
    if (upstreamContentType) respHeaders.set("content-type", upstreamContentType);

    // Avoid caching (Thrift responses shouldn't be cached)
    respHeaders.set("cache-control", "no-store");

    const buf = await upstream.arrayBuffer();
    return new Response(buf, { status: upstream.status, headers: respHeaders });
  } catch (error: any) {
    // Connection error handling
    const errorMessage = error?.message || String(error);
    const isConnectionError = errorMessage.includes("ECONNREFUSED") || errorMessage.includes("fetch failed");
    
    if (isConnectionError) {
      const targetInfo = getGredbServerInfo();
      return new Response(
        JSON.stringify({
          error: "GREDB 서버에 연결할 수 없습니다",
          message: `연결 거부됨: ${targetInfo}`,
          hint: "GREDB 서버가 실행 중인지 확인하고, .env 파일의 GREDB_HOST와 GREDB_HTTP_PORT 설정을 확인하세요.",
          target: targetUrl.toString(),
        }),
        {
          status: 503,
          headers: {
            "content-type": "application/json",
          },
        }
      );
    }

    // Other errors
    return new Response(
      JSON.stringify({
        error: "프록시 요청 실패",
        message: errorMessage,
        target: targetUrl.toString(),
      }),
      {
        status: 500,
        headers: {
          "content-type": "application/json",
        },
      }
    );
  }
}

export async function POST(request: Request) {
  return proxy(request);
}

export async function GET(request: Request) {
  return proxy(request);
}

export async function OPTIONS() {
  // in case the browser ever sends a preflight
  return new Response(null, {
    status: 204,
    headers: {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type,accept,authorization",
      "access-control-max-age": "3600",
    },
  });
}
