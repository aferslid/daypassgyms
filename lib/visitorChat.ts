import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { NextRequest, NextResponse } from "next/server";

export const CHAT_COOKIE = "dpg_chat";
export const CHAT_TTL = 60 * 60 * 24 * 30;
export const MAX_MESSAGE = 2000;
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenRegex = /^[A-Za-z0-9_-]{43}$/;
function mac(input: string) {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("Chat secret is not configured");
  return createHmac("sha256", secret).update(`visitor-chat:${input}`).digest("hex");
}
export function newChatToken() {
  const token = randomBytes(32).toString("base64url");
  return signedToken("p",token);
}
function signedToken(stage: "p"|"a",token:string) { return `${stage}.${token}.${mac(`token:${stage}:${token}`)}`; }
export function activateChatToken(cookie:string) {return signedToken("a",cookie.split(".")[1]);}
export function hasChatHistory(cookie:string) {return cookie.startsWith("a.");}
export function chatToken(request: NextRequest) {
  const cookie = request.cookies.get(CHAT_COOKIE)?.value;
  if (!cookie || cookie.length !== 110) return null;
  const [stage, token, sig] = cookie.split(".");
  if ((stage!=="p" && stage!=="a") || !tokenRegex.test(token) || !/^[0-9a-f]{64}$/.test(sig ?? "")) return null;
  try { return timingSafeEqual(Buffer.from(sig), Buffer.from(mac(`token:${stage}:${token}`))) ? cookie : null; }
  catch { return null; }
}
export function chatHash(cookie: string) { return createHash("sha256").update(cookie.split(".")[1]).digest("hex"); }
export function chatRateKey(request: NextRequest) {
  // Vercel supplies this header at its trusted edge. Never store the raw IP.
  const raw = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const ip = isIP(raw) ? raw : "unknown";
  return mac(`rate:${Math.floor(Date.now()/86400000)}:${ip}`);
}
export function chatJson(body: unknown, status=200) {
  return NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow"}});
}
export function setChatCookie(response: NextResponse, token: string, maxAge=CHAT_TTL) {
  response.cookies.set(CHAT_COOKIE,token,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"strict",path:"/api/chat",maxAge});
  return response;
}
export function sameOrigin(request: NextRequest) {
  const origin=request.headers.get("origin");
  if (!origin || request.headers.get("sec-fetch-site") === "cross-site") return false;
  try { return new URL(origin).origin === request.nextUrl.origin || (new URL(origin).host===request.headers.get("host") && (process.env.NODE_ENV!=="production" || new URL(origin).protocol==="https:")); }
  catch {return false;}
}
export function safePath(path: unknown) {
  if (typeof path !== "string" || path.length > 300 || !/^\/(?!\/)[a-zA-Z0-9%_./~\-]*$/.test(path) || path.includes("..")) return "/";
  if (/^\/(admin|api)(\/|$)/.test(path)) return "/";
  return path;
}
export function validEmail(value: unknown) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string") return null;
  const v=value.trim();
  return v.length <= 254 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v) ? v : null;
}
export async function readChatBody(request: NextRequest): Promise<Record<string,unknown> | null> {
  if (!(request.headers.get("content-type")??"").startsWith("application/json")) return null;
  const reader=request.body?.getReader();
  if (!reader) return null;
  try {
    const decoder=new TextDecoder(); let text="", bytes=0;
    while (true) {const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>12000){await reader.cancel();return null;}text+=decoder.decode(value,{stream:true});}
    const result=JSON.parse(text+decoder.decode());
    return typeof result==="object" && result!==null && !Array.isArray(result) ? result : null;
  } catch{return null;}
}
