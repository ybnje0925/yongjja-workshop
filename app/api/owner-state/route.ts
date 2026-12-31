import { NextRequest, NextResponse } from "next/server";
import {
  issue,
  valid,
  matches,
  lifetime,
  seal,
  unseal,
} from "../../../lib/auth.mjs";
import data from "../../../data/projects.json";
const { projects } = data;
const flags = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: lifetime,
};
function result(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store", Vary: "Cookie" },
  });
}
function sameSite(req: NextRequest) {
  return (
    req.headers.get("content-type") === "application/json" &&
    req.headers.get("origin") === req.nextUrl.origin
  );
}
export async function POST(req: NextRequest) {
  const secret = process.env.OWNER_ACCESS_KEY;
  if (
    !sameSite(req) ||
    !secret ||
    !matches((await req.json().catch(() => null))?.key, secret)
  )
    return result({}, 401);
  const response = result({ ok: true });
  response.cookies.set("workshop", issue(secret), flags);
  return response;
}
function auth(req: NextRequest) {
  const secret = process.env.OWNER_ACCESS_KEY;
  return secret && valid(req.cookies.get("workshop")?.value, secret)
    ? secret
    : null;
}
export function GET(req: NextRequest) {
  const secret = auth(req);
  if (!secret) return result({}, 401);
  const state = Object.fromEntries(
    projects.map(({ slug }) => [
      slug,
      unseal(req.cookies.get("note-" + slug)?.value, secret, slug),
    ]),
  );
  return result(state);
}
export async function PATCH(req: NextRequest) {
  const secret = auth(req);
  if (!secret || !sameSite(req)) return result({}, 401);
  const { slug, memo, todo, done, status } =
    (await req.json().catch(() => null)) ?? {};
  if (
    !projects.some((p) => p.slug === slug) ||
    typeof memo !== "string" ||
    typeof todo !== "string" ||
    memo.length > 180 ||
    todo.length > 60 ||
    typeof done !== "boolean" ||
    !["운영 중", "개발 중", "아카이브"].includes(status)
  )
    return result({}, 400);
  const item = { memo, todo, done, status };
  const response = result(item);
  response.cookies.set("note-" + slug, seal(item, secret, slug), {
    ...flags,
    path: "/api/owner-state",
  });
  return response;
}
