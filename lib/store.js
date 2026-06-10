import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { cookies } from "next/headers";

const file = path.join(process.cwd(), "data", "rbac.enc");
const vaultCookie = "permissionwatch_vault";
const seed = {
  users: [
    { id: "u-admin", name: "Avery Stone", email: "avery@example.test", role: "admin", status: "active" },
    { id: "u-editor", name: "Jordan Kim", email: "jordan@example.test", role: "editor", status: "active" },
    { id: "u-viewer", name: "Maya Chen", email: "maya@example.test", role: "viewer", status: "active" }
  ],
  content: [
    { id: "c1", title: "Quarterly security brief", status: "Published", updatedBy: "Jordan Kim", updatedAt: "Today, 09:42" },
    { id: "c2", title: "Access review checklist", status: "Draft", updatedBy: "Avery Stone", updatedAt: "Yesterday, 16:10" },
    { id: "c3", title: "Incident response guide", status: "Published", updatedBy: "Jordan Kim", updatedAt: "Jun 8, 14:25" }
  ],
  logs: [
    { id: "l1", actor: "Avery Stone", action: "Reviewed user roles", target: "Workspace", result: "allowed", at: "Today, 10:02" },
    { id: "l2", actor: "Jordan Kim", action: "Updated content", target: "Quarterly security brief", result: "allowed", at: "Today, 09:42" },
    { id: "l3", actor: "Maya Chen", action: "Opened content library", target: "Content", result: "allowed", at: "Today, 08:51" }
  ]
};

function key() {
  return crypto.createHash("sha256").update(process.env.DATA_ENCRYPTION_KEY || "permissionwatch-local-encryption-key").digest();
}
function encrypt(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return JSON.stringify({ iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") });
}
function decrypt(value) {
  const payload = JSON.parse(value);
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), Buffer.from(payload.iv, "base64"));
  decipher.setAuthTag(Buffer.from(payload.tag, "base64"));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(payload.data, "base64")), decipher.final()]).toString("utf8"));
}

export async function readState() {
  if (process.env.VERCEL) {
    const store = await cookies();
    const value = store.get(vaultCookie)?.value;
    if (!value) return structuredClone(seed);
    try { return decrypt(Buffer.from(value, "base64url").toString("utf8")); } catch { return structuredClone(seed); }
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (!fs.existsSync(file)) return structuredClone(seed);
  return decrypt(fs.readFileSync(file, "utf8"));
}

export async function writeState(state) {
  if (process.env.VERCEL) {
    const store = await cookies();
    const value = Buffer.from(encrypt(state), "utf8").toString("base64url");
    if (value.length > 3800) state.logs = state.logs.slice(0, 8);
    const compact = Buffer.from(encrypt(state), "utf8").toString("base64url");
    store.set(vaultCookie, compact, { httpOnly: true, sameSite: "strict", secure: true, path: "/", maxAge: 60 * 60 * 24 * 30 });
    return;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, encrypt(state), { encoding: "utf8", mode: 0o600 });
}

export async function currentUser() {
  const { getUserId } = await import("./session");
  const state = await readState();
  const id = await getUserId();
  return state.users.find((user) => user.id === id) || null;
}

export function addLog(state, actor, action, target, result = "allowed") {
  state.logs.unshift({
    id: crypto.randomUUID(),
    actor: actor?.name || "Unknown",
    action,
    target,
    result,
    at: "Just now"
  });
  state.logs = state.logs.slice(0, 12);
}

