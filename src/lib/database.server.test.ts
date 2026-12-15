import { afterEach, describe, expect, it, vi } from "vitest";
import { createRecordClient } from "./database.server";

function hosting() {
  vi.stubEnv("SUPABASE_URL", "https://records.example.test");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "");
  vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "unused-service-credential");
}
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
describe("publishable server credentials", () => {
  it("prefers SUPABASE_PUBLISHABLE_KEY and never sends the service key", async () => {
    hosting();
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_server");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_fallback");
    const request = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      expect(headers.get("apikey")).toBe("sb_publishable_server");
      expect(headers.has("authorization")).toBe(false);
      return new Response("[]", { headers: { "content-type": "application/json" } });
    });
    vi.stubGlobal("fetch", request);
    await createRecordClient().from("events").select("id");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("falls back to VITE_SUPABASE_PUBLISHABLE_KEY with no service key", async () => {
    hosting();
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("VITE_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_fallback");
    const request = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      expect(new Headers(init?.headers).get("apikey")).toBe("sb_publishable_fallback");
      return new Response("[]");
    });
    vi.stubGlobal("fetch", request);
    await createRecordClient().from("events").select("id");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("preserves the signed-in bearer for RLS", async () => {
    hosting();
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_server");
    const request = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      expect(new Headers(init?.headers).get("authorization")).toBe("Bearer test.user.jwt");
      return new Response("[]");
    });
    vi.stubGlobal("fetch", request);
    await createRecordClient("test.user.jwt").from("events").select("id");
    expect(request).toHaveBeenCalledTimes(1);
  });
  it("does not fall back to the service role credential", () => {
    hosting();
    expect(() => createRecordClient()).toThrow("Missing database URL or publishable key");
  });
});
