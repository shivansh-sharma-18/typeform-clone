import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { DELETE, GET, POST, PUT } from "@/app/api/[...path]/route";
import { resolveApiBaseUrl } from "./api";

describe("resolveApiBaseUrl", () => {
  it("uses relative paths in production when NEXT_PUBLIC_API_URL is unset or empty", () => {
    expect(resolveApiBaseUrl(undefined, "production")).toBe("");
    expect(resolveApiBaseUrl("", "production")).toBe("");
    expect(resolveApiBaseUrl("   ", "production")).toBe("");
  });

  it("uses localhost:8000 in development when NEXT_PUBLIC_API_URL is unset", () => {
    expect(resolveApiBaseUrl(undefined, "development")).toBe(
      "http://localhost:8000"
    );
    expect(resolveApiBaseUrl(undefined, "test")).toBe("http://localhost:8000");
  });

  it("preserves and normalizes an explicitly configured URL", () => {
    expect(resolveApiBaseUrl("http://localhost:8000/", "development")).toBe(
      "http://localhost:8000"
    );
    expect(resolveApiBaseUrl("https://api.example.com///", "production")).toBe(
      "https://api.example.com"
    );
  });
});

describe("API Route Handler proxy (/api/[...path])", () => {
  const originalBackendUrl = process.env.BACKEND_URL;

  afterEach(() => {
    process.env.BACKEND_URL = originalBackendUrl;
    vi.unstubAllGlobals();
  });

  it("returns 500 when BACKEND_URL is not configured", async () => {
    delete process.env.BACKEND_URL;
    const req = new NextRequest("http://localhost:3000/api/forms");
    const res = await GET(req, {
      params: Promise.resolve({ path: ["forms"] }),
    });

    expect(res.status).toBe(500);
    await expect(res.json()).resolves.toEqual({
      detail: "BACKEND_URL is not configured on the server.",
    });
  });

  it("forwards Set-Cookie headers on login/signup", async () => {
    process.env.BACKEND_URL = "https://backend.example.com/";
    const upstreamHeaders = new Headers({
      "content-type": "application/json",
    });
    upstreamHeaders.append(
      "set-cookie",
      "tf_session=abc123; HttpOnly; Path=/; SameSite=Lax; Secure"
    );

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ user: { id: "u1" }, csrf_token: "csrf1" }), {
        status: 200,
        headers: upstreamHeaders,
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new NextRequest("http://localhost:3000/api/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "a@b.com", password: "secret" }),
    });

    const res = await POST(req, {
      params: Promise.resolve({ path: ["auth", "login"] }),
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://backend.example.com/api/auth/login"
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("set-cookie")).toContain("tf_session=abc123");
    await expect(res.json()).resolves.toEqual({
      user: { id: "u1" },
      csrf_token: "csrf1",
    });
  });

  it("forwards Cookie, X-CSRF-Token, and query parameters for authenticated requests", async () => {
    process.env.BACKEND_URL = "https://backend.example.com";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ id: "f1" }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new NextRequest(
      "http://localhost:3000/api/forms/f1?include=all",
      {
        method: "PUT",
        headers: {
          "content-type": "application/json",
          cookie: "tf_session=abc123",
          "x-csrf-token": "csrf-xyz",
        },
        body: JSON.stringify({ title: "Updated" }),
      }
    );

    const res = await PUT(req, {
      params: Promise.resolve({ path: ["forms", "f1"] }),
    });

    expect(res.status).toBe(200);
    const [targetUrl, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(targetUrl).toBe("https://backend.example.com/api/forms/f1?include=all");
    expect(init.method).toBe("PUT");
    const forwardedHeaders = init.headers as Headers;
    expect(forwardedHeaders.get("cookie")).toBe("tf_session=abc123");
    expect(forwardedHeaders.get("x-csrf-token")).toBe("csrf-xyz");
  });

  it("preserves 204 No Content and cookie deletion on logout", async () => {
    process.env.BACKEND_URL = "https://backend.example.com";
    const upstreamHeaders = new Headers();
    upstreamHeaders.append(
      "set-cookie",
      'tf_session=""; Max-Age=0; Path=/; HttpOnly; SameSite=Lax'
    );

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(null, {
        status: 204,
        headers: upstreamHeaders,
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const req = new NextRequest("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        cookie: "tf_session=abc123",
        "x-csrf-token": "csrf-xyz",
      },
    });

    const res = await POST(req, {
      params: Promise.resolve({ path: ["auth", "logout"] }),
    });

    expect(res.status).toBe(204);
    expect(res.headers.get("set-cookie")).toContain("Max-Age=0");
  });

  it("forwards Content-Disposition on CSV export and returns 502 if backend is unreachable", async () => {
    process.env.BACKEND_URL = "https://backend.example.com";
    const fetchMock = vi.fn().mockResolvedValueOnce(
      new Response("id,title\n1,Test\n", {
        status: 200,
        headers: {
          "content-type": "text/csv; charset=utf-8",
          "content-disposition": 'attachment; filename="responses-f1.csv"',
        },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    const exportReq = new NextRequest(
      "http://localhost:3000/api/forms/f1/responses/export?search=Test"
    );
    const exportRes = await GET(exportReq, {
      params: Promise.resolve({ path: ["forms", "f1", "responses", "export"] }),
    });

    expect(exportRes.status).toBe(200);
    expect(exportRes.headers.get("content-disposition")).toBe(
      'attachment; filename="responses-f1.csv"'
    );
    await expect(exportRes.text()).resolves.toBe("id,title\n1,Test\n");

    fetchMock.mockRejectedValueOnce(new Error("ECONNREFUSED"));
    const failReq = new NextRequest("http://localhost:3000/api/forms/f1", {
      method: "DELETE",
    });
    const failRes = await DELETE(failReq, {
      params: Promise.resolve({ path: ["forms", "f1"] }),
    });
    expect(failRes.status).toBe(502);
  });
});
