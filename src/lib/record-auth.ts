import { createMiddleware } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";

export const requireRecordAuth = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const authorization = getRequest().headers.get("authorization");
  const token = authorization?.startsWith("Bearer ") ? authorization.slice(7) : undefined;
  if (!token || token.split(".").length !== 3) throw new Response("Sign in required", { status: 401 });
  const { createRecordClient } = await import("./database.server");
  const supabase = createRecordClient(token);
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims.sub) throw new Response("Invalid session", { status: 401 });
  return next({ context: { supabase, userId: data.claims.sub } });
});