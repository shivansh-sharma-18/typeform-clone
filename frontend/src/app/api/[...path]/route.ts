import { NextRequest, NextResponse } from "next/server";

const FORWARDED_REQUEST_HEADERS = [
  "accept",
  "content-type",
  "cookie",
  "x-csrf-token",
] as const;

const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "content-disposition",
  "cache-control",
] as const;

function getBackendBaseUrl(): string | null {
  const raw = process.env.BACKEND_URL?.trim().replace(/\/+$/, "");
  return raw || null;
}

function buildTargetUrl(
  backendBaseUrl: string,
  pathSegments: string[],
  search: string
): string {
  const joinedPath = pathSegments.map(encodeURIComponent).join("/");
  return `${backendBaseUrl}/api/${joinedPath}${search}`;
}

function appendSetCookieHeaders(
  upstreamHeaders: Headers,
  targetHeaders: Headers
): void {
  const headersWithGetSetCookie = upstreamHeaders as Headers & {
    getSetCookie?: () => string[];
  };
  if (typeof headersWithGetSetCookie.getSetCookie === "function") {
    const cookies = headersWithGetSetCookie.getSetCookie();
    for (const cookie of cookies) {
      targetHeaders.append("set-cookie", cookie);
    }
    return;
  }

  const singleCookie = upstreamHeaders.get("set-cookie");
  if (singleCookie) {
    targetHeaders.append("set-cookie", singleCookie);
  }
}

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  const backendBaseUrl = getBackendBaseUrl();
  if (!backendBaseUrl) {
    return NextResponse.json(
      { detail: "BACKEND_URL is not configured on the server." },
      { status: 500 }
    );
  }

  const { path } = await context.params;
  const targetUrl = buildTargetUrl(
    backendBaseUrl,
    path,
    request.nextUrl.search
  );

  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) {
      headers.set(name, value);
    }
  }

  const method = request.method.toUpperCase();
  const hasBody = method !== "GET" && method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers,
      body: body && body.byteLength > 0 ? body : undefined,
      cache: "no-store",
      redirect: "manual",
    });
  } catch {
    return NextResponse.json(
      { detail: "Unable to reach the backend API." },
      { status: 502 }
    );
  }

  const responseHeaders = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) {
      responseHeaders.set(name, value);
    }
  }
  appendSetCookieHeaders(upstream.headers, responseHeaders);

  if (upstream.status === 204 || upstream.status === 304) {
    return new NextResponse(null, {
      status: upstream.status,
      headers: responseHeaders,
    });
  }

  const responseBody = await upstream.arrayBuffer();
  return new NextResponse(responseBody, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return proxyRequest(request, context);
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return proxyRequest(request, context);
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return proxyRequest(request, context);
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return proxyRequest(request, context);
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> }
): Promise<NextResponse> {
  return proxyRequest(request, context);
}
